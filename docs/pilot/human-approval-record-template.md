# Pilot human approval record

This template records a real accountable decision; a prepared template is not
approval.

The repository packet is `config/pilot-human-approvals.json`. It contains the
exact artifacts assigned to each role and their SHA-256 digests. Run
`pnpm verify:pilot-human-approvals` before review: a changed, missing, extra, or
misassigned artifact fails closed. The command is expected to exit nonzero
while any role remains pending.

The named or signed approval itself belongs in the restricted decision
workspace, not the public repository. Record its SHA-256 digest in
`evidenceRecordSha256`; use the privacy-minimized role code in `reviewerCode`.
The restricted record must contain:

- release/build identifier;
- property and source manifest versions;
- environment;
- accountable person's name and role;
- decision date and `APPROVED`, `HOLD`, or `REJECTED` decision;
- every condition or issue identifier; and
- signature or the organization's accepted approval evidence.

An approval applies only to the exact artifact digests recorded in the packet.
Any reviewed-artifact change invalidates the packet until the changed material
is reviewed and a new accountable decision is recorded. A digest proves
binding, not identity or authority; the release owner must separately verify
the restricted record and its signer.

## Required owners

| Repository role     | Reviewer code prefix | Required restricted owner |
| ------------------- | -------------------- | ------------------------- |
| CALIFORNIA_COUNSEL  | `CC-`                | California counsel        |
| PRIVACY_LEAD        | `PL-`                | Privacy Lead              |
| TRUST_OPERATIONS    | `TO-`                | Trust Operations          |
| DATA_STEWARD        | `DS-`                | Data Steward              |
| PRODUCT_OWNER       | `PO-`                | Product Owner             |
| PRODUCTION_SECURITY | `PS-`                | Production Security       |
| SUPPORT_OWNER       | `SO-`                | Named pilot support owner |

For `HOLD` or `REJECTED`, add at least one governed `APR-###` issue reference.
For `APPROVED`, the issue list must be empty; unresolved conditions cannot be
encoded as approval. Data Steward approval also requires the independently
accepted full-cohort record in `config/pilot-data-review.json`.

## Required confirmations

- Exact source access/field/retention/republication approvals are attached.
- Policy drafts were reviewed and required changes landed.
- Moderator and incident staffing is named for every invitation window.
- Production storage, restore, smoke, rollback, alert, advisory, accessibility,
  and stop-condition exercises are evidenced.
- Monetization is FREE_ONLY unless T27 and payment safety are complete.
- No UC Berkeley affiliation or endorsement is implied.

Any pending role, invalid artifact digest, inaccessible accountability record,
unverified signer, or blank confirmation leaves the launch decision at HOLD.
