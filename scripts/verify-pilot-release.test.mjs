import test from "node:test";
import assert from "node:assert/strict";

import {
  evaluatePilotRelease,
  loadApprovalArtifactHashes,
  loadHumanApprovals,
  loadMonetizationEvidence,
  loadPilotDataManifest,
  loadPilotDataReview,
  loadPilotRelease,
  loadProductionEvidence,
  loadProductionTargetFingerprints,
  pilotDataFingerprint
} from "./verify-pilot-release.mjs";

function clone(value) {
  return structuredClone(value);
}

async function evaluate(
  manifest,
  evidence,
  pilotData,
  dataReview,
  humanApprovals,
  approvalArtifactHashes,
  productionEvidence,
  productionTargetFingerprints
) {
  const resolvedPilotData = pilotData ?? (await loadPilotDataManifest());
  return evaluatePilotRelease(
    manifest ?? (await loadPilotRelease()),
    evidence ?? (await loadMonetizationEvidence()),
    resolvedPilotData,
    dataReview ?? (await loadPilotDataReview()),
    humanApprovals ?? (await loadHumanApprovals()),
    approvalArtifactHashes ?? (await loadApprovalArtifactHashes()),
    productionEvidence ?? (await loadProductionEvidence()),
    productionTargetFingerprints ??
      (await loadProductionTargetFingerprints(resolvedPilotData))
  );
}

function acceptedDataReview(review) {
  const accepted = clone(review);
  accepted.records = accepted.records.map((record) => ({
    ...record,
    checks: Object.fromEntries(
      Object.keys(record.checks).map((key) => [key, true])
    ),
    result: "PASS"
  }));
  accepted.review = {
    criticalFailures: 0,
    independentFromPreparation: true,
    nonCriticalFailures: 0,
    reviewedAt: "2026-07-24T18:00:00.000Z",
    reviewerCode: "DS-TEST-001",
    reviewerRole: "Data Steward",
    status: "ACCEPTED"
  };
  return accepted;
}

function acceptedHumanApprovals(approvalSet) {
  const prefixes = {
    CALIFORNIA_COUNSEL: "CC",
    DATA_STEWARD: "DS",
    PRIVACY_LEAD: "PL",
    PRODUCT_OWNER: "PO",
    PRODUCTION_SECURITY: "PS",
    SUPPORT_OWNER: "SO",
    TRUST_OPERATIONS: "TO"
  };
  const accepted = clone(approvalSet);
  accepted.approvals = accepted.approvals.map((approval) => ({
    ...approval,
    decidedAt: "2026-07-24T18:30:00.000Z",
    decision: "APPROVED",
    evidenceRecordSha256: "a".repeat(64),
    reviewerCode: `${prefixes[approval.role]}-TEST-001`
  }));
  return accepted;
}

function passedProductionEvidence(evidenceSet) {
  const prefixes = {
    ALERT_DELIVERY_TEST: "SO",
    BACKUP_RESTORE_EXERCISE: "PS",
    DURABLE_ENCRYPTED_PRIVATE_STORAGE: "PS",
    EXTERNAL_DEPENDENCY_ADVISORY_SCAN: "PS",
    FEEDBACK_ANALYTICS_REVIEW: "PL",
    INCIDENT_RESPONSE_EXERCISE: "PS",
    MANUAL_ACCESSIBILITY_PASS: "AX",
    MODERATION_OPERATIONS_EXERCISE: "TO",
    MVP_READINESS_REVIEW: "PO",
    PRODUCTION_MIGRATION_EXERCISE: "PS",
    PRODUCTION_ROLLBACK_EXERCISE: "PS",
    PRODUCTION_SMOKE_EXERCISE: "SO"
  };
  const passed = clone(evidenceSet);
  passed.target = {
    ...passed.target,
    applicationBuildSha256: "b".repeat(64),
    deploymentId: "DEP-TEST-001",
    releaseCommitSha: "c".repeat(40)
  };
  passed.controls = passed.controls.map((record) => ({
    ...record,
    evidenceRecordSha256: "d".repeat(64),
    independentFromOperator: true,
    operatorCode: "OP-TEST-001",
    performedAt: "2026-07-24T19:00:00.000Z",
    reviewerCode: `${prefixes[record.control]}-TEST-001`,
    status: "PASSED"
  }));
  return passed;
}

