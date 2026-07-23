# Berkeley Rental Check

> A student-focused rental due-diligence platform for Berkeley. Students enter a prospective rental address and see public records, verified tenant experiences, landlord or management history, and questions to ask before signing a lease.

---

## 1. Product Summary

**Working name:** Berkeley Rental Check  
**Alternative names:** Bear Housing Report, Before the Lease, Cal Rental Check, Berkeley Housing Report  
**Initial market:** Berkeley, California  
**Primary audience:** UC Berkeley students and other Berkeley renters  
**Core promise:**

> Enter a Berkeley rental address before signing. See official records, previous tenant experiences, management history, and potential questions to investigate.

The product should feel like a **Carfax report for Berkeley rentals**, not merely a public blacklist.

The initial version should help students answer:

- Is this unit rent controlled?
- Are there known housing-code or permit issues?
- Who owns or manages the property?
- Does the same owner control other Berkeley properties?
- Have verified tenants reported recurring problems?
- What should I ask before signing the lease?
- Where can I get official tenant help?

---

## 2. Problem

Berkeley students often sign leases:

- Under time pressure
- With limited knowledge of local rental law
- Without knowing the building's history
- Without knowing the landlord or management company's broader track record
- Based on listing photos and short tours
- Without understanding lease clauses
- Without knowing whether prior tenants had recurring issues

Existing information is fragmented across:

- Berkeley Rent Board tools
- City housing and permit records
- Property records
- Reddit
- Google reviews
- Student group chats
- Facebook housing groups
- Word of mouth

The product should organize this information around the **specific rental address** a student is considering.

---

## 3. Product Principles

1. **Address first**  
   The main interaction is searching for a rental address.

2. **Official records are clearly distinguished**  
   Government records must never be mixed visually with tenant opinions.

3. **Neutral and evidence-based**  
   Avoid inflammatory labels such as "slumlord," "criminal," or "scammer."

4. **Transparent scoring**  
   Every score must show how it was calculated.

5. **Useful even with incomplete data**  
   A report should still provide questions to ask and relevant resources.

6. **Student friendly**  
   Explain rental concepts in plain language.

7. **Privacy preserving**  
   Do not publicly identify student reviewers.

8. **Correction friendly**  
   Owners, managers, and tenants should have a clear process for correcting inaccurate information.

9. **Not legal advice**  
   The platform provides information and educational guidance, not legal conclusions.

---

## 4. Target Users

### Primary user: Student apartment seeker

A UC Berkeley student who has found a room or apartment and wants to investigate it before signing.

#### Needs

- Fast address lookup
- Simple risk summary
- Rent-control information
- Building-condition history
- Reviews from actual tenants
- Lease questions to ask
- Clear next steps

### Secondary user: Current tenant

A current tenant who wants to:

- Understand public information about the unit
- Submit a verified experience
- Document a recurring building problem
- Find Berkeley tenant resources

### Secondary user: Parent or guarantor

A family member helping evaluate a student's lease.

### Secondary user: Owner or property manager

An owner or manager who wants to:

- Claim a property or company profile
- Correct inaccurate information
- Respond to a verified review
- Show that a violation has been resolved

### Internal user: Moderator or administrator

A trusted administrator who:

- Reviews submissions
- Verifies tenancy evidence
- Handles corrections
- Links ownership entities
- Updates official records
- Responds to abuse reports

---

## 5. Initial Geographic Scope

### MVP neighborhoods

Start with student-heavy areas:

- Southside
- Telegraph corridor
- Downtown Berkeley
- Northside
- Areas immediately west of campus

### MVP property scope

Begin with approximately 100 to 300 frequently rented properties.

### Expansion

1. All of Berkeley
2. Albany and Emeryville
3. Oakland neighborhoods near BART
4. The broader East Bay
5. Bay Area university markets

Do not begin with the entire Bay Area.

---

## 6. Core User Journey

### Main address-search flow

1. User lands on the homepage.
2. User enters a Berkeley address.
3. Address autocomplete suggests normalized addresses.
4. User selects a building.
5. The site opens the building report.
6. The report displays:
   - Basic property information
   - Rent regulation status
   - Official records
   - Owner and management information
   - Verified tenant experiences
   - A transparent rental-check summary
   - Questions to ask before signing
   - Relevant tenant resources
7. User can:
   - Save the property
   - Compare it with another property
   - Submit a tenant experience
   - Report inaccurate information
   - Share the report

### No-result flow

1. User searches for an address that is not in the database.
2. The site creates or queues a preliminary property record.
3. The site displays available parcel or address information.
4. The user can request that the property be researched.
5. The site shows a limited "data not yet available" report.

---

## 7. MVP Feature Set

## 7.1 Address Search

### Requirements

- Search by street address
- Normalize variants such as:
  - `2437 Piedmont Ave`
  - `2437 Piedmont Avenue`
  - Apartment or unit numbers
- Suggest matching Berkeley addresses
- Handle misspellings
- Redirect all units in the same building to a building-level profile when appropriate
- Preserve unit-level data where available

### Later additions

- Search by landlord name
- Search by management company
- Search by neighborhood
- Search by parcel number
- Search on a map

---

## 7.2 Building Report

Each property should have a public report page.

### Header

- Normalized address
- Property image, if legally sourced
- Neighborhood
- Distance to UC Berkeley campus
- Property type
- Number of known units
- Last updated date
- Data-completeness indicator

### Rental-check summary

Possible states:

- No major issues found in available records
- Review carefully
- Proceed with caution
- Insufficient data

The wording must avoid asserting that a property is safe, unsafe, legal, or illegal.

### Summary cards

- Rent regulation
- Official violations
- Permit activity
- Verified reviews
- Owner or manager
- Data recency

### Important distinction labels

Every fact should be labeled as one of:

- Official public record
- Verified tenant report
- Owner or manager response
- Platform calculation
- Unverified or incomplete information

Unverified tenant accusations should not be public in the MVP.

---

## 7.3 Rent Regulation Information

Display available information such as:

- Whether the unit appears subject to Berkeley rent regulation
- Whether it appears exempt, partially covered, or unknown
- Reported tenancy start date
- Reported initial rent
- Reported current rent
- Apparent lawful rent ceiling, when available
- Source and source date
- Warning when records may be outdated or incomplete

### Required disclaimer

