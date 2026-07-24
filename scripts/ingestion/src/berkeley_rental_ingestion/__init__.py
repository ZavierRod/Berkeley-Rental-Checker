"""Ingestion foundations for Berkeley Rental Check."""

"""Public ingestion framework API."""

from .contract import (
    CONTRACT_VERSION,
    AdapterError,
    AdapterResult,
    SourceAdapter,
    SourceDefinition,
    SourceRecord,
)
from .fixture import FictionalFixtureAdapter
from .http_sink import HttpBatchSink
from .runner import IngestionRunner

PACKAGE_STATUS = "fictional-framework-ready"

__all__ = [
    "CONTRACT_VERSION",
    "AdapterError",
    "AdapterResult",
    "FictionalFixtureAdapter",
    "HttpBatchSink",
    "IngestionRunner",
    "SourceAdapter",
    "SourceDefinition",
    "SourceRecord",
]