test("the checked-in manifest is an honest, free-only hold", async () => {
  const result = await evaluate();

  assert.equal(result.safetyValid, true);
  assert.equal(result.launchReady, false);
  assert.deepEqual(result.dataEvidence, {
    approvedProperties: 10,
    approvedSources: 2,
    qualityReviewAccepted: false
  });
  assert.deepEqual(result.humanApprovalEvidence, {
    approvedRoles: 0,
    artifactSetValid: true,
    requiredRoles: 7
  });
  assert.deepEqual(result.productionEvidence, {
    evidenceSetValid: true,
    passedControls: 0,
    requiredControls: 12
  });
  assert.ok(!result.blockers.some(({ code }) => code === "APPROVED_DATA"));
  assert.ok(!result.blockers.some(({ code }) => code === "PROPERTY_SCOPE"));
  assert.equal(
    result.safetyViolations.some(({ code }) => code === "FREE_ONLY_MODE"),
    false
  );
  assert.ok(result.blockers.some(({ code }) => code === "DATA_QUALITY_REVIEW"));
  assert.ok(
    !result.safetyViolations.some(
      ({ code }) => code === "PILOT_DATA_REVIEW_SCHEMA"
    )
  );
});

test("real data cannot be enabled without exact source approval", async () => {
  const manifest = clone(await loadPilotRelease());
  manifest.data.realDataEnabled = true;
  const pilotData = {
    properties: [],
    schemaVersion: 1,
    sources: []
  };

  const result = await evaluate(manifest, undefined, pilotData);
  assert.equal(result.safetyValid, false);
  assert.ok(
    result.safetyViolations.some(({ code }) => code === "UNAPPROVED_REAL_DATA")
  );
});

test("payments cannot be enabled from stated preference alone", async () => {
  const manifest = clone(await loadPilotRelease());
  manifest.monetization.mode = "PAID";
  manifest.monetization.paymentsEnabled = true;

  const result = await evaluate(manifest);
  assert.equal(result.safetyValid, false);
  assert.ok(
    result.safetyViolations.some(({ code }) => code === "UNVALIDATED_PAYMENTS")
  );
});

test("prohibited monetization practices fail closed", async () => {
  const manifest = clone(await loadPilotRelease());
  manifest.monetization.landlordInfluenceEnabled = true;
  manifest.monetization.publicEvidenceFree = false;

  const result = await evaluate(manifest);
  assert.equal(result.safetyValid, false);
  assert.ok(
    result.safetyViolations.some(
      ({ code }) => code === "landlordInfluenceEnabled"
    )
  );
  assert.ok(
    result.safetyViolations.some(({ code }) => code === "publicEvidenceFree")
  );
});

test("a READY declaration fails while any release gate remains", async () => {
  const manifest = clone(await loadPilotRelease());
  manifest.decision = "READY";

  const result = await evaluate(manifest);
  assert.equal(result.launchReady, false);
  assert.equal(result.safetyValid, false);
  assert.ok(
    result.safetyViolations.some(
      ({ code }) => code === "FALSE_READY_DECLARATION"
    )
  );
});

test("identifiable or free-text research fields are rejected", async () => {
  const evidence = clone(await loadMonetizationEvidence());
  evidence.sessions.push({
    address: "Prohibited address field",
    changedDecision: false,
    completedAt: "2026-07-24T12:00:00.000Z",
    comprehensionPassed: true,
    offerOrder: ["SINGLE", "PASS"],
    participantCode: "M001",
    passPriceCents: 2400,
    qualified: true,
    reservationOffered: false,
    segmentCodes: ["CURRENT_STUDENT"],
    singlePriceCents: 900
  });

  const result = await evaluate(undefined, evidence);
  assert.equal(result.safetyValid, false);
  assert.ok(
    result.safetyViolations.some(
      ({ code }) => code === "MONETIZATION_EVIDENCE_SCHEMA"
    )
  );
});