> Rent records may be incomplete or based on landlord-reported information. Confirm important details directly with the Berkeley Rent Stabilization Board before making a legal or financial decision.

---

## 7.4 Official Building and Housing Records

Possible record types:

- Housing-code inspections
- Notices of violation
- Open violations
- Corrected violations
- Reinspection history
- Building permits
- Permit status
- Major construction permits
- Seismic work
- Balcony, deck, or exterior-stair inspection records
- Fire-related records, if lawfully available
- Public nuisance records, if relevant and lawfully available

### Each record should display

- Record type
- Record identifier
- Date opened
- Date resolved
- Current status
- Plain-language summary
- Original source
- Link to the official record
- Last synchronization date

### Important rule

Do not infer that a historical violation is still active if the official record says it was resolved.

---

## 7.5 Owner and Management Profiles

A building may have:

- Legal owner
- Mailing owner
- LLC
- Parent company
- Property manager
- Leasing agent

### Profile contents

- Name
- Entity type
- Known aliases
- Associated properties
- Number of Berkeley properties identified
- Official records across associated properties
- Verified tenant-review summary
- Management-rating breakdown
- Number of verified ratings
- Rating recency and date range
- Entity-matching confidence
- Last reviewed date
- Correction-request link

### Public rating summary

Every owner or management profile may display an aggregate of verified tenant
experiences connected to properties that the entity owned or managed during the
reviewer's tenancy.

Display separate dimensions rather than only one overall star rating:

- Maintenance responsiveness
- Communication
- Professionalism
- Privacy and notice before entry
- Lease clarity
- Deposit handling
- Rent and fee practices
- Overall management experience

The summary must also display:

- Number of verified tenant ratings
- Number of represented properties
- Date range covered
- Most recent verified rating
- Distribution of ratings, not only the average
- A "limited data" label when the sample is small
- The relationship confidence between the entity, property, and tenancy period

Do not publish an aggregate rating until a defined minimum number of verified
experiences has been reached. Individual approved experiences may still appear
with appropriate privacy protection and limited-data context.

### Rating input

A user may start from an owner or management profile and select **Rate your
experience**, but the submission must be attached to:

- A specific property
- An approximate tenancy period
- The entity's role during that period
- A verified tenancy

The user should be able to select the relevant owner, property manager, or
leasing agent when more than one entity was involved.

Do not accept a context-free rating of a person or company. A `.berkeley.edu`
email proves student affiliation, not tenancy. All public ratings must pass the
same verification, privacy, and moderation workflow as other tenant
experiences.

If the selected entity cannot be confidently connected to the property during
the tenancy period, hold the rating for manual relationship review rather than
including it in the public aggregate.

### Entity relationship example

```text
Person
  -> owns LLC A
  -> owns LLC B
  -> LLC A owns Property 1
  -> LLC B owns Property 2
  -> Management Company C manages both properties
```

### Entity resolution signals

- Exact legal name
- Mailing address
- Business address
- Registered agent
- Corporate officer
- Phone number
- Email domain
- Parcel ownership
- Management-company website
- Manual research

All automated entity links should have a confidence score and be reviewable by an administrator.

---

## 7.6 Verified Tenant Experiences

### Verification options

A reviewer may verify tenancy using one of:

- Berkeley email plus redacted lease
- Redacted utility bill
- Redacted rent receipt
- Official mail showing the address
- Other moderator-approved proof

A `.berkeley.edu` email alone proves student affiliation, not tenancy.

### Privacy rules

- Verification documents are private.
- Public reviews do not show the tenant's legal name.
- Documents should be deleted after verification when possible.
- Sensitive fields must be redacted before storage.
- Reviewers choose an anonymous public display name.
- Exact unit number may be hidden publicly.

### Structured review categories

Use structured fields before free text.

#### Maintenance

- Response speed
- Quality of repairs
- Emergency responsiveness
- Communication

#### Unit condition

- Pests
- Mold or moisture
- Plumbing
- Heating
- Electrical problems
- Appliances
- Windows and insulation

#### Financial experience

- Security-deposit return
- Surprise charges
- Utility accuracy
- Application fees
- Late fees
- Move-out charges

#### Lease and management

- Listing accuracy
- Entry notice
- Subletting policy
- Roommate replacement
- Lease clarity
- Renewal process

#### Student living experience

- Noise
- Laundry reliability
- Internet reliability
- Cellular reception
- Summer subletting
- Walkability
- Public-transit access
- Heat during warm weather
- Cold during winter
- Package security
- Bicycle storage

### Review metadata

- Approximate tenancy period
- Review verification status
- Whether the reviewer still lives there
- Unit type
- Monthly rent range
- Number of roommates
- Date submitted
- Date last edited

### Free-text review moderation

Reject or redact:

- Personal phone numbers
- Personal addresses unrelated to the rental
- Student names
- Threats
- Hate speech
- Unsupported criminal accusations
- Medical information
- Irrelevant personal attacks
- Doxxing
- Claims that cannot be safely published

---

## 7.7 Before-You-Sign Questions

The site should generate questions based on available data.

### Examples

- Ask for documentation that the plumbing violation was corrected.
- Confirm whether the advertised amount is for one bedroom or the entire unit.
- Ask whether utilities are separately metered.
- Request the property's utility-cost history.
- Confirm the process for replacing a roommate.
- Ask whether summer subletting requires written approval.
- Confirm who is responsible for pest treatment.
- Ask for the security-deposit deductions policy in writing.
- Confirm whether construction is scheduled during the lease term.
- Ask which company will actually handle maintenance requests.
- Confirm whether all bedrooms shown in the listing are legally recognized sleeping rooms.
- Ask whether the quoted rent is consistent with current Rent Board records.

These should be framed as questions, not legal conclusions.

---

## 7.8 Tenant Resources

Display links and contact information for:

- Berkeley Rent Stabilization Board
- City housing-code inspection services
- UC Berkeley Student Legal Services
- Emergency services
- Fair-housing resources
- Tenant organizations
- Mediation services
- Utility-support resources

Resource links should be centrally managed so administrators can update them.

---

## 7.9 Save, Compare, and Share

### Save

Authenticated users can save properties to a shortlist.

### Compare

Compare two or three properties on:

- Monthly rent
- Rent-control status
- Official record count
- Open violation count
- Verified-review count
- Maintenance rating
- Deposit-handling rating
- Noise rating
- Distance to campus
- Data completeness

### Share

Generate a public share link for a building report.

Do not expose private notes in shared links.

---

## 7.10 Correction and Appeal Process

Every profile must include:

- Report incorrect information
- Submit proof that an issue was resolved
- Request an entity-link correction
- Respond to a tenant review
- Claim this owner or manager profile

### Correction workflow

1. User submits a correction.
2. User selects the disputed field.
3. User explains the issue.
4. User uploads supporting evidence.
5. Administrator reviews the request.
6. The disputed field may receive a visible "under review" label.
7. Administrator accepts, partially accepts, or rejects the correction.
8. The decision and change history are recorded.

Never silently alter high-impact information without maintaining an audit trail.

---

## 8. Features After the MVP

## 8.1 Lease Checker

A student uploads a lease and receives a plain-language summary.

### Extracted fields

- Monthly rent
- Security deposit
- Lease start and end dates
- Joint and several liability
- Utilities
- Late fees
- Subletting
- Roommate replacement
- Entry provisions
- Move-out requirements
- Cleaning charges
- Renewal language
- Guarantor requirements
- Arbitration language
- Attorney-fee clauses
- Required insurance

### Output

- Plain-language clause summary
- Questions to ask
- Clauses worth discussing with Student Legal Services
- Missing or ambiguous information
- Important dates

### Safety rule

The tool must not declare a lease legal or illegal unless a qualified professional has reviewed it.

Use wording such as:

> This provision may have important consequences. Consider asking Student Legal Services or the Berkeley Rent Board how it applies to your situation.

---

## 8.2 Listing Checker

A user pastes a rental-listing URL or uploads screenshots.

The site extracts:

- Address
- Rent
- Deposit
- Bedrooms
- Bathrooms
- Utilities
- Lease length
- Furnishing
- Availability date
- Contact information
- Claimed amenities

It compares the listing with known property information and highlights inconsistencies.

Possible flags:

- Listing rent differs substantially from available records
- Unit count appears inconsistent
- Property manager differs from known manager
- Photos may be reused
- Required information is missing
- Deposit language is unclear

Do not scrape sites in violation of their terms. Prefer user-submitted screenshots or links with permitted metadata access.

---

## 8.3 Student Housing Alerts

Users could subscribe to:

- New official records for a saved property
- New verified reviews
- A correction to a report
- A change in management
- A new permit
- A newly reported resolved violation

---

## 8.4 Campus-Oriented Map

Map filters:

- Distance to campus
- Rent range
- Rent-controlled units
- Verified-review count
- Maintenance rating
- Open official records
- Noise rating
- Management company

Use map clustering for dense areas.

---

## 8.5 Property Watchlist

Students can create a personal watchlist during apartment hunting.

Fields:

- Property
- Listing URL
- Asking rent
- Tour date
- Application deadline
- Deposit deadline
- Roommates
- Personal notes
- Status

Statuses:

- Considering
- Tour scheduled
- Applied
- Offered
- Rejected
- Lease received
- Signed
- Passed

---

## 9. Scoring System

Do not call the initial number a "safety score."

Suggested name:

- Rental Check
- Building History Indicator
- Review Level
- Due-Diligence Summary

### Possible components

- Active official violations
- Severity of official violations
- Age of unresolved records
- Repeat violations
- Number of reinspections
- Permit issues
- Verified maintenance reports
- Verified deposit reports
- Review recency
- Review sample size
- Data completeness

### Example internal model

```text
official_record_score
tenant_experience_score
management_history_score
data_confidence_score
```

### Score output rules

- Show component values.
- Show the formula.
- Show the date range.
- Show the number of reviews.
- Weight recent information more heavily.
- Never treat missing data as proof that no problem exists.
- Never allow one unverified review to create a severe warning.
- Official records and tenant reports must remain separate.

### Suggested public display

```text
Rental Check: Review Carefully

Official records:
- 2 active records
- 1 resolved record
- Last record update: YYYY-MM-DD

Verified tenant reports:
- 8 verified experiences
- Maintenance: 2.8 / 5
- Deposit handling: 3.6 / 5

Data confidence:
- Moderate
```

---

## 10. Data Sources

This section should be updated as specific data access is confirmed.

### Potential public sources

- Berkeley Rent Stabilization Board unit lookup
- Berkeley Rent Board reports
- Berkeley Open Data
- Berkeley building-permit records
- Berkeley housing-code inspection records
- Alameda County parcel records
- California Secretary of State business records
- Public corporate websites
- Public management-company websites
- Lawfully accessible court or administrative records
- User-submitted documents
- Verified tenant reviews

### Data-source record fields

Every imported source should have:

```text
source_id
source_name
source_url
source_type
retrieved_at
published_at
record_identifier
raw_payload_location
license_or_terms
parser_version
```

### Data ingestion rule

Store the raw source response or a reproducible snapshot when legally permitted.

This allows:

- Reprocessing
- Auditing
- Fixing parser bugs
- Showing how a field was derived
- Comparing historical changes

---

## 11. Proposed Technical Stack

### Frontend

- Next.js
- TypeScript
- React
- Tailwind CSS
- shadcn/ui
- MapLibre GL JS
- React Hook Form
- Zod

### Backend

Choose one:

#### Option A: Next.js full-stack

- Next.js route handlers
- Server actions
- PostgreSQL
- Prisma or Drizzle

Best for the fastest MVP.

#### Option B: Monorepo

- Next.js web application
- NestJS API
- PostgreSQL
- Shared TypeScript package
- Python ingestion service

Best if the platform is expected to become data-heavy.

### Recommended choice

Use a monorepo because the ingestion and moderation systems will likely grow.

```text
apps/
  web/
  api/
  worker/
packages/
  db/
  types/
  ui/
  config/
scripts/
  ingestion/
  entity-resolution/
  seed/
docs/
```

### Database

- PostgreSQL
- PostGIS
- Prisma or Drizzle ORM

### Authentication

- Clerk, Auth.js, or Supabase Auth
- Berkeley email verification
- Role-based authorization

### Storage

- Private object storage for verification documents
- Signed URLs
- Automatic deletion policy

### Jobs

- Cron or queue-based ingestion
- BullMQ, Trigger.dev, Inngest, or a managed scheduler

