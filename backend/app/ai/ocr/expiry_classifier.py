from datetime import datetime, timezone
from typing import Dict, Any, Optional
from dateutil import parser
from app.core.config import settings


class ExpiryClassifier:
    """
    Evaluates packaging expiry date strings against the current UTC date.
    Returns:
    - 'valid': Medicine is within its safe shelf life.
    - 'expiring_soon': Expiry falls within EXPIRY_WARNING_DAYS (default 60 days).
    - 'expired': Date is strictly in the past.
    - 'unknown': Ambiguous or unparseable date.

    CRITICAL SAFETY RULE:
    A future expiry date does not guarantee pharmacological safety or authentic composition.
    """

    @classmethod
    def parse_expiry_date(cls, date_str: Optional[str]) -> Optional[datetime]:
        if not date_str:
            return None

        # Clean string
        cleaned = date_str.strip().replace(" ", "").replace(".", "/").replace("-", "/")

        parts = cleaned.split("/")
        try:
            # Handle MM/YY or MM/YYYY
            if len(parts) == 2:
                m, y = int(parts[0]), int(parts[1])
                if y < 100:
                    y += 2000
                # End of month
                if m in (1, 3, 5, 7, 8, 10, 12):
                    day = 31
                elif m == 2:
                    day = 29 if (y % 4 == 0 and (y % 100 != 0 or y % 400 == 0)) else 28
                else:
                    day = 30
                return datetime(y, m, day, 23, 59, 59, tzinfo=timezone.utc)
            # Handle DD/MM/YYYY
            elif len(parts) == 3:
                d, m, y = int(parts[0]), int(parts[1]), int(parts[2])
                if y < 100:
                    y += 2000
                return datetime(y, m, d, 23, 59, 59, tzinfo=timezone.utc)
        except Exception:
            pass

        # Try generic parser
        try:
            parsed = parser.parse(date_str)
            if not parsed.tzinfo:
                parsed = parsed.replace(tzinfo=timezone.utc)
            return parsed
        except Exception:
            return None

    @classmethod
    def classify(cls, exp_date_str: Optional[str]) -> Dict[str, Any]:
        if not exp_date_str:
            return {
                "status": "unknown",
                "days_remaining": None,
                "parsed_date": None,
                "message": "Expiry date not identified on packaging. Manual pharmacist verification required."
            }

        parsed_exp = cls.parse_expiry_date(exp_date_str)
        if not parsed_exp:
            return {
                "status": "unknown",
                "days_remaining": None,
                "parsed_date": None,
                "message": f"Ambiguous expiry date format '{exp_date_str}'. Please verify manually."
            }

        now = datetime.now(timezone.utc)
        remaining_delta = parsed_exp - now
        days_remaining = remaining_delta.days

        warning_threshold = settings.EXPIRY_WARNING_DAYS

        if days_remaining < 0:
            status = "expired"
            message = f"EXPIRED: This medicine expired {abs(days_remaining)} days ago ({parsed_exp.strftime('%b %Y')}). Do NOT ingest or administer."
        elif days_remaining <= warning_threshold:
            status = "expiring_soon"
            message = f"EXPIRING SOON: Medicine expires in {days_remaining} days ({parsed_exp.strftime('%b %Y')}). Avoid long-term stockpiling."
        else:
            status = "valid"
            message = f"Valid: Expiry date is {parsed_exp.strftime('%b %Y')} ({days_remaining} days remaining). Store under recommended packaging conditions."

        return {
            "status": status,
            "days_remaining": days_remaining,
            "parsed_date": parsed_exp.isoformat(),
            "message": message
        }
