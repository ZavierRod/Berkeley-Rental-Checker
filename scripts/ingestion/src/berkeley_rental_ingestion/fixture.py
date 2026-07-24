"""A deterministic adapter containing fictional records only."""

from __future__ import annotations

from copy import deepcopy
from datetime import datetime, timezone
from typing import Any, List, Optional

from .contract import AdapterResult, SourceAdapter, SourceDefinition
from .errors import RetryableAdapterFailure

FICTIONAL_SOURCE = SourceDefinition(
    slug="fictional-berkeley-housing-lab",
    name="Fictional Berkeley Housing Lab",
    base_url="fixture://fictional-berkeley-housing-lab/v1",
    terms_notes=(
        "Synthetic test fixture created for this project. It is not an official "
        "record and must never be represented as real property information."
    ),
)

DEFAULT_RECORDS: List[Any] = [
    {
        "externalId": "fictional-property-001",
        "values": {
            "displayAddress": "1000 Fictional Way, Berkeley, CA 94720",
            "unitCount": 4,
            "recordLabel": "Synthetic four-unit fixture",
        },
        "rawPayload": {
            "fixture": True,
            "sourceRow": "fictional-property-001",
        },
        "rawReference": "fixture://fictional-berkeley-housing-lab/v1#001",
        "sourceUpdatedAt": "2026-01-15T00:00:00Z",
    },
    {
        "externalId": "fictional-property-002",
        "values": {
            "displayAddress": "2000 Example Avenue, Berkeley, CA 94704",
            "unitCount": 2,
            "recordLabel": "Synthetic duplex fixture",
        },
        "rawPayload": {
            "fixture": True,
            "sourceRow": "fictional-property-002",
        },
        "rawReference": "fixture://fictional-berkeley-housing-lab/v1#002",
        "sourceUpdatedAt": "2026-01-16T00:00:00Z",
    },
]


class FictionalFixtureAdapter(SourceAdapter):
    contract_version = "1.0"
    adapter_version = "fixture-1.0.0"
    parser_version = "fixture-parser-1.0.0"
    source = FICTIONAL_SOURCE

    def __init__(
        self,
        records: Optional[List[Any]] = None,
        failures_before_success: int = 0,
    ) -> None:
        self._records = deepcopy(DEFAULT_RECORDS if records is None else records)
        self._remaining_failures = failures_before_success

    def retrieve(self) -> AdapterResult:
        if self._remaining_failures > 0:
            self._remaining_failures -= 1
            raise RetryableAdapterFailure("Injected fictional transient failure.")

        return AdapterResult(
            records=deepcopy(self._records),
            retrieved_at=datetime.now(timezone.utc),
        )
