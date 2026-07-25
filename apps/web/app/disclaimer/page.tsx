import React from "react";

import { PolicyPage } from "../policy-page";

export default function DisclaimerPage() {
  return (
    <PolicyPage title="Information and independence disclaimer">
      <p>
        Berkeley Rental Check provides educational information compiled from
        approved public records and moderated user-submitted experiences.
        Information may be incomplete, outdated, incorrect, disputed, or
        unavailable.
      </p>
      <p>
        The service does not provide legal, financial, housing, or safety
        advice; determine code compliance or lawful rent; inspect a property;
        insure a decision; guarantee housing conditions; or endorse any
        property, owner, or manager.
      </p>
      <p>
        A verified tenancy means the platform accepted evidence of a qualifying
        relationship under its policy. It does not independently verify each
        event or opinion in a published experience. An absence of matching
        records never means that no issue exists.
      </p>
      <p>
        Confirm important information with the linked government agency, the
        Berkeley Rent Stabilization Board, a qualified inspector, tenant
        organization, or an attorney as appropriate.
      </p>
      <p>
        Berkeley Rental Check is independent and is not affiliated with or
        endorsed by UC Berkeley or the University of California.
      </p>
    </PolicyPage>
  );
}
