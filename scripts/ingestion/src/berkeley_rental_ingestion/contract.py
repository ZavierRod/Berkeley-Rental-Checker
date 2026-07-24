"""Versioned, source-agnostic ingestion adapter contract."""

from __future__ import annotations

from abc import ABC, abstractmethod
from dataclasses import dataclass, field
from datetime import datetime, timezone
from typing import Any, Dict, List, Optional

CONTRACT_VERSION = "1.0"


def isoformat_utc(value: datetime) -> str:
    """Serialize a timezone-aware datetime using the API's UTC convention."""
    if value.tzinfo is None:
        raise ValueError("Ingestion timestamps must be timezone-aware.")
    return value.astimezone(timezone.utc).isoformat().replace("+00:00", "Z")


@dataclass(frozen=True)
class SourceDefinition:
    slug: str
    name: str
    base_url: str
    terms_notes: str
    source_type: str = "FICTIONAL_FIXTURE"
    approval_status: str = "PROTOTYPE_APPROVED"
    is_fictional: bool = True

    def to_dict(self) -> Dict[str, Any]:
        return {
            "slug": self.slug,
            "name": self.name,
            "baseUrl": self.base_url,
            "termsNotes": self.terms_notes,
            "sourceType": self.source_type,
            "approvalStatus": self.approval_status,
            "isFictional": self.is_fictional,
        }


@dataclass(frozen=True)
class SourceRecord:
    external_id: str
    values: Dict[str, Any]
    raw_payload: Optional[Any] = None
    raw_reference: Optional[str] = None
    source_updated_at: Optional[datetime] = None

    def to_dict(self) -> Dict[str, Any]:
        result: Dict[str, Any] = {
            "externalId": self.external_id,
            "values": self.values,
        }
        if self.raw_payload is not None:
            result["rawPayload"] = self.raw_payload
        if self.raw_reference is not None:
            result["rawReference"] = self.raw_reference
        if self.source_updated_at is not None:
            result["sourceUpdatedAt"] = isoformat_utc(self.source_updated_at)
        return result


@dataclass(frozen=True)
class AdapterError:
    attempt: int
    code: str
    message: str
    retryable: bool

    def to_dict(self) -> Dict[str, Any]:
        return {
            "attempt": self.attempt,
            "code": self.code,
            "message": self.message,
            "retryable": self.retryable,
        }


@dataclass
class AdapterResult:
    records: List[Any] = field(default_factory=list)
    retrieved_at: datetime = field(
        default_factory=lambda: datetime.now(timezone.utc)
    )


class SourceAdapter(ABC):
    """Adapters retrieve and normalize records; they never persist them."""

    contract_version = CONTRACT_VERSION
    adapter_version: str
    parser_version: str
    source: SourceDefinition

    @abstractmethod
    def retrieve(self) -> AdapterResult:
        """Retrieve one source snapshot or raise a classified adapter error."""