### Search

Start with PostgreSQL:

- Trigram search
- Full-text search
- Address aliases

Add Elasticsearch or Typesense only if needed later.

### Deployment

- Vercel for web
- Railway, Render, Fly.io, or AWS for API and workers
- Managed PostgreSQL
- Sentry for error monitoring
- PostHog for analytics

---

## 12. Proposed Data Model

## 12.1 Core entities

### User

```text
id
email
email_verified_at
role
created_at
updated_at
```

Roles:

```text
student
tenant
owner_manager
moderator
admin
```

### UserProfile

```text
id
user_id
display_name
school_affiliation
graduation_year
public_username
created_at
updated_at
```

### Property

```text
id
normalized_address
street_number
street_name
unit
city
state
postal_code
latitude
longitude
parcel_number
property_type
unit_count
year_built
neighborhood
distance_to_campus_meters
created_at
updated_at
```

### AddressAlias

```text
id
property_id
alias
source
created_at
```

### Unit

```text
id
property_id
unit_label
bedroom_count
bathroom_count
rent_regulation_status
created_at
updated_at
```

### Organization

Represents an LLC, owner organization, or management company.

```text
id
name
normalized_name
organization_type
website
phone
email
mailing_address
created_at
updated_at
```

### Person

```text
id
name
normalized_name
created_at
updated_at
```

### PropertyRelationship

```text
id
property_id
organization_id
person_id
relationship_type
start_date
end_date
source_id
confidence
verified_by_admin
created_at
updated_at
```

Relationship types:

```text
legal_owner
beneficial_owner
property_manager
leasing_agent
registered_agent
other
```

### OrganizationRelationship

```text
id
parent_organization_id
child_organization_id
relationship_type
confidence
source_id
created_at
updated_at
```

### OfficialRecord

```text
id
property_id
record_type
external_record_id
title
summary
status
severity
opened_at
resolved_at
source_id
source_url
raw_payload
created_at
updated_at
```

### RentRecord

```text
id
property_id
unit_id
regulation_status
tenancy_start_date
reported_initial_rent
reported_current_rent
apparent_lawful_rent_ceiling
effective_date
source_id
confidence
created_at
updated_at
```

### Review

```text
id
property_id
unit_id
user_id
status
anonymous_display_name
tenancy_start_month
tenancy_end_month
still_resides_there
unit_type
monthly_rent_range
roommate_count
overall_rating
maintenance_rating
deposit_rating
noise_rating
listing_accuracy_rating
management_rating
review_text
created_at
updated_at
published_at
```

Review statuses:

```text
draft
pending_verification
pending_moderation
published
rejected
removed
under_appeal
```

### ReviewDetail

```text
id
review_id
category
value
comment
created_at
```

### TenancyVerification

```text
id
review_id
verification_type
storage_key
verification_status
reviewed_by_user_id
reviewed_at
delete_after
created_at
```

### OwnerResponse

```text
id
review_id
organization_id
user_id
body
status
created_at
updated_at
published_at
```

### CorrectionRequest

```text
id
submitted_by_user_id
property_id
organization_id
official_record_id
review_id
field_name
current_value
proposed_value
explanation
status
assigned_to_user_id
created_at
resolved_at
```

### SavedProperty

```text
id
user_id
property_id
personal_status
notes
listing_url
asking_rent
tour_date
application_deadline
created_at
updated_at
```

### ScoreSnapshot

```text
id
property_id
score_version
official_record_score
tenant_experience_score
management_history_score
data_confidence_score
public_label
explanation
calculated_at
```

### DataSource

```text
id
name
base_url
source_type
terms_notes
last_synced_at
created_at
updated_at
```

### IngestionRun

```text
id
source_id
status
started_at
finished_at
records_read
records_created
records_updated
records_failed
parser_version
error_summary
```

### AuditLog

```text
id
actor_user_id
action
entity_type
entity_id
before
after
created_at
```

---

## 13. API Design

### Public property endpoints

```http
GET /api/properties/search?q=
GET /api/properties/:propertyId
GET /api/properties/:propertyId/official-records
GET /api/properties/:propertyId/reviews
GET /api/properties/:propertyId/relationships
GET /api/properties/:propertyId/score
GET /api/organizations/search?q=
GET /api/organizations/:organizationId
GET /api/organizations/:organizationId/properties
GET /api/organizations/:organizationId/reviews
GET /api/organizations/:organizationId/ratings
```

### Authenticated user endpoints

```http
POST /api/reviews
PATCH /api/reviews/:reviewId
POST /api/reviews/:reviewId/verification
POST /api/organizations/:organizationId/reviews
POST /api/properties/:propertyId/save
DELETE /api/properties/:propertyId/save
POST /api/corrections
GET /api/me/saved-properties
GET /api/me/reviews
```

### Moderation endpoints

```http
GET /api/admin/reviews/pending
POST /api/admin/reviews/:reviewId/approve
POST /api/admin/reviews/:reviewId/reject
GET /api/admin/corrections
POST /api/admin/corrections/:correctionId/resolve
POST /api/admin/entity-links
PATCH /api/admin/entity-links/:linkId
GET /api/admin/ingestion-runs
```

### Internal ingestion endpoints or jobs

```http
POST /internal/ingestion/:sourceId/run
POST /internal/entity-resolution/run
POST /internal/scores/recalculate
```

Protect internal routes with service authentication.

---

## 14. Page Map

### Public pages

```text
/
  Homepage and address search

/search
  Search results

/organizations
  Owner and management search

/property/[propertyId]
  Building report

/organization/[organizationId]
  Owner or management profile

/compare
  Property comparison

/methodology
  Scoring and data methodology

/data-sources
  Source list and update schedule

/resources
  Tenant resources

/about
  Mission and team

/corrections
  Correction policy

/terms
/privacy
/disclaimer
```

### Authenticated pages

```text
/dashboard
/saved
/reviews/new
/reviews/[reviewId]/edit
/corrections/new
/settings
```

### Admin pages

```text
/admin
/admin/reviews
/admin/verifications
/admin/corrections
/admin/properties
/admin/organizations
/admin/entity-resolution
/admin/ingestion
/admin/audit-log
```

---

## 15. Homepage Outline

### Hero

**Headline:**

> Check a Berkeley rental before you sign.

**Subheadline:**