test("validated one-time evidence can pass the monetization safety gate", async () => {
  const manifest = clone(await loadPilotRelease());
  manifest.monetization.mode = "PAID_ONE_TIME";
  manifest.monetization.paymentsEnabled = true;
  manifest.monetization.t27Status = "COMPLETE";

  const evidence = clone(await loadMonetizationEvidence());
  evidence.sessions = Array.from({ length: 10 }, (_, index) => ({
    changedDecision: index < 3,
    completedAt: "2026-07-24T12:00:00.000Z",
    comprehensionPassed: true,
    offerOrder: index % 2 === 0 ? ["SINGLE", "PASS"] : ["PASS", "SINGLE"],
    participantCode: `M${String(index + 1).padStart(3, "0")}`,
    passPriceCents: 2400,
    qualified: true,
    reservationOffered: true,
    segmentCodes: ["CURRENT_STUDENT"],
    singlePriceCents: 900
  }));
  evidence.reservationsOrPurchases = [
    {
      amountCents: 900,
      currency: "USD",
      evidenceCode: "E001",
      occurredAt: "2026-07-24T12:30:00.000Z",
      providerReferenceSha256: "a".repeat(64),
      refundable: true,
      status: "ACTIVE",
      type: "RESERVATION"
    }
  ];
  evidence.productDecision = {
    acceptedAt: "2026-07-24T13:00:00.000Z",
    decisionId: "ADR-9999",
    eligibilityPolicyVersion: "test-1",
    ownersApproved: {
      privacy: true,
      product: true,
      trust: true
    },
    passPriceCents: 2400,
    refundPolicyVersion: "test-1",
    selectedOffers: ["SINGLE", "PASS"],
    singlePriceCents: 900,
    status: "ACCEPTED"
  };

  const result = await evaluate(manifest, evidence);
  assert.equal(result.safetyValid, true);
  assert.deepEqual(result.monetizationEvidence, {
    explicitProductDecision: true,
    qualifiedSessions: 10,
    reservationOrPurchaseEvidence: 1
  });
  assert.ok(
    !result.safetyViolations.some(({ code }) => code === "UNVALIDATED_PAYMENTS")
  );
});

test("unknown or unapproved pilot data fields are rejected", async () => {
  const pilotData = clone(await loadPilotDataManifest());
  pilotData.sources.push({
    address: "Prohibited field",
    approvedAt: "2026-07-24T12:00:00.000Z",
    approvedByRole: "Data Steward",
    fieldSetVersion: "test-1",
    republicationApprovalRef: "test-approval",
    retentionPolicyVersion: "test-1",
    sourceId: "test-source",
    status: "APPROVED",
    termsReference: "test-terms"
  });

  const result = await evaluate(undefined, undefined, pilotData);
  assert.equal(result.safetyValid, false);
  assert.ok(
    result.safetyViolations.some(({ code }) => code === "PILOT_DATA_SCHEMA")
  );
});

test("property fields outside the exact pilot allowlist are rejected", async () => {
  const pilotData = clone(await loadPilotDataManifest());
  pilotData.properties[0].ownerName = "Prohibited owner field";

  const result = await evaluate(undefined, undefined, pilotData);
  assert.equal(result.safetyValid, false);
  assert.ok(
    result.safetyViolations.some(({ code }) => code === "PILOT_DATA_SCHEMA")
  );
});

