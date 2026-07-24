# Report shell and no-result boundaries

## API-backed report shell

`/property/[propertyId]` loads only the curated public property contract. The
header and available-facts section may display canonical address,
neighborhood, property type, construction year, parcel identifier, known unit
count, and the selected unit's bedroom/bathroom counts.

The report deliberately does not infer or fabricate:

- rent-regulation coverage or rent amounts;
- permits, inspections, complaints, or violations;
- tenant reviews or ratings;
- owner or management relationships;
- source completeness beyond the fictional seed.

Each later domain renders `Data unavailable` and `Not yet checked`. An
unrecognized `unitId` produces a visible warning and building-only view; facts
from another unit are never used as a fallback.

The decision brief separates what is known, unclear, worth asking, and
available to verify. The absence of connected evidence is always described as
insufficient coverage, never a clean record or “no issues.”

## No-result research requests

A no-match search remains separate from the public property catalog. The user
must confirm the entered Berkeley, CA address before submitting. Submission
creates or updates a `ResearchRequest`, not a `Property`, and the interface
does not perform external research.

The queue is keyed by normalized address and stores:

- display and normalized address;
- workflow status;
- aggregate request count;
- first/last request and audit timestamps.

It stores no requester account, contact details, session, IP address, or user
agent. A volatile per-client rate limiter provides an initial abuse control
without persisting a client identifier. Multi-instance and adversarial
hardening remains explicitly assigned to T25.

The no-result state links users directly to the official Berkeley Rent Board
unit lookup, City permit-record research, and housing-code inspection guidance,
and supplies a universal before-you-sign checklist. These links are guidance;
their external source contents are not ingested or republished.
