"""Run the fictional adapter against a locally controlled API."""

import argparse
import json
import os

from .fixture import FictionalFixtureAdapter
from .http_sink import HttpBatchSink
from .runner import IngestionRunner


def main() -> None:
    parser = argparse.ArgumentParser(
        description="Submit the project's fictional ingestion fixture."
    )
    parser.add_argument("--api-url", default="http://localhost:3001")
    parser.add_argument("--job-key", required=True)
    parser.add_argument("--dry-run", action="store_true")
    args = parser.parse_args()
    token = os.environ.get("INGESTION_JOB_TOKEN", "")

    result = IngestionRunner(HttpBatchSink(args.api_url, token)).run(
        FictionalFixtureAdapter(),
        job_key=args.job_key,
        dry_run=args.dry_run,
    )
    print(json.dumps(result, indent=2, sort_keys=True))


if __name__ == "__main__":
    main()