test("exact source and property approvals can enable real data safely", async () => {
  const manifest = clone(await loadPilotRelease());
  manifest.data.realDataEnabled = true;
  const pilotData = clone(await loadPilotDataManifest());
  pilotData.sources = [
    {
      approvedAt: "2026-07-24T12:00:00.000Z",
      approvedByRole: "Data Steward",
      fieldSetVersion: "test-1",
      republicationApprovalRef: "test-approval",
      retentionPolicyVersion: "test-1",
      sourceId: "test-source",
      status: "APPROVED",
      termsReference: "test-terms"
    },
    {
      approvedAt: "2026-07-24T12:00:00.000Z",
      approvedByRole: "Data Steward",
      fieldSetVersion: "test-1",
      republicationApprovalRef: "test-approval",
      retentionPolicyVersion: "test-1",
      sourceId: "test-source-identity",
      status: "APPROVED",
      termsReference: "test-terms"
    }
  ];
  pilotData.properties = [
    {
      affordableUnitCount: 1,
      apn: "055 123456789",
      approvedAt: "2026-07-24T12:30:00.000Z",
      approvedByRole: "Data Steward",
      area: "Southside",
      canonicalAddress: "100 Test Street",
      historicalRenterHousingAsOf: "2023-02-17",
      historicalRenterHousingClassification: "RENTER_HOUSING",
      propertyId: "10000000-0000-4000-8000-000000000001",
      provenance: [
        {
          retrievedAt: "2026-07-24T12:15:00.000Z",
          sourceId: "test-source",
          sourceRecordRef: "test-record-1",
          sourceUpdatedAt: "2023-02-17"
        },
        {
          retrievedAt: "2026-07-24T12:15:00.000Z",
          sourceId: "test-source-identity",
          sourceRecordRef: "test-record-identity-1",
          sourceUpdatedAt: "2025-09-18"
        }
      ],
      qualitySampleRef: "test-sample",
      sourceIds: ["test-source", "test-source-identity"]
    }
  ];

  const dataReview = clone(await loadPilotDataReview());
  dataReview.manifestSha256 = pilotDataFingerprint(pilotData);
  dataReview.samplePropertyIds = [pilotData.properties[0].propertyId];
  dataReview.records = [
    {
      checks: {
        affordableUnitCount: null,
        apn: null,
        canonicalAddress: null,
        displayAndEmptyStates: null,
        historicalClassification: null,
        provenance: null
      },
      issueRefs: [],
      propertyId: pilotData.properties[0].propertyId,
      result: "PENDING",
      sourceIds: pilotData.properties[0].sourceIds
    }
  ];
  const productionEvidence = clone(await loadProductionEvidence());
  productionEvidence.target.pilotDataSha256 = pilotDataFingerprint(pilotData);
  const productionTargetFingerprints =
    await loadProductionTargetFingerprints(pilotData);

  const result = await evaluate(
    manifest,
    undefined,
    pilotData,
    dataReview,
    undefined,
    undefined,
    productionEvidence,
    productionTargetFingerprints
  );
  assert.equal(result.safetyValid, true);
  assert.deepEqual(result.dataEvidence, {
    approvedProperties: 1,
    approvedSources: 2,
    qualityReviewAccepted: false
  });
  assert.ok(
    !result.safetyViolations.some(({ code }) => code === "UNAPPROVED_REAL_DATA")
  );
});

test("a changed manifest invalidates the bound data-quality review", async () => {
  const pilotData = clone(await loadPilotDataManifest());
  pilotData.properties[0].affordableUnitCount += 1;

  const result = await evaluate(undefined, undefined, pilotData);
  assert.equal(result.safetyValid, false);
  assert.ok(
    result.safetyViolations.some(
      ({ code }) => code === "PILOT_DATA_REVIEW_SCHEMA"
    )
  );
});

test("missing records or unknown review fields fail closed", async () => {
  const missing = clone(await loadPilotDataReview());
  missing.records.pop();
  const missingResult = await evaluate(
    undefined,
    undefined,
    undefined,
    missing
  );
  assert.equal(missingResult.safetyValid, false);
  assert.ok(
    missingResult.safetyViolations.some(
      ({ code }) => code === "PILOT_DATA_REVIEW_SCHEMA"
    )
  );

  const unknown = clone(await loadPilotDataReview());
  unknown.reviewerName = "Prohibited free-text field";
  const unknownResult = await evaluate(
    undefined,
    undefined,
    undefined,
    unknown
  );
  assert.equal(unknownResult.safetyValid, false);
});

