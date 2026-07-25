import React from "react";

import { PolicyPage } from "../policy-page";

export default function TermsPage() {
  return (
    <PolicyPage title="Pilot terms of use">
      <section>
        <h2>Purpose and independence</h2>
        <p>
          Berkeley Rental Check is an independent educational research tool. It
          is not operated, sponsored, or endorsed by the University of
          California, UC Berkeley, a government agency, a landlord, or a
          property manager.
        </p>
      </section>
      <section>
        <h2>Information limitations</h2>
        <p>
          Records and user-submitted experiences may be incomplete, delayed,
          corrected, disputed, or scoped to only one unit or time period. Use
          source links and qualified professionals to verify important facts.
          The service does not promise that a property is safe, lawful,
          available, or suitable.
        </p>
      </section>
      <section>
        <h2>Acceptable use</h2>
        <p>
          Do not probe private records, evade access limits, impersonate another
          person, upload malware, identify or retaliate against a reviewer,
          submit knowingly false material, scrape the service, or use it to
          discriminate or harass. Accounts and submissions may be limited while
          abuse, safety, or legal concerns are reviewed.
        </p>
      </section>
      <section>
        <h2>Submissions and corrections</h2>
        <p>
          Submit only material you are permitted to provide. Reviews,
          verification evidence, owner responses, and corrections follow the
          published review and privacy rules. A verification establishes the
          tenancy relationship used for eligibility; it does not prove every
          statement in a review.
        </p>
      </section>
      <section>
        <h2>Free-only pilot</h2>
        <p>
          The current pilot has no paid report, subscription, purchase, landlord
          placement, referral commission, or paid trust badge. Public evidence,
          corrections, and tenant resources are free.
        </p>
      </section>
    </PolicyPage>
  );
}
