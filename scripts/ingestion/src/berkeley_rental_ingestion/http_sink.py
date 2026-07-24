"""Authenticated standard-library client for the internal fictional endpoint."""

from __future__ import annotations

import json
from typing import Any, Callable, Dict
from urllib.request import Request, urlopen


class HttpBatchSink:
    def __init__(
        self,
        api_base_url: str,
        token: str,
        timeout_seconds: float = 30,
        opener: Callable[..., Any] = urlopen,
    ) -> None:
        if not token:
            raise ValueError("An internal ingestion token is required.")
        self.endpoint = (
            api_base_url.rstrip("/") + "/api/internal/ingestion/fictional"
        )
        self.token = token
        self.timeout_seconds = timeout_seconds
        self.opener = opener

    def submit(self, batch: Dict[str, Any]) -> Dict[str, Any]:
        request = Request(
            self.endpoint,
            data=json.dumps(batch, separators=(",", ":")).encode("utf-8"),
            headers={
                "Content-Type": "application/json",
                "X-Ingestion-Token": self.token,
            },
            method="POST",
        )
        with self.opener(request, timeout=self.timeout_seconds) as response:
            return json.loads(response.read().decode("utf-8"))
