from abc import ABC, abstractmethod
from typing import Dict, Any


class BaseOCREngine(ABC):
    """Abstract Base Class for OCR Engines."""

    @abstractmethod
    def extract_text(self, image_path: str) -> Dict[str, Any]:
        """
        Extract text and metadata from image.
        Returns dict containing:
          - 'text': raw extracted string
          - 'confidence': float 0.0 - 1.0
          - 'engine': string name of engine used
        """
        pass
