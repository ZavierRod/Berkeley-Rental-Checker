import React from "react";

import { PolicyPage } from "../policy-page";

export default function ReviewPolicyPage() {
  return (
    <PolicyPage title="Tenant review and moderation policy">
      <section>
        <h2>Eligibility and scope</h2>
        <p>
          A public tenant experience requires an accepted private tenancy
          verification and moderator approval. Every statement remains scoped to
          a unit, building, or reviewed management relationship and an
          approximate period. Verification does not prove every allegation.
        </p>
      </section>
      <section>
        <h2>Publication rules</h2>
        <p>
          Reviews should describe first-hand events and responses without
          unnecessary identity, contact, account, medical, immigration, or
          precise-location details. Threats, harassment, discrimination,
          doxxing, impersonation, knowingly false claims, and private document
          content are not permitted.
        </p>
      </section>
      <section>
        <h2>Serious claims and moderation</h2>
        <p>
          Serious allegations require senior review and may be clarified,
          redacted, rejected, hidden, or referred for legal review. Moderators
          assess policy and publication safety, not whether a landlord is good
          or bad. Payment, sponsorship, advertising, or an owner request cannot
          change a moderation result.
        </p>
      </section>
      <section>
        <h2>Responses, reports, and appeals</h2>
        <p>
          A verified owner or manager may submit one moderated response without
          naming or speculating about a reviewer. Anyone can report a public
          review. A correction or dispute receives an under-review state,
          decision, and auditable history; disagreement alone does not remove a
          policy-compliant experience.
        </p>
      </section>
      <section>
        <h2>Reviewer privacy</h2>
        <p>
          Public output coarsens dates and omits account identity, exact
          verification method, document content, and private notes. Retaliation
          or attempts to identify a reviewer are prohibited.
        </p>
      </section>
    </PolicyPage>
  );
}
