import os
import json
from typing import Dict, Any, List, Optional
import httpx
from app.core.config import settings


class LLMProvider:
    """
    Modular LLM Provider Interface.
    Supports:
    - Google Gemini API (when GEMINI_API_KEY is configured)
    - OpenAI API (when OPENAI_API_KEY is configured)
    - Local Deterministic RAG Synthesizer (Zero-API-key fallback for offline/demo/academic evaluation)
    """

    @classmethod
    def generate_response(
        cls,
        system_prompt: str,
        user_message: str,
        retrieved_context: str,
        custom_api_key: Optional[str] = None
    ) -> Dict[str, Any]:
        api_key = None
        if isinstance(custom_api_key, str) and custom_api_key.strip():
            api_key = custom_api_key.strip()
        elif settings.GEMINI_API_KEY and isinstance(settings.GEMINI_API_KEY, str) and settings.GEMINI_API_KEY.strip():
            api_key = settings.GEMINI_API_KEY.strip()
        # 1. Try Gemini API if key is present
        if api_key:
            candidate_models = ["gemini-3.5-flash-lite", "gemini-3.1-flash-lite"]
            payload = {
                "contents": [
                    {
                        "role": "user",
                        "parts": [
                            {"text": f"System Guidelines:\n{system_prompt}\n\nContext:\n{retrieved_context}\n\nUser Question:\n{user_message}"}
                        ]
                    }
                ]
            }
            with httpx.Client(timeout=20.0) as client:
                for model_name in candidate_models:
                    try:
                        url = f"https://generativelanguage.googleapis.com/v1beta/models/{model_name}:generateContent?key={api_key}"
                        resp = client.post(url, json=payload)
                        if resp.status_code == 200:
                            data = resp.json()
                            text = data["candidates"][0]["content"]["parts"][0]["text"]
                            return {
                                "response": text,
                                "provider": "google-gemini",
                                "model": model_name
                            }
                    except Exception as e:
                        print(f"[LLM Warning] Gemini {model_name} failed: {e}")

        # 2. Try OpenAI API if key is present
        if settings.OPENAI_API_KEY:
            try:
                url = "https://api.openai.com/v1/chat/completions"
                headers = {"Authorization": f"Bearer {settings.OPENAI_API_KEY}"}
                payload = {
                    "model": "gpt-4o-mini",
                    "messages": [
                        {"role": "system", "content": f"{system_prompt}\n\nRetrieved Medical References:\n{retrieved_context}"},
                        {"role": "user", "content": user_message}
                    ]
                }
                with httpx.Client(timeout=15.0) as client:
                    resp = client.post(url, headers=headers, json=payload)
                    if resp.status_code == 200:
                        data = resp.json()
                        text = data["choices"][0]["message"]["content"]
                        return {
                            "response": text,
                            "provider": "openai",
                            "model": "gpt-4o-mini"
                        }
            except Exception as e:
                print(f"[LLM Warning] OpenAI API call failed: {e}. Falling back to local RAG synthesizer.")

        # 3. Local Deterministic Healthcare RAG Engine (Zero API Key needed)
        response_text = cls._synthesize_local_response(user_message, retrieved_context)
        return {
            "response": response_text,
            "provider": "local-rag-synthesizer",
            "model": "medicheck-rag-v1"
        }

    @classmethod
    def _synthesize_local_response(cls, user_message: str, context: str) -> str:
        q_lower = user_message.lower()

        # Check for harmful/prescriptive queries
        if any(term in q_lower for term in ["how many should i take", "can i double my dose", "give me a prescription", "diagnose me", "am i sick"]):
            return (
                "### ⚠️ Medication Safety Notice\n\n"
                "As an AI safety assistant, I **cannot prescribe medication dosages, adjust treatments, or diagnose illnesses**.\n\n"
                "Dosage requirements depend strictly on clinical history, organ function, and specific diagnosis determined by a licensed physician or pharmacist. "
                "Please consult your healthcare provider or visit an urgent care facility for personalized clinical guidance."
            )

        if "used for" in q_lower or "indication" in q_lower or "uses" in q_lower:
            return (
                f"### Clinical Indications from Official References\n\n"
                f"Based on retrieved pharmacopeial reference documentation:\n\n"
                f"{context}\n\n"
                f"> **Important Safety Disclaimer:** This information reflects approved pharmacopeial indications and is not a substitute for direct medical diagnosis."
            )

        if "storage" in q_lower or "store" in q_lower or "keep" in q_lower:
            return (
                f"### Recommended Storage Conditions\n\n"
                f"Based on statutory packaging guidelines for this formulation:\n\n"
                f"{context}\n\n"
                f"**General Best Practice:** Keep all medicines in their original moisture-impermeable blister strips, away from high-humidity areas (like bathrooms) and direct sunlight."
            )

        if "side effect" in q_lower or "warning" in q_lower or "precaution" in q_lower or "alcohol" in q_lower:
            return (
                f"### Documented Warnings & Safety Precautions\n\n"
                f"Official reference documentation highlights the following precautions:\n\n"
                f"{context}\n\n"
                f"**Adverse Reaction Protocol:** If you develop symptoms of an allergic reaction (facial swelling, skin rash, difficulty breathing), seek emergency medical assistance immediately."
            )

        if "expiry" in q_lower or "expired" in q_lower or "batch" in q_lower:
            return (
                f"### Packaging & Expiry Assessment\n\n"
                f"Reference and scan details retrieved:\n\n"
                f"{context}\n\n"
                f"**Safety Rule:** Never consume medicines past their printed expiration date or if the blister foil shows signs of perforation, discoloration, or moisture intrusion."
            )

        # General inquiry synthesizer
        return (
            f"### Verified Medicine Reference Information\n\n"
            f"Here is the context retrieved from official medicine regulatory records and scan results:\n\n"
            f"{context}\n\n"
            f"---\n"
            f"> **Patient Safety Advisory:** MediCheck AI provides informational decision support based on reference data. "
            f"Always follow the exact prescription instructions given by your treating healthcare professional."
        )