> Search an address to review available public records, verified tenant experiences, management history, and questions worth asking.

**Primary input:**

```text
Enter a Berkeley address
```

**Primary button:**

```text
Check rental
```

### Supporting sections

1. How it works
2. What the report includes
3. Why verification matters
4. Official-data disclaimer
5. Tenant resources
6. Submit your building experience

---

## 16. Building Report Layout

### Section 1: Summary

- Address
- Neighborhood
- Distance to campus
- Property facts
- Rental Check label
- Data confidence
- Last updated

### Section 2: Before-you-sign questions

Display the most actionable questions near the top.

### Section 3: Rent regulation

- Coverage status
- Reported rent information
- Source date
- Official lookup link

### Section 4: Official records

- Active
- Resolved
- Timeline
- Source links

### Section 5: Verified tenant experience

- Category averages
- Review count
- Review recency
- Individual reviews

### Section 6: Owner and management

- Current owner
- Current manager
- Related organizations
- Associated properties

### Section 7: Property timeline

Combine:

- Ownership changes
- Permits
- Violations
- Reviews
- Corrections

### Section 8: Resources and disclaimers

---

## 17. Moderation System

### Review moderation checklist

- Tenancy verified
- No personal identifying information
- No threats
- No unsupported criminal accusation
- Claims are framed as the reviewer's experience
- Review relates to the property or management
- Dates are plausible
- Free text matches structured answers
- Serious claims are escalated for additional review

### Possible moderator actions

- Approve
- Approve with redactions
- Request clarification
- Reject
- Temporarily hide
- Remove
- Mark under appeal

### Owner responses

- One public response per review
- Must follow the same content rules
- Cannot reveal reviewer identity
- Can provide evidence of repairs or resolution
- Responses are moderator-reviewed

---

## 18. Legal and Trust Requirements

Before public launch, obtain review from a California attorney familiar with:

- Defamation
- Media law
- Platform liability
- Privacy
- Public records
- Consumer-review platforms
- Terms of service
- Document retention

### Product safeguards

- Link statements to original records
- Clearly label source type
- Preserve retrieval dates
- Publish methodology
- Provide corrections
- Provide appeals
- Maintain audit logs
- Do not publish private student information
- Do not imply UC Berkeley endorsement
- Do not use protected UC marks without permission
- Avoid scraping sources in violation of terms
- Do not sell verification documents
- Do not publish raw leases or utility bills
- Use careful language around incomplete data

### Suggested disclaimer

> Berkeley Rental Check provides educational information compiled from public records and user-submitted experiences. Information may be incomplete, outdated, or incorrect. The platform does not provide legal advice, guarantee housing conditions, or endorse any property, owner, or manager. Verify important information with the relevant government agency or a qualified professional.

---

## 19. Privacy and Security

### Sensitive data

Verification documents may contain:

- Legal names
- Signatures
- Unit numbers
- Account numbers
- Rental amounts
- Contact information

### Requirements

- Private storage
- Encryption in transit and at rest
- Strict access control
- Signed URLs
- Audit access
- Automatic deletion
- Redaction instructions
- No sensitive document data in logs
- Malware scanning
- File-type restrictions
- File-size restrictions
- Rate limiting

### Suggested retention policy

- Store verification documents only while needed.
- Delete accepted verification documents after a short retention period.
- Retain only:
  - Verification type
  - Verification date
  - Moderator
  - Verification outcome
  - Non-sensitive metadata

---

## 20. Analytics

Track:

- Address searches
- Successful property matches
- No-result searches
- Reports viewed
- Properties saved
- Comparison use
- Review starts
- Review completions
- Verification completions
- Correction requests
- Tenant-resource clicks
- Shared reports
- Returning users

Do not send sensitive lease or verification data to analytics providers.

### Primary product metrics

- Weekly unique address searches
- Percentage of searches with a report
- Percentage of reports with at least one actionable question
- Percentage of reports with official records
- Number of verified reviews
- Review approval time
- Correction resolution time
- Saved-property conversion
- Repeat usage during housing-search season

---

## 21. MVP Definition

The MVP is complete when a student can:

1. Search at least 100 Berkeley properties.
2. Open a building report.
3. See basic property information.
4. See available rent-regulation information.
5. See available official records with source links.
6. See known owner or management information.
7. Open a public owner or management profile.
8. See its associated properties and verified management-rating summary.
9. Search for an owner or management company by name.
10. Submit a property-linked management rating as part of a verified tenant experience.
11. See a transparent report summary.
12. Submit a tenant experience.
13. Upload tenancy-verification evidence privately.
14. Have the submission moderated.
15. View published verified reviews.
16. Report inaccurate information.
17. Save a property.
18. Compare two properties.
19. View tenant resources.

### Explicitly out of MVP

- Entire Bay Area coverage
- Automated legal conclusions
- Public unverified reviews
- Native mobile application
- Full lease AI
- Real-time listing scraping
- Paid landlord placement
- Student-to-student messaging
- Public reviewer identities
- Guaranteed risk or safety scores

---

## 22. Development Phases

## Phase 0: Research and validation

- Interview 10 to 20 Berkeley students.
- Ask how they currently evaluate rentals.
- Collect sample addresses.
- Identify common management companies.
- Confirm accessible public data.
- Consult tenant organizations.
- Validate review-verification methods.
- Get initial legal feedback.

## Phase 1: Static prototype

- Create homepage.
- Create address-search UI.
- Create one mocked building report.
- Create one mocked management profile.
- Test with students.
- Refine terminology.

## Phase 2: Core database and property search

- Set up monorepo.
- Set up PostgreSQL and PostGIS.
- Add Property and AddressAlias models.
- Seed 100 properties.
- Build address search.
- Build property report shell.

## Phase 3: Official data

- Add DataSource and OfficialRecord models.
- Build first importer.
- Store raw source metadata.
- Build official-record timeline.
- Add source links and timestamps.
- Add rent-regulation section.

## Phase 4: Ownership and management

- Add Organization and relationship models.
- Create admin entity-linking tools.
- Seed major management companies.
- Add organization profiles.
- Add associated-property views.

## Phase 5: Reviews and verification

- Add authentication.
- Build structured review form.
- Add private document uploads.
- Build moderator queue.
- Add review publication.
- Add owner responses later.

## Phase 6: Scoring and questions

