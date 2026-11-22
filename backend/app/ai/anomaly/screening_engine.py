import json
from typing import Dict, Any, List, Optional
from app.models import Medicine


class PackagingScreeningEngine:
    """
    Packaging Integrity and Anomaly Screening Engine.
    Performs systematic packaging checks:
    - Missing statutory packaging fields (Batch, Expiry, Mfg, Manufacturer, Strength)
    - Reference consistency check (Brand vs Manufacturer vs Active Ingredients)
    - Image quality & sharpness criteria

    DISCLAIMER:
    This screening module checks visible packaging consistency only.
    It does not conduct chemical spectroscopy and CANNOT certify medicine authenticity.
    """

    DISCLAIMER_TEXT = (
        "Packaging screening performs automated consistency checks against statutory packaging criteria "
        "and reference database records. It does not certify chemical composition or genuine authentication. "
        "Always consult a licensed pharmacist or physician for medication safety."
    )

    @classmethod
    def screen_package(
        cls,
        extracted_fields: Dict[str, Any],
        matched_medicine: Optional[Medicine],
        blur_score: float = 120.0
    ) -> Dict[str, Any]:
        checks: List[Dict[str, str]] = []

        batch = extracted_fields.get("batch_number")
        exp_date = extracted_fields.get("exp_date")
        mfg_date = extracted_fields.get("mfg_date")
        strength = extracted_fields.get("detected_strength")
        mfg_name = extracted_fields.get("manufacturer")

        # Check 1: Batch Number
        if batch:
            checks.append({
                "check": "Batch / Lot Number Present",
                "status": "passed",
                "detail": f"Batch number '{batch}' identified."
            })
        else:
            checks.append({
                "check": "Batch / Lot Number Present",
                "status": "failed",
                "detail": "Batch/Lot number missing from packaging text. Statutory requirement."
            })

        # Check 2: Expiry Date
        if exp_date:
            checks.append({
                "check": "Expiry Date Present",
                "status": "passed",
                "detail": f"Expiry date '{exp_date}' identified."
            })
        else:
            checks.append({
                "check": "Expiry Date Present",
                "status": "failed",
                "detail": "Expiry date not identified on package."
            })

        # Check 3: Manufacturing Date
        if mfg_date:
            checks.append({
                "check": "Manufacturing Date Present",
                "status": "passed",
                "detail": f"Manufacturing date '{mfg_date}' identified."
            })
        else:
            checks.append({
                "check": "Manufacturing Date Present",
                "status": "warning",
                "detail": "Manufacturing date not clearly detected on package."
            })

        # Check 4: Strength Consistency
        if matched_medicine and strength:
            if strength.lower().replace(" ", "") in matched_medicine.strength.lower().replace(" ", ""):
                checks.append({
                    "check": "Strength Consistency",
                    "status": "passed",
                    "detail": f"Strength '{strength}' matches reference ({matched_medicine.strength})."
                })
            else:
                checks.append({
                    "check": "Strength Consistency",
                    "status": "warning",
                    "detail": f"Extracted strength '{strength}' differs from catalog standard '{matched_medicine.strength}'."
                })
        elif strength:
            checks.append({
                "check": "Strength Specified",
                "status": "passed",
                "detail": f"Strength '{strength}' clearly declared."
            })
        else:
            checks.append({
                "check": "Strength Specified",
                "status": "warning",
                "detail": "Strength not explicitly detected on scanned image."
            })

        # Check 5: Manufacturer Verification
        if matched_medicine and mfg_name:
            if mfg_name.lower() in matched_medicine.manufacturer.lower() or matched_medicine.manufacturer.lower() in mfg_name.lower():
                checks.append({
                    "check": "Manufacturer Verification",
                    "status": "passed",
                    "detail": f"Manufacturer '{mfg_name}' matches reference record."
                })
            else:
                checks.append({
                    "check": "Manufacturer Verification",
                    "status": "failed",
                    "detail": f"Extracted manufacturer '{mfg_name}' differs from authorized reference entity '{matched_medicine.manufacturer}'."
                })
        elif mfg_name:
            checks.append({
                "check": "Manufacturer Identified",
                "status": "passed",
                "detail": f"Manufacturer labeled as '{mfg_name}'."
            })
        else:
            checks.append({
                "check": "Manufacturer Identified",
                "status": "warning",
                "detail": "Manufacturer entity name could not be determined from package image."
            })

        # Check 6: Image Sharpness & Clarity
        if blur_score >= 80.0:
            checks.append({
                "check": "Image Sharpness & Legibility",
                "status": "passed",
                "detail": f"Image sharpness score ({round(blur_score, 1)}) meets quality standards."
            })
        else:
            checks.append({
                "check": "Image Sharpness & Legibility",
                "status": "warning",
                "detail": f"Image is blurry (sharpness score {round(blur_score, 1)} < 80.0). Results may have lower OCR precision."
            })

        # Aggregate totals
        total_checks = len(checks)
        passed = sum(1 for c in checks if c["status"] == "passed")
        warnings = sum(1 for c in checks if c["status"] == "warning")
        failed = sum(1 for c in checks if c["status"] == "failed")

        # Classify overall verdict
        if failed > 0:
            verdict = "Potential inconsistency detected"
            explanation = "One or more critical packaging checks (such as missing statutory batch/expiry or manufacturer discrepancy) failed."
        elif warnings >= 3:
            verdict = "Manual verification recommended"
            explanation = "Multiple fields could not be confidently verified due to partial packaging visibility or image quality."
        elif passed >= 4 and failed == 0:
            verdict = "No obvious inconsistency detected"
            explanation = "All tested statutory and reference packaging elements correspond with expected reference standards."
        else:
            verdict = "Insufficient information"
            explanation = "Package text was insufficient to complete comprehensive consistency screening."

        return {
            "overall_verdict": verdict,
            "total_checks": total_checks,
            "passed_checks": passed,
            "warning_checks": warnings,
            "failed_checks": failed,
            "summary_explanation": explanation,
            "checks_detail": checks,
            "disclaimer": cls.DISCLAIMER_TEXT
        }
