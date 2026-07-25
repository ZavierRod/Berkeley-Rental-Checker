# Corrections, responses, questions, resources, and private tour mode

## Policy status

T21 implements the provisional workflow in ADR 0005. It is not legal approval
to launch public disputes or owner responses. California counsel and Trust
Operations must approve the response, removal, notice, appeal, evidence
retention, and conflict-of-interest policy before production.

The platform does not adjudicate legal rights. A complainant's disagreement
does not automatically remove a verified, policy-compliant review or overwrite
an official record.

## Correction request types

| Request type           | Exact target                              | Who may submit                                                     | Accepted-result behavior                                                                                                   |
| ---------------------- | ----------------------------------------- | ------------------------------------------------------------------ | -------------------------------------------------------------------------------------------------------------------------- |
| Field correction       | Property, official record, or rent record | Authenticated user                                                 | Adds a public material-change overlay; source-backed data remains visible until its source or ingestion process changes it |
| Resolution evidence    | Official record                           | Authenticated user                                                 | Adds privacy-safe resolution context without rewriting the source status                                                   |
| Entity-link correction | Property relationship                     | Authenticated user                                                 | An administrator may change the reviewed relationship state, with both a relationship audit event and a global audit log   |
| Review dispute         | Published review                          | Representative with a verified claim for the reviewed organization | Adds an under-review state and, when accepted, material-change history; disagreement alone does not remove the review      |
| Profile claim          | Organization                              | Authenticated user                                                 | An accepted claim creates the verified representative entitlement required for disputes and responses                      |

Each request has exactly one target. PostgreSQL checks enforce the request/target
combination and terminal-state timestamps. Outcomes are `ACCEPTED`,
`PARTIALLY_ACCEPTED`, or `REJECTED`; administrators can separately request more
information, after which the submitter can supplement the request.

## Privacy and audit boundaries

Correction explanations, proposed values, reviewer notes, and uploaded evidence
are private. PDF, JPEG, and PNG evidence is limited to 5 MiB, checked against
its declared type and magic bytes, stored through the encrypted private-object
boundary, held behind a clean malware-scan gate, deleted immediately when
rejected, and automatically deleted no later than 30 days after upload. Clean
content is available only to the submitter or a moderator/administrator.
Content access is recorded without putting content into logs or public
payloads.

Public correction context contains only:

- an `Under review` state and count;
- the affected field or target label;
- a privacy-safe decision summary; and
- the material-change effective date.

It excludes submitter identity, reviewer identity, tenancy-verification method,
documents, storage keys, hashes, private reviewer notes, and private evidence.
Review-dispute decisions and newly published owner responses generate
privacy-preserving notices for the reviewer without identifying the
representative or revealing evidence.

`AuditLog`, correction resolutions, evidence-access events, and response
moderation events are append-only at the database layer. A resolving
administrator cannot be the submitter or a verified representative of the
affected organization.

## Owner or manager responses

A user with an accepted profile claim may submit one response beneath a
published review involving that organization. The response:

- is labeled `Owner or manager response`;
- requires moderator review;
- follows the review privacy, threat, doxxing, discrimination, and unsupported
  accusation rules;
- cannot identify, contact, or speculate about the reviewer;
- does not edit the tenant account or rating; and
- is separate from the private evidence/dispute workflow.

## Deterministic before-you-sign rules

Rule version `2026-07-23.1` produces investigation prompts, never legal
conclusions. Every output contains at least one trigger with its record ID when
available, field, value, source name, and source URL.

| Trigger                                        | Prompt behavior                                                                      |
| ---------------------------------------------- | ------------------------------------------------------------------------------------ |
| Official record is `ACTIVE`                    | Ask for current correction and follow-up documentation                               |
| Official record is `RESOLVED`                  | Ask what work produced closure and for the closure/reinspection record               |
| Official record status is `UNKNOWN`            | Ask the issuing source for the current status; do not infer active or resolved       |
| Unit rent record is missing                    | Ask the Rent Board to confirm exact-unit coverage and available records              |
| Coverage is not `FULLY_COVERED`                | Ask which protections apply to the exact unit and proposed tenancy                   |
| Current rent is reported                       | Compare the full advertised unit amount, utilities, and fees with the source context |
| Current rent is blank/unavailable/unknown      | Ask for the full cost in writing; do not treat the blank as confirmation             |
| No confirmed current manager or leasing agent  | Ask which entity signs the lease and handles payments, maintenance, and notices      |
| A source is unavailable, unchecked, or errored | Verify the address and exact unit directly at that source                            |

Every question uses the same four-part explanation:

1. what the record says;
2. what it may mean;
3. what it does not prove; and
4. where to verify it.

## Centrally managed resources

Tenant resources are database records with category, emergency/official flags,
description, URL, optional phone and availability note, sort order, active
state, and review date. Administrators can add or update records without a code
release. Public output includes active records only.

The seed directory was reviewed on 2026-07-23 against these primary pages:

- [City of Berkeley emergency guidance](https://berkeleyca.gov/safety-health/police/report-crime)
- [Berkeley Rent Board Housing Counseling](https://rentboard.berkeleyca.gov/services/housing-counseling)
- [City Housing Code Inspections](https://berkeleyca.gov/doing-business/operating-berkeley/landlords/housing-code-inspections)
- [UC Berkeley Student Legal Services](https://sls.berkeley.edu/mission_services/services/)
- [California Civil Rights Department housing resources](https://calcivilrights.ca.gov/housing/)
- [East Bay Community Law Center housing services](https://ebclc.org/get-help/housing-services/)
- [California LIHEAP](https://www.csd.ca.gov/Pages/LIHEAPProgram.aspx)

Resource availability, eligibility, hours, and contact information can change.
ADR 0006 requires a 90-day review target and a 120-day stale threshold.

## Private mobile tour mode

An authenticated user receives a property- and optional-unit-scoped checklist:

- confirm exact unit and management company;
- confirm exact-unit coverage;
- test water, heat, locks, windows, outlets, and ventilation;
- inspect for moisture, pests, damage, and cosmetic cover-up;
- confirm utilities and recurring fees;
- put repairs and cost promises in writing; and
- verify unresolved questions before paying a deposit or signing.

Completion state and notes use owner-scoped endpoints. Notes are absent from
all public property, question, review, resource, correction, and future share
payloads. They never become public reviews automatically.

## Endpoints

```http
POST  /api/corrections
PATCH /api/corrections/:correctionId
POST  /api/corrections/:correctionId/evidence
POST  /api/correction-evidence/:evidenceId/access
GET   /api/account/corrections
GET   /api/account/notices

GET   /api/admin/corrections
POST  /api/admin/corrections/:correctionId/review
POST  /api/admin/corrections/:correctionId/resolve

POST  /api/reviews/:reviewId/responses
PATCH /api/responses/:responseId
GET   /api/admin/responses
POST  /api/admin/responses/:responseId/moderate

GET   /api/properties/:propertyId/correction-context
GET   /api/organizations/:organizationId/correction-context
GET   /api/reviews/:reviewId/correction-context

GET   /api/properties/:propertyId/questions
GET   /api/resources
GET   /api/admin/resources
POST  /api/admin/resources
PATCH /api/admin/resources/:resourceId

GET   /api/properties/:propertyId/tour-checklist
PATCH /api/tour-checklists/:checklistId/items/:itemKey
```
