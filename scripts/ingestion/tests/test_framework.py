import json
import sys
import unittest
from pathlib import Path

PACKAGE_ROOT = Path(__file__).resolve().parents[1] / "src"
sys.path.insert(0, str(PACKAGE_ROOT))

from berkeley_rental_ingestion import (  # noqa: E402
    CONTRACT_VERSION,
    FictionalFixtureAdapter,
    HttpBatchSink,
    IngestionRunner,
)
from berkeley_rental_ingestion.contract import SourceDefinition  # noqa: E402
from berkeley_rental_ingestion.errors import (  # noqa: E402
    PermanentAdapterFailure,
)
from berkeley_rental_ingestion.fixture import DEFAULT_RECORDS  # noqa: E402


class RecordingSink:
    def __init__(self):
        self.batches = []

    def submit(self, batch):
        self.batches.append(batch)
        return {"accepted": True, "batch": batch}


class FakeResponse:
    def __init__(self, body):
        self.body = body

    def __enter__(self):
        return self

    def __exit__(self, *_args):
        return None

    def read(self):
        return json.dumps(self.body).encode("utf-8")


class AlwaysFailsAdapter(FictionalFixtureAdapter):
    def retrieve(self):
        raise PermanentAdapterFailure("Injected permanent fixture failure.")


class FrameworkTest(unittest.TestCase):
    def test_fixture_contract_is_versioned_and_fictional(self):
        adapter = FictionalFixtureAdapter()

        self.assertEqual(adapter.contract_version, CONTRACT_VERSION)
        self.assertTrue(adapter.source.is_fictional)
        self.assertEqual(adapter.source.source_type, "FICTIONAL_FIXTURE")
        self.assertTrue(all(row["rawPayload"]["fixture"] for row in DEFAULT_RECORDS))

    def test_retry_errors_and_backoff_are_accounted_before_success(self):
        sink = RecordingSink()
        sleeps = []
        runner = IngestionRunner(
            sink,
            max_attempts=3,
            base_retry_seconds=0.5,
            sleep=sleeps.append,
        )

        result = runner.run(
            FictionalFixtureAdapter(failures_before_success=2),
            "retry-job",
        )
        batch = result["batch"]

        self.assertEqual(sleeps, [0.5, 1.0])
        self.assertEqual(batch["retryCount"], 2)
        self.assertEqual(len(batch["adapterErrors"]), 2)
        self.assertEqual(len(batch["records"]), 2)
        self.assertTrue(all(error["retryable"] for error in batch["adapterErrors"]))

    def test_terminal_failure_is_submitted_for_auditable_failed_run(self):
        sink = RecordingSink()
        result = IngestionRunner(sink).run(AlwaysFailsAdapter(), "failed-job")
        batch = result["batch"]

        self.assertEqual(batch["records"], [])
        self.assertEqual(batch["retryCount"], 0)
        self.assertEqual(batch["adapterErrors"][0]["attempt"], 1)
        self.assertFalse(batch["adapterErrors"][0]["retryable"])

    def test_dry_run_flag_reaches_sink_without_changing_adapter_behavior(self):
        sink = RecordingSink()
        result = IngestionRunner(sink).run(
            FictionalFixtureAdapter(), "preview-job", dry_run=True
        )

        self.assertTrue(result["batch"]["dryRun"])
        self.assertEqual(len(sink.batches), 1)

    def test_runner_rejects_a_nonfictional_source(self):
        adapter = FictionalFixtureAdapter()
        adapter.source = SourceDefinition(
            slug="real-source",
            name="Real source",
            base_url="https://example.gov",
            terms_notes="Not approved.",
            source_type="OPEN_DATA",
            approval_status="UNKNOWN",
            is_fictional=False,
        )

        with self.assertRaisesRegex(ValueError, "fictional sources only"):
            IngestionRunner(RecordingSink()).run(adapter, "blocked-real-job")

    def test_http_sink_sets_internal_auth_and_serializes_batch(self):
        captured = {}

        def opener(request, timeout):
            captured["request"] = request
            captured["timeout"] = timeout
            return FakeResponse({"status": "SUCCEEDED"})

        sink = HttpBatchSink(
            "http://localhost:3001/",
            "secret-token",
            timeout_seconds=7,
            opener=opener,
        )
        response = sink.submit({"contractVersion": "1.0"})

        self.assertEqual(response, {"status": "SUCCEEDED"})
        self.assertEqual(
            captured["request"].full_url,
            "http://localhost:3001/api/internal/ingestion/fictional",
        )
        self.assertEqual(
            captured["request"].get_header("X-ingestion-token"),
            "secret-token",
        )
        self.assertEqual(captured["timeout"], 7)
        self.assertEqual(
            json.loads(captured["request"].data.decode("utf-8")),
            {"contractVersion": "1.0"},
        )


if __name__ == "__main__":
    unittest.main()