- Define scoring methodology.
- Create ScoreSnapshot.
- Add data-confidence score.
- Generate before-you-sign questions.
- Publish methodology.

## Phase 7: Corrections and trust

- Build correction form.
- Add "under review" labels.
- Add audit logs.
- Add correction history.
- Create terms, privacy, and disclaimer pages.

## Phase 8: Pilot launch

- Invite a small Berkeley student group.
- Monitor search failures.
- Fix data errors.
- Collect reviews.
- Review moderation burden.
- Measure useful searches.
- Expand property coverage.

---

## 23. Initial Coding Backlog

### Repository setup

- [ ] Create pnpm monorepo
- [ ] Add Next.js web app
- [ ] Add NestJS API
- [ ] Add shared types package
- [ ] Add database package
- [ ] Add Python ingestion directory
- [ ] Configure linting
- [ ] Configure formatting
- [ ] Configure TypeScript
- [ ] Add environment validation
- [ ] Add GitHub Actions

### Database

- [ ] Add PostgreSQL
- [ ] Enable PostGIS
- [ ] Choose Prisma or Drizzle
- [ ] Implement Property
- [ ] Implement AddressAlias
- [ ] Implement Unit
- [ ] Implement Organization
- [ ] Implement PropertyRelationship
- [ ] Implement OfficialRecord
- [ ] Implement DataSource
- [ ] Implement Review
- [ ] Implement TenancyVerification
- [ ] Implement CorrectionRequest
- [ ] Implement AuditLog

### Search

- [ ] Normalize addresses
- [ ] Add trigram extension
- [ ] Add fuzzy address search
- [ ] Add autocomplete
- [ ] Add no-result flow
- [ ] Log unmatched searches

### Property report

- [ ] Build report route
- [ ] Add summary header
- [ ] Add data-confidence label
- [ ] Add rent-regulation card
- [ ] Add official-record timeline
- [ ] Add management section
- [ ] Add review summary
- [ ] Add questions section
- [ ] Add resources section
- [ ] Add correction button

### Reviews

- [ ] Add authentication
- [ ] Add student-affiliation verification
- [ ] Add structured review form
- [ ] Add tenancy-period fields
- [ ] Add verification upload
- [ ] Add moderation queue
- [ ] Add redaction workflow
- [ ] Publish approved reviews
- [ ] Add review reporting

### Admin

- [ ] Admin dashboard
- [ ] Property editor
- [ ] Organization editor
- [ ] Relationship editor
- [ ] Review queue
- [ ] Correction queue
- [ ] Ingestion monitor
- [ ] Audit-log viewer

### Trust and safety

- [ ] Terms of service
- [ ] Privacy policy
- [ ] Disclaimer
- [ ] Review policy
- [ ] Correction policy
- [ ] Data-source page
- [ ] Methodology page
- [ ] Rate limiting
- [ ] File scanning
- [ ] Document deletion jobs

---

## 24. Suggested Repository Structure

```text
berkeley-rental-check/
├── apps/
│   ├── web/
│   │   ├── app/
│   │   ├── components/
│   │   ├── lib/
│   │   └── public/
│   ├── api/
│   │   └── src/
│   └── worker/
│       └── src/
├── packages/
│   ├── db/
│   ├── types/
│   ├── ui/
│   ├── config/
│   └── scoring/
├── scripts/
│   ├── ingestion/
│   ├── entity-resolution/
│   ├── geocoding/
│   └── seed/
├── docs/
│   ├── product-spec.md
│   ├── methodology.md
│   ├── data-sources.md
│   ├── moderation-policy.md
│   └── architecture.md
├── .github/
│   └── workflows/
├── package.json
├── pnpm-workspace.yaml
├── turbo.json
└── README.md
```

---

## 25. Environment Variables

```bash
DATABASE_URL=
DIRECT_URL=

NEXT_PUBLIC_APP_URL=
NEXT_PUBLIC_MAP_STYLE_URL=

AUTH_SECRET=
AUTH_PROVIDER_KEY=

OBJECT_STORAGE_BUCKET=
OBJECT_STORAGE_REGION=
OBJECT_STORAGE_ACCESS_KEY=
OBJECT_STORAGE_SECRET_KEY=

GEOCODING_API_KEY=

SENTRY_DSN=
NEXT_PUBLIC_POSTHOG_KEY=

INTERNAL_API_SECRET=

EMAIL_PROVIDER_API_KEY=
EMAIL_FROM_ADDRESS=
```

Do not expose private storage credentials to the browser.

---

## 26. Seed Data Plan

For the first 100 to 300 properties, manually create a research spreadsheet with:

```text
normalized_address
parcel_number
neighborhood
latitude
longitude
property_type
unit_count
rent_regulation_status
owner_name
owner_entity
management_company
source_urls
official_record_count
notes
last_verified_at
```

Prioritize:

- Large apartment buildings
- Properties frequently advertised to students
- Major management-company portfolios
- Addresses repeatedly discussed in student housing communities
- Buildings close to campus
- Buildings with accessible public records

Do not publish claims copied from Reddit or social media as facts.

Social discussions may be used only to identify which properties deserve research.

---

## 27. Design Direction

### Tone

- Neutral
- Student friendly
- Calm
- Trustworthy
- Transparent
- Evidence based

### Avoid

- Aggressive blacklist aesthetics
- Red warning screens for minor issues
- Sensational labels
- University-like branding
- Overly legal language
- Hidden methodology

### Visual ideas

- Clean card-based report
- Berkeley map
- Timeline for records
- Source badges
- Confidence indicators
- Side-by-side comparison
- Mobile-first address search

### Suggested labels

```text
Official record
Verified tenant report
Owner response
Platform calculation
Data incomplete
Under review
Resolved
Active
```

---

## 28. Business Model Ideas

### Recommended model: free evidence, paid decision reports

The public trust layer should remain free:

- Address search
- Basic property and unit facts
- All available official-record summaries and source links
- Rent-regulation information and official verification links
- Published verified tenant experiences
- Owner and management profiles
- Management-rating context
- Data-source coverage, freshness, and confidence
- Basic before-you-sign questions
- Tenant resources
- Corrections, disputes, and owner responses

Do not charge users to discover a serious record, verify a source, report an
error, or access tenant-help information. The product should earn revenue by
organizing the free evidence into a more useful decision workflow.

