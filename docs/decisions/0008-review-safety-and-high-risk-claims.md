# ADR 0008: Event-based reviews and escalation of high-risk claims

- **Status:** Provisional — requires California defamation, privacy, and
  platform-liability counsel plus pilot moderation testing.
- **Owner:** Trust Operations and Legal
- **Decision date:** 2026-07-23
- **Review trigger:** Before collecting public reviews, after a serious-claim
  incident, after the first 50 moderated reviews, or when law/policy changes.

## Context

Free text can contain retaliation-sensitive identity details, unsupported
criminal allegations, diagnoses, threats, or conclusions the platform cannot
safely verify. Structured, event-based accounts are more useful and easier to
moderate.

## Decision

Reviews collect structured facts first: what happened, frequency, approximate
period, scope, notice to management, response time, resolution, and recurrence.
Public wording is framed as the verified tenant's experience, not a platform
finding.

Reject or redact personal data, threats, hate speech, doxxing, irrelevant
attacks, medical information, and unsupported criminal accusations. Hold these
high-risk claims from publication for senior review:

- Criminal conduct, fraud, theft, or intentional illegality
- Discrimination, harassment, retaliation, violence, or threats
- Serious injury, illness, contamination, or medical causation
- Claims identifying a private individual
- Claims involving minors, immigration status, or other highly sensitive data
- Claims that conflict materially with submitted structured answers or known
  records

High-risk review may request clarification/evidence, redact, reject, or refer
the user to an appropriate official resource. Verification of tenancy alone
does not verify every allegation. Corrections and appeals leave audit history.

## Consequences

Reviews cannot auto-publish. Moderators need training, escalation templates,
least-privilege evidence access, and response-time targets. Some experiences
will remain unpublished even when the reviewer sincerely reports them.

## Required confirmation

Counsel must approve the public review, correction, removal, and escalation
policies. Trust Operations must validate staffing and escalation capacity.
This ADR is not a legal safe-harbor determination.
