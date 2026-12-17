import math
from typing import Literal
from pydantic import BaseModel, ConfigDict, Field, field_validator


TransactionTypeLiteral = Literal["CASH_IN", "CASH_OUT", "DEBIT", "PAYMENT", "TRANSFER"]


class FraudPredictionRequest(BaseModel):
    model_config = ConfigDict(extra="forbid")

    amount: float = Field(..., gt=0, description="Positive transaction amount")
    transactionType: str = Field(..., description="Transaction type (e.g., TRANSFER)")
    hourOfDay: int = Field(default=0, ge=0, le=23, description="Hour of day (0-23 UTC)")

    @field_validator("amount")
    @classmethod
    def validate_finite_amount(cls, v: float) -> float:
        if not math.isfinite(v):
            raise ValueError("Amount must be a finite number.")
        return v

    @field_validator("transactionType")
    @classmethod
    def validate_transaction_type(cls, v: str) -> str:
        normalized = v.strip().upper()
        allowed = {"CASH_IN", "CASH_OUT", "DEBIT", "PAYMENT", "TRANSFER"}
        if normalized not in allowed:
            raise ValueError(f"Unsupported transactionType '{v}'. Allowed: {sorted(allowed)}")
        return normalized


class FraudPredictionResponse(BaseModel):
    riskScore: float
    riskLevel: str
    suspicious: bool
    modelVersion: str
    riskIndicators: list[str]
