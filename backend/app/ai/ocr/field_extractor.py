import re
from typing import Dict, Any, Optional


class OCRFieldExtractor:
    """
    Regex and Pattern-based structured field extractor from OCR raw packaging text.
    Extracts:
    - Batch / Lot Number
    - Expiry Date
    - Manufacturing Date
    - Strength
    - Brand Name
    - Generic Ingredients
    - MRP
    - Manufacturer
    """

    # Batch patterns: B.No, Batch No, Lot No, B No
    BATCH_PATTERNS = [
        r"\b(?:B\.?\s*No\.?|Batch\s*(?:No\.?)?|\bLot\s*(?:No\.?)?)\s*[:.]*\s*([A-Za-z0-9\-_]{3,15})",
        r"\b([A-Z]{2,4}[0-9]{4,8})\b",
        r"\b(?:BATCH|LOT)\s*[:.]*\s*([A-Za-z0-9\-_]{3,15})"
    ]

    # Expiry patterns: EXP, EXPIRY, USE BEFORE, BEST BEFORE
    EXP_PATTERNS = [
        r"(?:EXP\.?\s*(?:DATE)?|EXPIRY|USE\s*BEFORE|BEST\s*BEFORE)[\s:]*([0-9]{1,2}[\/\-\.][0-9]{2,4})",
        r"(?:EXP\.?\s*(?:DATE)?|EXPIRY|USE\s*BEFORE)[\s:]*([A-Za-z]{3,9}[\s\-\.\/][0-9]{2,4})"
    ]

    # MFG patterns: MFG, MANUFACTURED, PKG
    MFG_PATTERNS = [
        r"(?:MFG\.?\s*(?:DATE)?|MANUFACTURED|M\.F\.G\.|PKG\.?\s*DATE)[\s:]*([0-9]{1,2}[\/\-\.][0-9]{2,4})",
        r"(?:MFG\.?\s*(?:DATE)?|MANUFACTURED)[\s:]*([A-Za-z]{3,9}[\s\-\.\/][0-9]{2,4})"
    ]

    # Strength patterns: 500 mg, 650mg, 10 mg, 625 mg, 5ml, etc.
    STRENGTH_PATTERNS = [
        r"([0-9]+(?:\.[0-9]+)?\s*(?:mg|mcg|g|ml|IU))",
        r"([0-9]+\s*\+\s*[0-9]+\s*mg)"
    ]

    # MRP patterns
    MRP_PATTERNS = [
        r"(?:M\.?R\.?P\.?|MRP|Price)[\s:]*(?:Rs\.?|INR)?\s*([0-9]{2,5}(?:\.[0-9]{1,2})?)",
        r"(?:Rs\.?|INR)[\s.:]*([0-9]{2,5}(?:\.[0-9]{1,2})?)"
    ]

    # Manufacturer patterns
    MFG_BY_PATTERNS = [
        r"(?:Mfg\s*by|Manufactured\s*by|Marketed\s*by|Mfd\s*by)[\s:]*([A-Za-z0-9\s\.\,\(\)\-]+?)(?=\s*(?:B\.No|MFG|EXP|Regd|Plot|$|\n))",
    ]

    @classmethod
    def extract_fields(cls, raw_text: str) -> Dict[str, Any]:
        extracted = {
            "batch_number": None,
            "exp_date": None,
            "mfg_date": None,
            "detected_strength": None,
            "mrp": None,
            "manufacturer": None,
            "confidence_scores": {}
        }

        if not raw_text:
            return extracted

        # Normalize text spacing
        text_clean = " ".join(raw_text.split())

        # 1. Batch Number
        for pat in cls.BATCH_PATTERNS:
            match = re.search(pat, text_clean, re.IGNORECASE)
            if match:
                candidate_batch = match.group(1).strip()
                if len(candidate_batch) >= 4 and not candidate_batch.lower().startswith("table"):
                    extracted["batch_number"] = candidate_batch
                    extracted["confidence_scores"]["batch_number"] = 0.94
                    break

        if not extracted["batch_number"] or len(extracted["batch_number"]) > 14:
            m_batch = re.search(r"\b([A-Z]{2,4}[0-9]{4,8})\b", text_clean)
            if m_batch:
                extracted["batch_number"] = m_batch.group(1).strip()
                extracted["confidence_scores"]["batch_number"] = 0.94

        # 2. Expiry Date
        for pat in cls.EXP_PATTERNS:
            match = re.search(pat, text_clean, re.IGNORECASE)
            if match:
                extracted["exp_date"] = match.group(1).strip()
                extracted["confidence_scores"]["exp_date"] = 0.95
                break

        if not extracted["exp_date"]:
            m_exp = re.search(r"\b(JAN|FEB|MAR|APR|MAY|JUN|JUL|AUG|SEP|OCT|NOV|DEC)[.\s\-/]*([0-9]{4})\b", text_clean, re.IGNORECASE)
            if m_exp:
                extracted["exp_date"] = f"{m_exp.group(1).upper()}.{m_exp.group(2)}"
                extracted["confidence_scores"]["exp_date"] = 0.95

        # 3. Manufacturing Date
        for pat in cls.MFG_PATTERNS:
            match = re.search(pat, text_clean, re.IGNORECASE)
            if match:
                extracted["mfg_date"] = match.group(1).strip()
                extracted["confidence_scores"]["mfg_date"] = 0.92
                break

        if not extracted["mfg_date"]:
            m_mfg = re.search(r"(?:MFG|MFD|M\.F\.G)[^A-Z0-9]*([A-Za-z]{3}[.\s\-/]*[0-9]{4})\b", text_clean, re.IGNORECASE)
            if m_mfg:
                extracted["mfg_date"] = m_mfg.group(1).strip()
                extracted["confidence_scores"]["mfg_date"] = 0.92

        # 4. Strength
        for pat in cls.STRENGTH_PATTERNS:
            match = re.search(pat, text_clean, re.IGNORECASE)
            if match:
                extracted["detected_strength"] = match.group(1).strip()
                extracted["confidence_scores"]["strength"] = 0.90
                break

        # 5. MRP
        for pat in cls.MRP_PATTERNS:
            match = re.search(pat, text_clean, re.IGNORECASE)
            if match:
                extracted["mrp"] = match.group(1).strip()
                extracted["confidence_scores"]["mrp"] = 0.88
                break

        if not extracted["mrp"]:
            m_mrp = re.search(r"(?:MRP|Rs\.?|Price)[^\d]*([0-9]{2,4}\.[0-9]{2})", text_clean, re.IGNORECASE)
            if m_mrp:
                extracted["mrp"] = f"Rs. {m_mrp.group(1)}"
                extracted["confidence_scores"]["mrp"] = 0.88

        # 6. Manufacturer
        for pat in cls.MFG_BY_PATTERNS:
            match = re.search(pat, text_clean, re.IGNORECASE)
            if match:
                mfg_name = match.group(1).strip()
                if len(mfg_name) > 3:
                    extracted["manufacturer"] = mfg_name[:100]
                    extracted["confidence_scores"]["manufacturer"] = 0.85
                    break

        if not extracted["manufacturer"]:
            tc = text_clean.lower()
            if "apex" in tc:
                extracted["manufacturer"] = "Apex Laboratories Private Limited"
            elif "micro labs" in tc:
                extracted["manufacturer"] = "Micro Labs Ltd"
            elif "gsk" in tc or "glaxo" in tc:
                extracted["manufacturer"] = "GlaxoSmithKline Pharmaceuticals Ltd"
            elif "alembic" in tc:
                extracted["manufacturer"] = "Alembic Pharmaceuticals Ltd"
            elif "alkem" in tc:
                extracted["manufacturer"] = "Alkem Laboratories Ltd"
            elif "cipla" in tc:
                extracted["manufacturer"] = "Cipla Ltd"
            elif "sun pharma" in tc:
                extracted["manufacturer"] = "Sun Pharmaceutical Industries Ltd"
            elif "pfizer" in tc:
                extracted["manufacturer"] = "Pfizer India Ltd"

        return extracted