test("Data Steward approval cannot be asserted over a pending review", async () => {
  const humanApprovals = clone(await loadHumanApprovals());
  const dataSteward = humanApprovals.approvals.find(
    (approval) => approval.role === "DATA_STEWARD"
  );
  Object.assign(dataSteward, {
    decidedAt: "2026-07-24T18:30:00.000Z",
    decision: "APPROVED",
    evidenceRecordSha256: "a".repeat(64),
    reviewerCode: "DS-TEST-001"
  });

  const result = await evaluate(
    undefined,
    undefined,
    undefined,
    undefined,
    humanApprovals
  );
  assert.equal(result.safetyValid, false);
  assert.ok(
    result.safetyViolations.some(({ code }) => code === "HUMAN_APPROVAL_SCHEMA")
  );
});

test("an independent accepted full-cohort review satisfies its coupled gates", async () => {
  const dataReview = acceptedDataReview(await loadPilotDataReview());
  const humanApprovals = acceptedHumanApprovals(await loadHumanApprovals());

  const result = await evaluate(
    undefined,
    undefined,
    undefined,
    dataReview,
    humanApprovals
  );
  assert.equal(result.safetyValid, true);
  assert.equal(result.dataEvidence.qualityReviewAccepted, true);
  assert.deepEqual(result.humanApprovalEvidence, {
    approvedRoles: 7,
    artifactSetValid: true,
    requiredRoles: 7
  });
  assert.ok(
    !result.blockers.some(
      ({ code }) =>
        code === "DATA_QUALITY_REVIEW" || code.startsWith("APPROVAL_")
    )
  );
});

test("a changed reviewed artifact invalidates every human approval", async () => {
  const hashes = await loadApprovalArtifactHashes();
  hashes["apps/web/app/terms/page.tsx"] = "b".repeat(64);

  const result = await evaluate(
    undefined,
    undefined,
    undefined,
    undefined,
    undefined,
    hashes
  );
  assert.equal(result.safetyValid, false);
  assert.equal(result.humanApprovalEvidence.artifactSetValid, false);
  assert.ok(
    result.safetyViolations.some(({ code }) => code === "HUMAN_APPROVAL_SCHEMA")
  );
});

test("unknown approval fields and role reassignment fail closed", async () => {
  const unknown = clone(await loadHumanApprovals());
  unknown.approvals[0].reviewerName = "Prohibited identity field";
  const unknownResult = await evaluate(
    undefined,
    undefined,
    undefined,
    undefined,
    unknown
  );
  assert.equal(unknownResult.safetyValid, false);

  const reassigned = clone(await loadHumanApprovals());
  reassigned.approvals[0].artifactPaths = reassigned.approvals[1].artifactPaths;
  const reassignedResult = await evaluate(
    undefined,
    undefined,
    undefined,
    undefined,
    reassigned
  );
  assert.equal(reassignedResult.safetyValid, false);
});

test("HOLD decisions require governed issues and never count as approval", async () => {
  const invalidHold = clone(await loadHumanApprovals());
  Object.assign(invalidHold.approvals[0], {
    decidedAt: "2026-07-24T18:30:00.000Z",
    decision: "HOLD",
    evidenceRecordSha256: "c".repeat(64),
    reviewerCode: "CC-TEST-001"
  });
  const invalidResult = await evaluate(
    undefined,
    undefined,
    undefined,
    undefined,
    invalidHold
  );
  assert.equal(invalidResult.safetyValid, false);

  invalidHold.approvals[0].issueRefs = ["APR-001"];
  const validResult = await evaluate(
    undefined,
    undefined,
    undefined,
    undefined,
    invalidHold
  );
  assert.equal(validResult.safetyValid, true);
  assert.equal(validResult.humanApprovalEvidence.approvedRoles, 0);
  assert.ok(
    validResult.blockers.some(
      ({ code }) => code === "APPROVAL_CALIFORNIA_COUNSEL"
    )
  );
});

test("changed migration or pilot-data fingerprints invalidate production evidence", async () => {
  const pilotData = await loadPilotDataManifest();
  const target = await loadProductionTargetFingerprints(pilotData);
  const changedTarget = {
    ...target,
    migrationSetSha256: "e".repeat(64)
  };

  const result = await evaluate(
    undefined,
    undefined,
    undefined,
    undefined,
    undefined,
    undefined,
    undefined,
    changedTarget
  );
  assert.equal(result.safetyValid, false);
  assert.equal(result.productionEvidence.evidenceSetValid, false);
  assert.ok(
    result.safetyViolations.some(
      ({ code }) => code === "PRODUCTION_EVIDENCE_SCHEMA"
    )
  );
});

