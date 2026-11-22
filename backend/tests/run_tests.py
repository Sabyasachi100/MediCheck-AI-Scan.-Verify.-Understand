import sys
from test_api import (
    test_auth_login,
    test_medicines_list,
    test_ocr_field_extractor,
    test_expiry_classifier,
    test_packaging_screening,
    test_create_scan_pipeline,
    test_rag_assistant,
    test_reports_dashboard
)

tests = [
    ("Auth Login & Token", test_auth_login),
    ("Medicines List & Detail Retrieval", test_medicines_list),
    ("OCR Field Extractor (Batch/Exp/Mfg/Strength)", test_ocr_field_extractor),
    ("Expiry Classifier (Valid/Expiring/Expired)", test_expiry_classifier),
    ("Packaging Anomaly Screening Engine", test_packaging_screening),
    ("End-to-End Scan Creation Pipeline", test_create_scan_pipeline),
    ("RAG AI Assistant Query & Source Grounding", test_rag_assistant),
    ("Reports & Analytics Dashboard Stats", test_reports_dashboard),
]

passed = 0
failed = 0

print("==================================================")
print("     MEDICHECK AI - BACKEND TEST RUNNER           ")
print("==================================================")

for name, test_fn in tests:
    try:
        test_fn()
        print(f"  [PASS] {name}")
        passed += 1
    except Exception as e:
        print(f"  [FAIL] {name}: {e}")
        failed += 1

print("==================================================")
print(f"Result: {passed} passed, {failed} failed")
print("==================================================")

if failed > 0:
    sys.exit(1)
