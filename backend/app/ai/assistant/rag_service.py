import json
from typing import Dict, Any, List, Optional
from sqlalchemy.orm import Session
from app.models import Medicine, MedicineReference, Scan, OCRResult, PackagingScreening
from app.ai.assistant.llm_provider import LLMProvider


SYSTEM_PROMPT = """You are MediCheck AI, an expert, objective medicine verification and safety assistant.
Your role:
1. Explain medicines in clear, accessible language using official reference documentation.
2. Explain active ingredients, common documented uses, and storage rules.
3. Interpret OCR scan results and packaging screening observations accurately.
4. Strictly adhere to medical safety: NEVER prescribe medication, NEVER advise on dosage changes, NEVER diagnose conditions, and ALWAYS instruct users to consult a qualified physician or pharmacist.
5. Ground your answers strictly in the retrieved reference context and cite your sources.
"""


class RAGAssistantService:
    @classmethod
    def answer_query(
        cls,
        db: Session,
        user_message: str,
        medicine_id: Optional[int] = None,
        scan_id: Optional[int] = None,
        custom_api_key: Optional[str] = None
    ) -> Dict[str, Any]:
        context_parts = []
        sources = []

        # 1. Fetch scan information if provided
        if scan_id:
            scan = db.query(Scan).filter(Scan.id == scan_id).first()
            if scan:
                scan_info = (
                    f"**Scan Overview:**\n"
                    f"- Identified Medicine: {scan.medicine_name or 'Uncertain'}\n"
                    f"- Generic Formulation: {scan.generic_name or 'Not determined'}\n"
                    f"- Recognition Confidence: {round(scan.confidence * 100, 1)}%\n"
                    f"- Expiry Status: {scan.expiry_status.upper()}\n"
                    f"- Packaging Screening: {scan.screening_status}\n"
                )
                context_parts.append(scan_info)

                # Attach OCR details
                ocr = db.query(OCRResult).filter(OCRResult.scan_id == scan.id).first()
                if ocr:
                    ocr_info = (
                        f"**Extracted Packaging Data (OCR):**\n"
                        f"- Batch Number: {ocr.batch_number or 'Not Found'}\n"
                        f"- Manufacturing Date: {ocr.mfg_date or 'Not Found'}\n"
                        f"- Expiry Date: {ocr.exp_date or 'Not Found'}\n"
                        f"- Labeled Manufacturer: {ocr.manufacturer or 'Not Found'}\n"
                        f"- Labeled Strength: {ocr.detected_strength or 'Not Found'}\n"
                        f"- Raw Text Extract: {ocr.raw_text[:200] if ocr.raw_text else 'N/A'}\n"
                    )
                    context_parts.append(ocr_info)

                # Attach Screening details
                screen = db.query(PackagingScreening).filter(PackagingScreening.scan_id == scan.id).first()
                if screen:
                    screen_info = (
                        f"**Packaging Screening Report:**\n"
                        f"- Verdict: {screen.overall_verdict}\n"
                        f"- Summary: {screen.summary_explanation}\n"
                        f"- Passed Checks: {screen.passed_checks} of {screen.total_checks}\n"
                    )
                    context_parts.append(screen_info)

                # If medicine_id not provided, try to match from scan
                if not medicine_id and scan.medicine_name:
                    med = db.query(Medicine).filter(Medicine.brand_name.ilike(f"%{scan.medicine_name}%")).first()
                    if med:
                        medicine_id = med.id

        # 2. Fetch Medicine Reference Data
        if medicine_id:
            med = db.query(Medicine).filter(Medicine.id == medicine_id).first()
            if med:
                med_info = (
                    f"**Official Reference Data for {med.brand_name}:**\n"
                    f"- Brand Name: {med.brand_name}\n"
                    f"- Generic Name: {med.generic_name}\n"
                    f"- Active Ingredients: {med.active_ingredients}\n"
                    f"- Pharmacopeial Strength: {med.strength}\n"
                    f"- Dosage Form: {med.dosage_form}\n"
                    f"- Registered Manufacturer: {med.manufacturer}\n"
                    f"- Category: {med.product_category}\n"
                    f"- Approved Clinical Uses: {med.uses or 'N/A'}\n"
                    f"- Storage Criteria: {med.storage_info or 'N/A'}\n"
                    f"- Documented Precautions & Warnings: {med.warnings or 'N/A'}\n"
                )
                context_parts.append(med_info)

                sources.append({
                    "title": f"{med.brand_name} Official Product Profile",
                    "source": med.source_type or "CDSCO / Pharmacopeia",
                    "url": med.source_url
                })

                # Fetch specific reference monographs
                refs = db.query(MedicineReference).filter(MedicineReference.medicine_id == med.id).all()
                for ref in refs:
                    context_parts.append(f"**Monograph: {ref.document_title} ({ref.source_name})**\n{ref.content}")
                    sources.append({
                        "title": ref.document_title,
                        "source": ref.source_name,
                        "url": ref.source_url
                    })

        # 3. If no specific medicine or scan, search query against medicines database
        if not context_parts:
            # Simple keyword search
            words = [w for w in user_message.lower().split() if len(w) > 3]
            for w in words:
                med = db.query(Medicine).filter(
                    (Medicine.brand_name.ilike(f"%{w}%")) | (Medicine.generic_name.ilike(f"%{w}%"))
                ).first()
                if med:
                    med_info = (
                        f"**Reference Match for '{w}': {med.brand_name}**\n"
                        f"- Generic Name: {med.generic_name}\n"
                        f"- Active Ingredients: {med.active_ingredients}\n"
                        f"- Uses: {med.uses}\n"
                        f"- Storage: {med.storage_info}\n"
                        f"- Warnings: {med.warnings}\n"
                    )
                    context_parts.append(med_info)
                    sources.append({
                        "title": f"{med.brand_name} Reference Monograph",
                        "source": med.source_type or "Official Database",
                        "url": med.source_url
                    })
                    break

        if not context_parts:
            context_parts.append(
                "No specific medicine profile was attached. General medical pharmacopeial standards and packaging regulations apply."
            )

        full_context = "\n\n".join(context_parts)

        # 4. Generate response via LLM provider
        result = LLMProvider.generate_response(
            system_prompt=SYSTEM_PROMPT,
            user_message=user_message,
            retrieved_context=full_context,
            custom_api_key=custom_api_key
        )

        return {
            "response": result["response"],
            "sources": sources,
            "provider": result.get("provider", "local"),
            "model": result.get("model", "medicheck-rag-v1")
        }
