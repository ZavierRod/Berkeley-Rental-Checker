import React from "react";

import { SharedReport } from "./shared-report";

export default async function SharedReportPage({
  params
}: {
  params: Promise<{ token: string }>;
}) {
  const { token } = await params;
  return <SharedReport token={token} />;
}
