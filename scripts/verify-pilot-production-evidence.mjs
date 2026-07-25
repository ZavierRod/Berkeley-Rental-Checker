import { fileURLToPath } from "node:url";

import {
  evaluateProductionEvidence,
  loadPilotDataManifest,
  loadProductionEvidence,
  loadProductionTargetFingerprints,
  productionControls
} from "./verify-pilot-release.mjs";

async function main() {
  const pilotData = await loadPilotDataManifest();
  const [evidenceSet, targetFingerprints] = await Promise.all([
    loadProductionEvidence(),
    loadProductionTargetFingerprints(pilotData)
  ]);
  const result = evaluateProductionEvidence(evidenceSet, targetFingerprints);
  const passedControls = Object.entries(result.passedByControl)
    .filter(([, passed]) => passed)
    .map(([control]) => control);
  const report = {
    evidenceSetId: evidenceSet.evidenceSetId,
    evidenceSetValid: result.valid,
    passedControls,
    pendingControls: Object.keys(productionControls).filter(
      (control) => !passedControls.includes(control)
    ),
    status:
      result.valid &&
      passedControls.length === Object.keys(productionControls).length
        ? "accepted"
        : "pending-or-failed",
    target: evidenceSet.target
  };
  process.stdout.write(`${JSON.stringify(report, null, 2)}\n`);
  if (report.status !== "accepted") process.exitCode = 1;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  await main();
}
