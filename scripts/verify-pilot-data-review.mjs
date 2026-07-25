import {
  evaluatePilotDataReview,
  loadPilotDataManifest,
  loadPilotDataReview,
  pilotDataFingerprint
} from "./verify-pilot-release.mjs";

const pilotData = await loadPilotDataManifest();
const dataReview = await loadPilotDataReview();
const result = evaluatePilotDataReview(dataReview, pilotData);

process.stdout.write(
  `${JSON.stringify(
    {
      manifestSha256: pilotDataFingerprint(pilotData),
      reviewAccepted: result.accepted,
      reviewId: dataReview.reviewId,
      reviewStatus: dataReview.review?.status ?? null,
      schemaValid: result.valid,
      status: result.accepted
        ? "accepted"
        : result.valid
          ? "pending-or-rejected"
          : "invalid"
    },
    null,
    2
  )}\n`
);

if (!result.valid || !result.accepted) process.exitCode = 1;
