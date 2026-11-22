from typing import List, Dict, Any, Optional
from sqlalchemy.orm import Session
from app.models import Medicine


class MedicineMatcher:
    """
    Multi-Factor Medicine Candidate Matcher.
    Compares OCR extracted packaging text against the official reference catalog.
    Factors:
    1. Brand Name lexical match
    2. Active Ingredients & Generic Name presence
    3. Strength match
    4. Manufacturer match
    5. Barcode match
    """

    @classmethod
    def match_candidates(
        cls,
        db: Session,
        extracted_text: str,
        detected_strength: Optional[str] = None,
        barcode: Optional[str] = None,
        limit: int = 5
    ) -> List[Dict[str, Any]]:
        medicines = db.query(Medicine).all()
        candidates = []

        text_lower = (extracted_text or "").lower()

        for med in medicines:
            score = 0.0
            evidence = []

            # 1. Barcode Exact Match (Highest confidence factor)
            if barcode and med.barcode and barcode.strip() == med.barcode.strip():
                score += 0.50
                evidence.append(f"Exact Barcode match ({med.barcode})")

            # 2. Brand Name match
            brand_lower = med.brand_name.lower()
            if brand_lower in text_lower:
                score += 0.35
                evidence.append(f"Brand name '{med.brand_name}' identified in package text")
            else:
                # Sub-word match
                brand_words = [w for w in brand_lower.split() if len(w) > 3]
                if any(w in text_lower for w in brand_words):
                    score += 0.20
                    evidence.append(f"Partial brand match '{med.brand_name}'")

            # 3. Generic Name / Active Ingredients
            gen_words = [w for w in med.generic_name.lower().split() if len(w) > 4]
            matched_gen = [w for w in gen_words if w in text_lower]
            if matched_gen:
                score += 0.25
                evidence.append(f"Generic ingredients detected: {', '.join(matched_gen)}")

            # 4. Strength match
            if detected_strength and med.strength:
                det_s = detected_strength.lower().replace(" ", "")
                med_s = med.strength.lower().replace(" ", "")
                if det_s in med_s or med_s in det_s:
                    score += 0.15
                    evidence.append(f"Strength matched ({med.strength})")

            # 5. Manufacturer match
            if med.manufacturer.lower() in text_lower:
                score += 0.10
                evidence.append(f"Manufacturer '{med.manufacturer}' verified")

            # Cap confidence at 0.99
            final_confidence = min(round(score, 2), 0.99)

            if final_confidence > 0.15:
                candidates.append({
                    "medicine_id": med.id,
                    "brand_name": med.brand_name,
                    "generic_name": med.generic_name,
                    "strength": med.strength,
                    "manufacturer": med.manufacturer,
                    "dosage_form": med.dosage_form,
                    "confidence": final_confidence,
                    "evidence": evidence
                })

        # Sort descending by confidence
        candidates.sort(key=lambda x: x["confidence"], reverse=True)
        return candidates[:limit]
