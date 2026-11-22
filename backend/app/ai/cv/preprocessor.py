import os
import cv2
import numpy as np


class ImagePreprocessor:
    """
    OpenCV-based Image Preprocessing Pipeline for Medicine Packaging.
    Performs:
    1. Image loading & dimension check
    2. Blur detection using Laplacian variance
    3. Grayscale conversion & Contrast Limited Adaptive Histogram Equalization (CLAHE)
    4. Adaptive thresholding and noise filtering
    5. Saving optimized image for OCR
    """

    @staticmethod
    def calculate_blur(image_gray: np.ndarray) -> float:
        """Computes variance of the Laplacian. Higher score = sharper image. Score < 80 indicates blur."""
        return float(cv2.Laplacian(image_gray, cv2.CV_64F).var())

    @staticmethod
    def calculate_contrast(image_gray: np.ndarray) -> float:
        """Computes standard deviation of pixel intensities."""
        return float(image_gray.std())

    @classmethod
    def preprocess_image(cls, input_path: str, output_path: str) -> dict:
        if not os.path.exists(input_path):
            raise FileNotFoundError(f"Input image not found: {input_path}")

        image = cv2.imread(input_path)
        if image is None:
            raise ValueError(f"Unable to decode image from path: {input_path}")

        height, width = image.shape[:2]

        # Convert to grayscale
        gray = cv2.cvtColor(image, cv2.COLOR_BGR2GRAY)

        # Blur and contrast scores
        blur_score = cls.calculate_blur(gray)
        contrast_score = cls.calculate_contrast(gray)

        # Apply CLAHE to enhance text contrast on metallic/blister packages
        clahe = cv2.createCLAHE(clipLimit=2.5, tileGridSize=(8, 8))
        enhanced = clahe.apply(gray)

        # Gentle bilateral filter to smooth noise while preserving text edges
        filtered = cv2.bilateralFilter(enhanced, d=7, sigmaColor=50, sigmaSpace=50)

        # Save processed image
        os.makedirs(os.path.dirname(output_path), exist_ok=True)
        cv2.imwrite(output_path, filtered)

        return {
            "width": width,
            "height": height,
            "blur_score": round(blur_score, 2),
            "contrast_score": round(contrast_score, 2),
            "is_blurry": blur_score < 75.0,
            "processed_path": output_path
        }