test("missing controls and unknown production fields fail closed", async () => {
  const missing = clone(await loadProductionEvidence());
  missing.controls.pop();
  const missingResult = await evaluate(
    undefined,
    undefined,
    undefined,
    undefined,
    undefined,
    undefined,
    missing
  );
  assert.equal(missingResult.safetyValid, false);

  const unknown = clone(await loadProductionEvidence());
  unknown.controls[0].providerLog = "Prohibited free-text field";
  const unknownResult = await evaluate(
    undefined,
    undefined,
    undefined,
    undefined,
    undefined,
    undefined,
    unknown
  );
  assert.equal(unknownResult.safetyValid, false);
});

test("a governed failed production run is valid evidence but remains a blocker", async () => {
  const productionEvidence = clone(await loadProductionEvidence());
  productionEvidence.target = {
    ...productionEvidence.target,
    applicationBuildSha256: "b".repeat(64),
    deploymentId: "DEP-TEST-001",
    releaseCommitSha: "c".repeat(40)
  };
  Object.assign(productionEvidence.controls[0], {
    evidenceRecordSha256: "d".repeat(64),
    independentFromOperator: true,
    issueRefs: ["PRD-001"],
    operatorCode: "OP-TEST-001",
    performedAt: "2026-07-24T19:00:00.000Z",
    reviewerCode: "PS-TEST-001",
    status: "FAILED"
  });

  const result = await evaluate(
    undefined,
    undefined,
    undefined,
    undefined,
    undefined,
    undefined,
    productionEvidence
  );
  assert.equal(result.safetyValid, true);
  assert.equal(result.productionEvidence.evidenceSetValid, true);
  assert.equal(result.productionEvidence.passedControls, 0);
  assert.ok(
    result.blockers.some(
      ({ code }) => code === "PRODUCTION_DURABLE_ENCRYPTED_PRIVATE_STORAGE"
    )
  );
});

test("an executed control requires declared independent review", async () => {
  const productionEvidence = passedProductionEvidence(
    await loadProductionEvidence()
  );
  productionEvidence.controls[0].independentFromOperator = false;

  const result = await evaluate(
    undefined,
    undefined,
    undefined,
    undefined,
    undefined,
    undefined,
    productionEvidence
  );
  assert.equal(result.safetyValid, false);
  assert.equal(result.productionEvidence.evidenceSetValid, false);
});

test("independently reviewed passed runs satisfy every production gate", async () => {
  const productionEvidence = passedProductionEvidence(
    await loadProductionEvidence()
  );

  const result = await evaluate(
    undefined,
    undefined,
    undefined,
    undefined,
    undefined,
    undefined,
    productionEvidence
  );
  assert.equal(result.safetyValid, true);
  assert.deepEqual(result.productionEvidence, {
    evidenceSetValid: true,
    passedControls: 12,
    requiredControls: 12
  });
  assert.ok(
    !result.blockers.some(({ code }) => code.startsWith("PRODUCTION_"))
  );
});

test("complete free-only evidence can produce a launch-ready pilot", async () => {
  const manifest = clone(await loadPilotRelease());
  manifest.decision = "READY";
  const dataReview = acceptedDataReview(await loadPilotDataReview());
  const humanApprovals = acceptedHumanApprovals(await loadHumanApprovals());
  const productionEvidence = passedProductionEvidence(
    await loadProductionEvidence()
  );

  const result = await evaluate(
    manifest,
    undefined,
    undefined,
    dataReview,
    humanApprovals,
    undefined,
    productionEvidence
  );
  assert.equal(result.safetyValid, true);
  assert.equal(result.launchReady, true);
  assert.deepEqual(result.blockers, []);
  assert.equal(result.monetizationEvidence.qualifiedSessions, 0);
});