### Paid product: Rental Decision Report

A user purchases a decision report for a specific property and, when
applicable, a selected unit.

Suggested launch price to validate:

```text
Single Rental Decision Report: $9 one time
```

Treat `$9` as a pricing hypothesis, not a permanent price. Current
consumer-facing rental and lease reports commonly use one-time prices rather
than requiring an annual commitment. Test willingness to pay with students
before finalizing the amount.

The paid report may include:

- A stable, downloadable PDF or web snapshot with an `as of` date
- A one-page decision brief:
  - What is known
  - What is unclear
  - What to ask before signing
  - Where to verify each important fact
- Unit-specific rent-regulation explanation
- Organized official-record timeline
- Management and associated-property context
- Structured tenant-experience summary
- Personalized tour and landlord-question checklist
- Listing-cost worksheet for rent, utilities, deposits, and recurring fees
- Private notes for the renter and roommates
- Share link for roommates, parents, or guarantors
- Thirty days of change monitoring for the purchased property
- A clearly displayed data-coverage and confidence section

The paid report must not contain hidden negative records that were withheld
from the free report. Payment buys convenience, personalization, stable
snapshots, monitoring, and decision tools—not privileged access to public
safety or rights information.

### Data-sufficiency guarantee

Only offer a paid decision report when the property meets a documented minimum
coverage threshold.

If the system cannot produce materially more decision value than the free
report:

- Do not show the purchase call to action, or
- Offer a no-charge preview and explain which data is missing, or
- Automatically refund or restore the report credit

Never charge for a mostly empty report. Define eligibility using source
coverage and report components, not whether the available information is
positive or negative.

### Housing Hunt Pass

Students usually compare several apartments during a short leasing window. A
short-term pass fits that behavior better than a recurring annual subscription.

Suggested pricing hypothesis:

```text
Housing Hunt Pass: $24 one time for 30 days
Includes up to 5 Rental Decision Reports
```

Possible pass features:

- Up to five eligible decision reports
- Side-by-side comparison for two or three properties
- Private tour notes and deadlines
- Shareable snapshots
- Change monitoring during the pass
- One consolidated roommate or parent decision packet

Do not automatically convert the pass into a recurring subscription.

### Later paid extensions

These should be separately validated and must not be bundled into the MVP
without a task and product decision:

- Plain-language lease review: approximately `$9–$15` one time
- Listing-versus-record consistency report
- Human-assisted research report for difficult properties
- Longer property monitoring
- Research or nonprofit API access
- White-label versions for other university towns

Human-assisted reports should have a higher price based on actual labor and
should state turnaround time, research scope, and limitations before payment.
They must not promise a legal, safety, or habitability determination.

### Sponsored access and equity

Offer report credits through:

- Student organizations
- Tenant organizations
- University or nonprofit partnerships
- Grants and donations
- Emergency or hardship programs

Sponsored users should receive the same product and privacy protections as
paying users. A sponsor must not learn which addresses a student searches
without the student's explicit, specific consent.

### Conflicts of interest

The following must never affect property reports, ratings, rankings, search
order, corrections, or moderation:

- Landlord or property-manager payments
- Referral commissions from a particular rental
- Advertising purchases
- Requests to remove accurate negative information
- Requests to display a paid trust badge

If the platform later accepts general advertising or affiliate revenue, it
must be visually separate from report evidence and disclosed. The recommended
MVP has no landlord advertising, preferred placement, or rental referral
commissions.

### Payment and product rules

- Show the exact paid deliverables before checkout.
- Show report eligibility before accepting payment.
- Price must not vary based on how negative the report appears.
- A purchase must never influence the report's evidence or wording.
- Preserve the purchased `as of` snapshot.
- Clearly explain monitoring duration and expiration.
- Provide a straightforward refund and credit-restoration policy.
- Allow a purchaser to delete private notes without deleting the public report.
- Keep payment data out of the application where a payment provider can retain
  it securely.
- Do not include sensitive verification documents in paid reports.
- Do not describe the report as insurance, certification, legal advice, or a
  guarantee.

### Validation plan

Do not build payments before validating the offer.

1. Show students mock free and paid report versions.
2. Ask what decision they made differently because of the paid components.
3. Test price comprehension around `$7`, `$9`, and `$12` for one report and
   `$19`, `$24`, and `$29` for a five-report pass.
4. Use stated preference only as an early signal; validate with a real purchase
   or refundable reservation before committing to the model.
5. Launch payments only after reports have credible coverage and the data-
   sufficiency rule is implemented.

Do not personalize prices using sensitive attributes or search history.

### Pricing references

Pricing research checked July 23, 2026:

