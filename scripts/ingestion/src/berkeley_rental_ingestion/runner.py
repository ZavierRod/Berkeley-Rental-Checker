"""Retrying orchestration from a versioned adapter to an ingestion sink."""

from __future__ import annotations

import time
from typing import Any, Callable, Dict, List, Protocol

from .contract import AdapterError, CONTRACT_VERSION, SourceAdapter, isoformat_utc
from .errors import AdapterFailure


class BatchSink(Protocol):
    def submit(self, batch: Dict[str, Any]) -> Dict[str, Any]:
        ...


class IngestionRunner:
    def __init__(
        self,
        sink: BatchSink,
        max_attempts: int = 3,
        base_retry_seconds: float = 0.25,
        sleep: Callable[[float], None] = time.sleep,
    ) -> None:
        if max_attempts < 1:
            raise ValueError("max_attempts must be at least one")
        self.sink = sink
        self.max_attempts = max_attempts
        self.base_retry_seconds = base_retry_seconds
        self.sleep = sleep

    def run(
        self, adapter: SourceAdapter, job_key: str, dry_run: bool = False
    ) -> Dict[str, Any]:
        if adapter.contract_version != CONTRACT_VERSION:
            raise ValueError(
                "Unsupported adapter contract version "
                f"{adapter.contract_version}; expected {CONTRACT_VERSION}."
            )
        if not adapter.source.is_fictional:
            raise ValueError("This prototype runner accepts fictional sources only.")

        errors: List[AdapterError] = []
        records: List[Any] = []
        retrieved_at = None

        for attempt in range(1, self.max_attempts + 1):
            try:
                result = adapter.retrieve()
                records = result.records
                retrieved_at = result.retrieved_at
                break
            except AdapterFailure as error:
                errors.append(
                    AdapterError(
                        attempt=attempt,
                        code=error.code,
                        message=str(error),
                        retryable=error.retryable,
                    )
                )
                if not error.retryable or attempt == self.max_attempts:
                    break
                self.sleep(self.base_retry_seconds * (2 ** (attempt - 1)))

        if retrieved_at is None:
            from datetime import datetime, timezone

            retrieved_at = datetime.now(timezone.utc)

        batch = {
            "adapterErrors": [error.to_dict() for error in errors],
            "adapterVersion": adapter.adapter_version,
            "contractVersion": CONTRACT_VERSION,
            "dryRun": dry_run,
            "jobKey": job_key,
            "parserVersion": adapter.parser_version,
            "records": records,
            "retrievedAt": isoformat_utc(retrieved_at),
            "retryCount": max(0, len(errors) - (1 if not records else 0)),
            "source": adapter.source.to_dict(),
        }
        return self.sink.submit(batch)
