import React from "react";

import { PolicyPage } from "../policy-page";

export default function PrivacyPage() {
  return (
    <PolicyPage title="Pilot privacy notice">
      <section>
        <h2>What the service handles</h2>
        <p>
          Account use can involve an email address, profile, sessions, private
          saves, tour notes, review drafts, corrections, and limited
          verification metadata. Verification and correction evidence may
          contain sensitive document content and is kept in private storage with
          access controls, scan gates, and short retention.
        </p>
      </section>
      <section>
        <h2>Public and private boundaries</h2>
        <p>
          Public review snapshots omit account identity, exact verification
          method, document content, and private notes. Private evidence is not
          sold, included in paid products, or provided to landlords. A sponsor
          cannot receive an address or search history without separate,
          explicit, specific consent.
        </p>
      </section>
      <section>
        <h2>Operations and analytics</h2>
        <p>
          Operational records use fixed aggregate categories, coarse latency,
          status, and abuse counts. They exclude address/search text, account
          identity, review or evidence content, tokens, request bodies, and
          private document metadata. Anonymous research requests retain a
          normalized address and aggregate request count without requester
          identity.
        </p>
      </section>
      <section>
        <h2>Retention and account choices</h2>
        <p>
          Verification evidence follows the shorter of the documented
          post-decision and upload limits. Correction evidence has a 30-day
          ceiling. Rejected malware is deleted immediately. Authenticated users
          can export their account data and delete an account; public
          publication and audit history follow the separate review/correction
          policy and still require final human policy approval.
        </p>
      </section>
      <section>
        <h2>Production limitation</h2>
        <p>
          The current fictional demonstration does not have an approved durable
          production evidence-storage provider or completed backup/restore
          exercise. Real evidence collection must remain disabled until those
          release gates pass.
        </p>
      </section>
    </PolicyPage>
  );
}