- [The Lease Review](https://www.theleasereview.com/) advertises a `$9.99`
  one-time plain-language lease review.
- [RentShield](https://rentshield.net/) advertises a `$7.99` one-time full
  lease review alongside a limited free result.
- [RentReview](https://rentreview.app/) advertises a `$15` one-time lease
  analysis and a separate `$20` dispute kit.
- [RentariIQ](https://rentariiq.com/) advertises pay-per-report and report-pack
  options, illustrating that one-time reports and short bundles can coexist.
- [Openigloo](https://www.openigloo.com/subscription) offers deeper building
  report access beyond its public renter research experience.

These products are pricing references, not direct substitutes. Berkeley Rental
Check should validate its own willingness to pay, coverage threshold, and
student affordability rather than copying a competitor's price.

### Monetization metrics

Track:

- Percentage of searched properties eligible for a paid report
- Free-report to paid-report conversion
- Single-report versus pass selection
- Paid report completion and sharing
- Percentage of reports refunded for insufficient data
- Use of comparison, questions, notes, and monitoring
- Post-purchase usefulness rating
- Support contacts and disputes per purchase
- Sponsored-credit use
- Repeat purchase during a housing-search season

Do not optimize conversion by exaggerating risk, hiding public evidence,
creating artificial urgency, or making the free report deliberately confusing.

### Other possible revenue

- University or nonprofit sponsorship
- Grants
- Donations
- Tenant-organization partnerships
- Research API access with privacy controls
- White-label versions for other university towns

### Prohibited revenue practices

- Charging landlords to remove or suppress accurate information
- Pay-to-rank listings or landlords
- Paid "verified landlord" or trust badges
- Selling reviewer data
- Selling or repurposing verification documents
- Selling identifiable address-search history
- Lead generation without explicit user consent
- Allowing paid placement to alter report results
- Charging for corrections, disputes, or access to tenant resources
- Showing undisclosed sponsored results

---

## 29. Launch Strategy

### Initial distribution

- r/berkeley
- Berkeley Discord communities
- Student housing Facebook groups
- Transfer-student groups
- International-student communities
- ASUC representatives
- Student legal and tenant organizations
- Cal Hacks
- QR-code flyers during housing-search season
- Word of mouth

### Pilot message

> Looking at a Berkeley apartment? Search the address before signing to review available public records, verified tenant experiences, and questions worth asking.

---

## 30. Risks

### Data incompleteness

Mitigation:

- Show source dates
- Show confidence
- Link official records
- Never equate missing data with a clean property

### Defamation claims

Mitigation:

- Publish sourced records
- Verify reviews
- Moderate free text
- Avoid legal conclusions
- Provide corrections and responses
- Obtain legal review

### Fake reviews

Mitigation:

- Verify tenancy
- Rate limit
- Detect duplicates
- Review documents privately
- Require structured responses

### Owner retaliation against reviewers

Mitigation:

- Anonymous publication
- Hide exact unit when needed
- Minimize retained documents
- Do not reveal verification details

### Scraping restrictions

Mitigation:

- Prefer APIs and downloadable public datasets
- Review terms
- Use public-records requests
- Store permitted snapshots
- Avoid prohibited automated access

### Moderation burden

Mitigation:

- Structured forms
- Limited free text
- Clear policies
- Small pilot
- Review templates
- Serious-claim escalation

### University trademark confusion

Mitigation:

- Do not use official UC Berkeley logos
- State that the product is independent
- Avoid naming that implies university ownership

---

## 31. Open Questions

Use this section as the product scratchpad.

### Product

- Should the initial product be building-level or unit-level?
- Should reviews display approximate rent?
- Should students be able to compare three properties?
- Should a no-result search automatically create a research request?
- How should resolved violations affect the summary?
- Should owner responses appear directly below reviews?
- Should the score be numeric or label-only?

### Data

- Which Berkeley datasets are downloadable?
- Which require public-records requests?
- Can unit-level Rent Board data be used at scale?
- How often should each source refresh?
- Which fields may not be republished?
- What is the best address-normalization source?
- How should LLCs be matched to beneficial owners?

### Verification

- Is a redacted lease the preferred proof?
- How quickly should documents be deleted?
- Can a current tenant safely review while still living there?
- Should reviewers be allowed to hide the tenancy year?
- How should roommate reviews of the same unit be handled?

### Legal

- What review wording creates unnecessary liability?
- What owner-response policy is fairest?
- How should removal requests be handled?
- What record-retention policy is appropriate?
- What insurance would be useful?

### Branding

- Berkeley Rental Check
- Bear Housing Report
- Before the Lease
- Cal Rental Check
- Berkeley Housing Report

---

## 32. Idea Scratchpad

Add new ideas below without worrying about organization. Move them into the proper section later.

```text
-
-
-
-
-
```

---

## 33. First Codex Task

Use this prompt to start the repository:

```text
Create the initial monorepo for a project called Berkeley Rental Check.

Product:
Berkeley Rental Check is a student-focused rental due-diligence platform. A user searches a Berkeley address and receives a building report containing property facts, available rent-regulation information, official record summaries, owner or management information, verified tenant-review summaries, and questions to ask before signing a lease.

Technical requirements:
- pnpm workspace
- Turborepo
- apps/web: Next.js with TypeScript, App Router, Tailwind CSS, and shadcn/ui
- apps/api: NestJS with TypeScript
- packages/db: PostgreSQL schema using Prisma
- packages/types: shared TypeScript types
- packages/ui: shared UI components
- scripts/ingestion: Python directory for future data-ingestion scripts
- ESLint and Prettier
- environment-variable validation
- GitHub Actions for lint, typecheck, test, and build
- Docker Compose for local PostgreSQL with PostGIS
- README with local setup instructions

Implement only the first vertical slice:
1. A homepage with an address-search input.
2. A seeded Property table.
3. A GET /properties/search endpoint.
4. A GET /properties/:id endpoint.
5. A property report page with mocked sections for:
   - Rental Check summary
   - Rent regulation
   - Official records
   - Owner and management
   - Verified tenant experiences
   - Before-you-sign questions
6. Seed five fictional Berkeley properties. Clearly label all seeded records as fictional demo data.
7. Add unit and integration tests for property search.
8. Do not implement review uploads, scoring, authentication, or real public-data ingestion yet.

Follow clean architecture, strict TypeScript, input validation, accessible UI, and clear separation between official records, tenant reports, and platform calculations.
```

---

## 34. Second Codex Task

After the repository is running:

```text
Implement the Berkeley Rental Check property-search vertical slice.

Requirements:
- Add normalized address fields to Property.
- Add AddressAlias.
- Enable PostgreSQL pg_trgm.
- Implement fuzzy address search.
- Return ranked matches.
- Build an accessible autocomplete component.
- Debounce client requests.
- Handle loading, empty, error, and no-result states.
- Log unmatched searches without storing user identity.
- Add tests for:
  - Exact address match
  - Avenue versus Ave alias
  - Case-insensitive match
  - Minor misspelling
  - Unit-number search
  - No result
- Selecting a result must navigate to /property/[id].
```

---

## 35. Third Codex Task

```text
Implement the official-record data model and UI for Berkeley Rental Check.

Requirements:
- Add DataSource.
- Add OfficialRecord.
- Add IngestionRun.
- Add record statuses: active, resolved, unknown.
- Add severities: informational, low, medium, high, unknown.
- Add source URL, external record ID, opened date, resolved date, retrieved date, and raw payload.
- Build the official-record section on the property report.
- Separate active and resolved records.
- Add a chronological timeline.
- Display a source badge and source link for every record.
- Display data freshness.
- Never infer that an unresolved record is active when the source status is unknown.
- Add fictional seed records and tests.
```

---

## 36. Definition of Success

The project succeeds if a Berkeley student can use it during an actual apartment search and say:

> I learned something important about this building, understood where the information came from, and knew what to ask before signing.

The project should prioritize trustworthy usefulness over having the largest number of features.
