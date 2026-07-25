import { fileURLToPath } from "node:url";

import {
  evaluateHumanApprovals,
  evaluatePilotDataReview,
  loadApprovalArtifactHashes,
  loadHumanApprovals,
  loadPilotDataManifest,
  loadPilotDataReview
} from "./verify-pilot-release.mjs";

async function main() {
  const [approvalSet, actualArtifactHashes, pilotData, dataReview] =
    await Promise.all([
      loadHumanApprovals(),
      loadApprovalArtifactHashes(),
      loadPilotDataManifest(),
      loadPilotDataReview()
    ]);
  const dataReviewResult = evaluatePilotDataReview(dataReview, pilotData);
  const result = evaluateHumanApprovals(
    approvalSet,
    actualArtifactHashes,
    dataReviewResult.accepted
  );
  const approvedRoles = Object.entries(result.approvedByRole)
    .filter(([, approved]) => approved)
    .map(([role]) => role);
  const report = {
    approvalSetId: approvalSet.approvalSetId,
    approvedRoles,
    artifactSetValid: result.valid,
    dataReviewAccepted: dataReviewResult.accepted,
    pendingRoles: approvalSet.approvals
      .filter((approval) => !approvedRoles.includes(approval.role))
      .map((approval) => approval.role),
    status:
      result.valid && approvedRoles.length === approvalSet.approvals.length
        ? "accepted"
        : "pending-or-rejected"
  };
  process.stdout.write(`${JSON.stringify(report, null, 2)}\n`);
  if (report.status !== "accepted") process.exitCode = 1;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  await main();
}
