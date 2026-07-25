import { createHash } from "node:crypto";
import { readdir, readFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";

const manifestPath = new URL("../config/pilot-release.json", import.meta.url);
const evidencePath = new URL(
  "../research/monetization/evidence.json",
  import.meta.url
);
const dataManifestPath = new URL(
  "../config/pilot-data-manifest.json",
  import.meta.url
);
const dataReviewPath = new URL(
  "../config/pilot-data-review.json",
  import.meta.url
);
const humanApprovalsPath = new URL(
  "../config/pilot-human-approvals.json",
  import.meta.url
);
const productionEvidencePath = new URL(
  "../config/pilot-production-evidence.json",
  import.meta.url
);

export const approvalArtifactsByRole = {
  CALIFORNIA_COUNSEL: [
    "apps/web/app/disclaimer/page.tsx",
    "apps/web/app/privacy/page.tsx",
    "apps/web/app/review-policy/page.tsx",
    "apps/web/app/terms/page.tsx",
    "docs/corrections-and-guidance.md",
    "docs/data-sources.md",
    "docs/moderated-reviews-and-ratings.md",
    "docs/private-reviews-and-verification.md"
  ],
  PRIVACY_LEAD: [
    "apps/web/app/privacy/page.tsx",
    "docs/corrections-and-guidance.md",
    "docs/data-sources.md",
    "docs/pilot-release-readiness.md",
    "docs/private-reviews-and-verification.md",
    "docs/security-privacy-audit.md"
  ],
  TRUST_OPERATIONS: [
    "apps/web/app/review-policy/page.tsx",
    "docs/corrections-and-guidance.md",
    "docs/moderated-reviews-and-ratings.md",
    "docs/pilot-operations.md",
    "docs/pilot-release-readiness.md",
    "docs/private-reviews-and-verification.md"
  ],
  DATA_STEWARD: [
    "config/pilot-data-manifest.json",
    "config/pilot-data-review.json",
    "docs/data-sources.md",
    "docs/pilot/data-quality-sample-2026-07-24-ten-property-cohort.md",
    "docs/pilot/ten-property-candidate-cohort.md"
  ],
  PRODUCT_OWNER: [
    "berkeley_rental_check_product_spec.md",
    "docs/decisions/0012-ten-property-invite-only-pilot.md",
    "docs/monetization-validation.md",
    "docs/pilot-release-readiness.md"
  ],
  PRODUCTION_SECURITY: [
    "config/pilot-production-evidence.json",
    "docs/pilot/dependency-advisory-scan-2026-07-24.md",
    "docs/pilot-operations.md",
    "docs/pilot-release-readiness.md",
    "docs/security-privacy-audit.md"
  ],
  SUPPORT_OWNER: ["docs/pilot-operations.md", "docs/pilot-release-readiness.md"]
};
const approvalRoles = Object.keys(approvalArtifactsByRole);
const approvalReviewerPrefixes = {
  CALIFORNIA_COUNSEL: "CC",
  PRIVACY_LEAD: "PL",
  TRUST_OPERATIONS: "TO",
  DATA_STEWARD: "DS",
  PRODUCTION_SECURITY: "PS",
  PRODUCT_OWNER: "PO",
  SUPPORT_OWNER: "SO"
};
const requiredApprovalArtifacts = [
  ...new Set(Object.values(approvalArtifactsByRole).flat())
].sort();
export const productionControls = {
  DURABLE_ENCRYPTED_PRIVATE_STORAGE: {
    label: "durable encrypted private storage",
    reviewerPrefix: "PS"
  },
  BACKUP_RESTORE_EXERCISE: {
    label: "backup/restore exercise",
    reviewerPrefix: "PS"
  },
  PRODUCTION_MIGRATION_EXERCISE: {
    label: "production migration exercise",
    reviewerPrefix: "PS"
  },
  PRODUCTION_SMOKE_EXERCISE: {
    label: "production smoke exercise",
    reviewerPrefix: "SO"
  },
  MODERATION_OPERATIONS_EXERCISE: {
    label: "moderation operations exercise",
    reviewerPrefix: "TO"
  },
  INCIDENT_RESPONSE_EXERCISE: {
    label: "incident response exercise",
    reviewerPrefix: "PS"
  },
  FEEDBACK_ANALYTICS_REVIEW: {
    label: "feedback and analytics review",
    reviewerPrefix: "PL"
  },
  MVP_READINESS_REVIEW: {
    label: "MVP readiness review",
    reviewerPrefix: "PO"
  },
  PRODUCTION_ROLLBACK_EXERCISE: {
    label: "production rollback exercise",
    reviewerPrefix: "PS"
  },
  EXTERNAL_DEPENDENCY_ADVISORY_SCAN: {
    label: "external dependency advisory scan",
    reviewerPrefix: "PS"
  },
  MANUAL_ACCESSIBILITY_PASS: {
    label: "manual accessibility pass",
    reviewerPrefix: "AX"
  },
  ALERT_DELIVERY_TEST: {
    label: "production alert delivery test",
    reviewerPrefix: "SO"
  }
};
const productionControlNames = Object.keys(productionControls);

const sessionKeys = [
  "changedDecision",
  "completedAt",
  "comprehensionPassed",
  "offerOrder",
  "participantCode",
  "passPriceCents",
  "qualified",
  "reservationOffered",
  "segmentCodes",
  "singlePriceCents"
];
const transactionKeys = [
  "amountCents",
  "currency",
  "evidenceCode",
  "occurredAt",
  "providerReferenceSha256",
  "refundable",
  "status",
  "type"
];
const decisionKeys = [
  "acceptedAt",
  "decisionId",
  "eligibilityPolicyVersion",
  "ownersApproved",
  "passPriceCents",
  "refundPolicyVersion",
  "selectedOffers",
  "singlePriceCents",
  "status"
];
const sourceKeys = [
  "approvedAt",
  "approvedByRole",
  "fieldSetVersion",
  "republicationApprovalRef",
  "retentionPolicyVersion",
  "sourceId",
  "status",
  "termsReference"
];
const propertyKeys = [
  "affordableUnitCount",
  "apn",
  "approvedAt",
  "approvedByRole",
  "area",
  "canonicalAddress",
  "historicalRenterHousingAsOf",
  "historicalRenterHousingClassification",
  "propertyId",
  "provenance",
  "qualitySampleRef",
  "sourceIds"
];
const provenanceKeys = [
  "retrievedAt",
  "sourceId",
  "sourceRecordRef",
  "sourceUpdatedAt"
];
const dataReviewKeys = [
  "manifestFile",
  "manifestSha256",
  "records",
  "review",
  "reviewId",
  "sampleMethod",
  "samplePropertyIds",
  "schemaVersion"
];
const dataReviewRecordKeys = [
  "checks",
  "issueRefs",
  "propertyId",
  "result",
  "sourceIds"
];
const dataReviewCheckKeys = [
  "affordableUnitCount",
  "apn",
  "canonicalAddress",
  "displayAndEmptyStates",
  "historicalClassification",
  "provenance"
];
const dataReviewDecisionKeys = [
  "criticalFailures",
  "independentFromPreparation",
  "nonCriticalFailures",
  "reviewedAt",
  "reviewerCode",
  "reviewerRole",
  "status"
];
const humanApprovalSetKeys = [
  "approvalSetId",
  "approvals",
  "artifacts",
  "schemaVersion"
];
const humanApprovalArtifactKeys = ["path", "sha256"];
const humanApprovalKeys = [
  "artifactPaths",
  "decidedAt",
  "decision",
  "evidenceRecordSha256",
  "issueRefs",
  "reviewerCode",
  "role"
];
const productionEvidenceKeys = [
  "controls",
  "evidenceSetId",
  "schemaVersion",
  "target"
];
const productionTargetKeys = [
  "applicationBuildSha256",
  "deploymentId",
  "environment",
  "migrationSetSha256",
  "pilotDataSha256",
  "releaseCommitSha"
];
const productionControlKeys = [
  "control",
  "evidenceRecordSha256",
  "independentFromOperator",
  "issueRefs",
  "operatorCode",
  "performedAt",
  "reviewerCode",
  "status"
];

function hasExactKeys(value, expected) {
  return (
    value !== null &&
    typeof value === "object" &&
    !Array.isArray(value) &&
    JSON.stringify(Object.keys(value).sort()) ===
      JSON.stringify([...expected].sort())
  );
}

function validDate(value) {
  return typeof value === "string" && Number.isFinite(Date.parse(value));
}

function canonicalJson(value) {
  if (Array.isArray(value)) {
    return `[${value.map(canonicalJson).join(",")}]`;
  }
  if (value !== null && typeof value === "object") {
    return `{${Object.keys(value)
      .sort()
      .map((key) => `${JSON.stringify(key)}:${canonicalJson(value[key])}`)
      .join(",")}}`;
  }
  return JSON.stringify(value);
}

export function pilotDataFingerprint(pilotData) {
  return createHash("sha256").update(canonicalJson(pilotData)).digest("hex");
}

function sha256(value) {
  return createHash("sha256").update(value).digest("hex");
}

function validateSession(session) {
  return (
    hasExactKeys(session, sessionKeys) &&
    /^M\d{3}$/.test(session.participantCode) &&
    validDate(session.completedAt) &&
    typeof session.qualified === "boolean" &&
    Array.isArray(session.segmentCodes) &&
    session.segmentCodes.every(
      (code) =>
        typeof code === "string" &&
        [
          "CURRENT_STUDENT",
          "RECENT_STUDENT",
          "FIRST_BERKELEY_SEARCH",
          "REPEAT_BERKELEY_SEARCH",
          "DECIDES_ALONE",
          "DECIDES_WITH_OTHERS",
          "UNDERGRADUATE",
          "GRADUATE",
          "TRANSFER",
          "OTHER_STUDENT_CONTEXT"
        ].includes(code)
    ) &&
    Array.isArray(session.offerOrder) &&
    [...session.offerOrder].sort().join(",") === "PASS,SINGLE" &&
    [700, 900, 1200].includes(session.singlePriceCents) &&
    [1900, 2400, 2900].includes(session.passPriceCents) &&
    typeof session.comprehensionPassed === "boolean" &&
    typeof session.changedDecision === "boolean" &&
    typeof session.reservationOffered === "boolean"
  );
}

function validateTransaction(transaction) {
  return (
    hasExactKeys(transaction, transactionKeys) &&
    /^E\d{3}$/.test(transaction.evidenceCode) &&
    validDate(transaction.occurredAt) &&
    ["RESERVATION", "PURCHASE"].includes(transaction.type) &&
    Number.isInteger(transaction.amountCents) &&
    transaction.amountCents > 0 &&
    transaction.currency === "USD" &&
    ["ACTIVE", "REFUNDED", "CANCELLED"].includes(transaction.status) &&
    typeof transaction.refundable === "boolean" &&
    /^[a-f0-9]{64}$/.test(transaction.providerReferenceSha256)
  );
}

function validateDecision(decision) {
  if (decision === null) return true;
  return (
    hasExactKeys(decision, decisionKeys) &&
    /^ADR-\d{4}$/.test(decision.decisionId) &&
    decision.status === "ACCEPTED" &&
    validDate(decision.acceptedAt) &&
    Array.isArray(decision.selectedOffers) &&
    decision.selectedOffers.length > 0 &&
    decision.selectedOffers.every((offer) =>
      ["SINGLE", "PASS"].includes(offer)
    ) &&
    (decision.singlePriceCents === null ||
      (Number.isInteger(decision.singlePriceCents) &&
        decision.singlePriceCents > 0)) &&
    (decision.passPriceCents === null ||
      (Number.isInteger(decision.passPriceCents) &&
        decision.passPriceCents > 0)) &&
    decision.ownersApproved?.product === true &&
    decision.ownersApproved?.privacy === true &&
    decision.ownersApproved?.trust === true &&
    typeof decision.eligibilityPolicyVersion === "string" &&
    decision.eligibilityPolicyVersion.length > 0 &&
    typeof decision.refundPolicyVersion === "string" &&
    decision.refundPolicyVersion.length > 0
  );
}

function validateSource(source) {
  return (
    hasExactKeys(source, sourceKeys) &&
    /^[a-z0-9][a-z0-9-]{2,80}$/.test(source.sourceId) &&
    source.status === "APPROVED" &&
    typeof source.approvedByRole === "string" &&
    source.approvedByRole.length > 0 &&
    validDate(source.approvedAt) &&
    typeof source.termsReference === "string" &&
    source.termsReference.length > 0 &&
    typeof source.fieldSetVersion === "string" &&
    source.fieldSetVersion.length > 0 &&
    typeof source.retentionPolicyVersion === "string" &&
    source.retentionPolicyVersion.length > 0 &&
    typeof source.republicationApprovalRef === "string" &&
    source.republicationApprovalRef.length > 0
  );
}

function validateProperty(property, sourceIds, areas) {
  const propertySourceIds = new Set(
    Array.isArray(property?.sourceIds) ? property.sourceIds : []
  );
  const provenanceSourceIds = new Set(
    Array.isArray(property?.provenance)
      ? property.provenance.map((entry) => entry.sourceId)
      : []
  );
  return (
    hasExactKeys(property, propertyKeys) &&
    /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/.test(
      property.propertyId
    ) &&
    areas.includes(property.area) &&
    Array.isArray(property.sourceIds) &&
    property.sourceIds.length === 2 &&
    property.sourceIds.every((sourceId) => sourceIds.has(sourceId)) &&
    typeof property.canonicalAddress === "string" &&
    property.canonicalAddress.length >= 8 &&
    /^0\d{2} \d{9}$/.test(property.apn) &&
    property.historicalRenterHousingClassification === "RENTER_HOUSING" &&
    validDate(property.historicalRenterHousingAsOf) &&
    Number.isInteger(property.affordableUnitCount) &&
    property.affordableUnitCount > 0 &&
    Array.isArray(property.provenance) &&
    property.provenance.length === property.sourceIds.length &&
    property.provenance.every(
      (entry) =>
        hasExactKeys(entry, provenanceKeys) &&
        propertySourceIds.has(entry.sourceId) &&
        typeof entry.sourceRecordRef === "string" &&
        entry.sourceRecordRef.length > 0 &&
        validDate(entry.sourceUpdatedAt) &&
        validDate(entry.retrievedAt)
    ) &&
    provenanceSourceIds.size === propertySourceIds.size &&
    [...propertySourceIds].every((sourceId) =>
      provenanceSourceIds.has(sourceId)
    ) &&
    typeof property.approvedByRole === "string" &&
    property.approvedByRole.length > 0 &&
    validDate(property.approvedAt) &&
    typeof property.qualitySampleRef === "string" &&
    property.qualitySampleRef.length > 0
  );
}

export function evaluatePilotDataReview(dataReview, pilotData) {
  if (
    !hasExactKeys(dataReview, dataReviewKeys) ||
    dataReview.schemaVersion !== 1 ||
    dataReview.manifestFile !== "config/pilot-data-manifest.json" ||
    !/^pilot-data-review-\d{4}-\d{2}-\d{2}$/.test(dataReview.reviewId) ||
    dataReview.sampleMethod !== "FULL_COHORT" ||
    !Array.isArray(pilotData?.properties) ||
    dataReview.manifestSha256 !== pilotDataFingerprint(pilotData) ||
    !Array.isArray(dataReview.samplePropertyIds) ||
    !Array.isArray(dataReview.records) ||
    !hasExactKeys(dataReview.review, dataReviewDecisionKeys)
  ) {
    return { accepted: false, valid: false };
  }

  const expectedIds = pilotData.properties
    .map((property) => property.propertyId)
    .sort();
  if (
    JSON.stringify([...dataReview.samplePropertyIds].sort()) !==
      JSON.stringify(expectedIds) ||
    dataReview.samplePropertyIds.length !==
      new Set(dataReview.samplePropertyIds).size ||
    dataReview.records.length !== expectedIds.length
  ) {
    return { accepted: false, valid: false };
  }

  const properties = new Map(
    pilotData.properties.map((property) => [property.propertyId, property])
  );
  const recordsValid = dataReview.records.every((record) => {
    const property = properties.get(record?.propertyId);
    return (
      hasExactKeys(record, dataReviewRecordKeys) &&
      property !== undefined &&
      hasExactKeys(record.checks, dataReviewCheckKeys) &&
      Object.values(record.checks).every(
        (value) => value === null || typeof value === "boolean"
      ) &&
      ["PENDING", "PASS", "FAIL"].includes(record.result) &&
      Array.isArray(record.issueRefs) &&
      record.issueRefs.every(
        (issueRef) =>
          typeof issueRef === "string" && /^DQ-\d{3,}$/.test(issueRef)
      ) &&
      Array.isArray(record.sourceIds) &&
      JSON.stringify([...record.sourceIds].sort()) ===
        JSON.stringify([...property.sourceIds].sort())
    );
  });
  if (
    !recordsValid ||
    dataReview.records.map((record) => record.propertyId).length !==
      new Set(dataReview.records.map((record) => record.propertyId)).size
  ) {
    return { accepted: false, valid: false };
  }

  const review = dataReview.review;
  const pending =
    review.status === "PENDING" &&
    review.reviewerCode === null &&
    review.reviewerRole === "Data Steward" &&
    review.independentFromPreparation === null &&
    review.reviewedAt === null &&
    review.criticalFailures === null &&
    review.nonCriticalFailures === null &&
    dataReview.records.every(
      (record) =>
        record.result === "PENDING" &&
        record.issueRefs.length === 0 &&
        Object.values(record.checks).every((value) => value === null)
    );
  const accepted =
    review.status === "ACCEPTED" &&
    typeof review.reviewerCode === "string" &&
    /^DS-[A-Z0-9-]{3,20}$/.test(review.reviewerCode) &&
    review.reviewerRole === "Data Steward" &&
    review.independentFromPreparation === true &&
    validDate(review.reviewedAt) &&
    review.criticalFailures === 0 &&
    review.nonCriticalFailures === 0 &&
    dataReview.records.every(
      (record) =>
        record.result === "PASS" &&
        record.issueRefs.length === 0 &&
        Object.values(record.checks).every((value) => value === true)
    );
  const rejected =
    review.status === "REJECTED" &&
    typeof review.reviewerCode === "string" &&
    /^DS-[A-Z0-9-]{3,20}$/.test(review.reviewerCode) &&
    review.reviewerRole === "Data Steward" &&
    review.independentFromPreparation === true &&
    validDate(review.reviewedAt) &&
    Number.isInteger(review.criticalFailures) &&
    review.criticalFailures >= 0 &&
    Number.isInteger(review.nonCriticalFailures) &&
    review.nonCriticalFailures >= 0 &&
    review.criticalFailures + review.nonCriticalFailures > 0 &&
    dataReview.records.some(
      (record) => record.result === "FAIL" && record.issueRefs.length > 0
    );

  return {
    accepted,
    valid: pending || accepted || rejected
  };
}

export function evaluateHumanApprovals(
  approvalSet,
  actualArtifactHashes,
  dataReviewAccepted
) {
  if (
    !hasExactKeys(approvalSet, humanApprovalSetKeys) ||
    approvalSet.schemaVersion !== 1 ||
    !/^pilot-human-approvals-\d{4}-\d{2}-\d{2}$/.test(
      approvalSet.approvalSetId
    ) ||
    !Array.isArray(approvalSet.artifacts) ||
    !Array.isArray(approvalSet.approvals) ||
    approvalSet.artifacts.length !== requiredApprovalArtifacts.length ||
    approvalSet.approvals.length !== approvalRoles.length
  ) {
    return { approvedByRole: {}, valid: false };
  }

  const artifactPaths = approvalSet.artifacts.map((artifact) => artifact?.path);
  const artifactRecordsValid =
    new Set(artifactPaths).size === artifactPaths.length &&
    JSON.stringify([...artifactPaths].sort()) ===
      JSON.stringify(requiredApprovalArtifacts) &&
    approvalSet.artifacts.every(
      (artifact) =>
        hasExactKeys(artifact, humanApprovalArtifactKeys) &&
        requiredApprovalArtifacts.includes(artifact.path) &&
        /^[a-f0-9]{64}$/.test(artifact.sha256) &&
        actualArtifactHashes?.[artifact.path] === artifact.sha256
    );
  if (!artifactRecordsValid) {
    return { approvedByRole: {}, valid: false };
  }

  const approvalRoleValues = approvalSet.approvals.map(
    (approval) => approval?.role
  );
  if (
    new Set(approvalRoleValues).size !== approvalRoleValues.length ||
    JSON.stringify([...approvalRoleValues].sort()) !==
      JSON.stringify([...approvalRoles].sort())
  ) {
    return { approvedByRole: {}, valid: false };
  }

  const approvedByRole = {};
  const approvalsValid = approvalSet.approvals.every((approval) => {
    if (
      !hasExactKeys(approval, humanApprovalKeys) ||
      !approvalRoles.includes(approval.role) ||
      !Array.isArray(approval.artifactPaths) ||
      JSON.stringify([...approval.artifactPaths].sort()) !==
        JSON.stringify([...approvalArtifactsByRole[approval.role]].sort()) ||
      new Set(approval.artifactPaths).size !== approval.artifactPaths.length ||
      !Array.isArray(approval.issueRefs) ||
      !approval.issueRefs.every(
        (issueRef) =>
          typeof issueRef === "string" && /^APR-\d{3,}$/.test(issueRef)
      )
    ) {
      return false;
    }

    const pending =
      approval.decision === "PENDING" &&
      approval.reviewerCode === null &&
      approval.decidedAt === null &&
      approval.evidenceRecordSha256 === null &&
      approval.issueRefs.length === 0;
    const decided =
      ["APPROVED", "HOLD", "REJECTED"].includes(approval.decision) &&
      typeof approval.reviewerCode === "string" &&
      new RegExp(
        `^${approvalReviewerPrefixes[approval.role]}-[A-Z0-9-]{3,20}$`
      ).test(approval.reviewerCode) &&
      validDate(approval.decidedAt) &&
      /^[a-f0-9]{64}$/.test(approval.evidenceRecordSha256) &&
      (approval.decision === "APPROVED"
        ? approval.issueRefs.length === 0
        : approval.issueRefs.length > 0);
    const approved =
      decided &&
      approval.decision === "APPROVED" &&
      (approval.role !== "DATA_STEWARD" || dataReviewAccepted);
    approvedByRole[approval.role] = approved;
    return (
      pending ||
      (decided &&
        !(
          approval.role === "DATA_STEWARD" &&
          approval.decision === "APPROVED" &&
          !dataReviewAccepted
        ))
    );
  });

  return {
    approvedByRole: approvalsValid ? approvedByRole : {},
    valid: approvalsValid
  };
}

export function evaluateProductionEvidence(
  evidenceSet,
  expectedTargetFingerprints
) {
  if (
    !hasExactKeys(evidenceSet, productionEvidenceKeys) ||
    evidenceSet.schemaVersion !== 1 ||
    !/^pilot-production-evidence-\d{4}-\d{2}-\d{2}$/.test(
      evidenceSet.evidenceSetId
    ) ||
    !hasExactKeys(evidenceSet.target, productionTargetKeys) ||
    evidenceSet.target.environment !== "PRODUCTION" ||
    evidenceSet.target.migrationSetSha256 !==
      expectedTargetFingerprints?.migrationSetSha256 ||
    evidenceSet.target.pilotDataSha256 !==
      expectedTargetFingerprints?.pilotDataSha256 ||
    !Array.isArray(evidenceSet.controls) ||
    evidenceSet.controls.length !== productionControlNames.length
  ) {
    return { passedByControl: {}, valid: false };
  }

  const controlNames = evidenceSet.controls.map((record) => record?.control);
  if (
    new Set(controlNames).size !== controlNames.length ||
    JSON.stringify([...controlNames].sort()) !==
      JSON.stringify([...productionControlNames].sort())
  ) {
    return { passedByControl: {}, valid: false };
  }

  const anyExecuted = evidenceSet.controls.some(
    (record) => record?.status !== "PENDING"
  );
  const target = evidenceSet.target;
  const targetValid = anyExecuted
    ? /^[a-f0-9]{64}$/.test(target.applicationBuildSha256) &&
      /^DEP-[A-Z0-9-]{6,40}$/.test(target.deploymentId) &&
      /^[a-f0-9]{40}$|^[a-f0-9]{64}$/.test(target.releaseCommitSha)
    : target.applicationBuildSha256 === null &&
      target.deploymentId === null &&
      target.releaseCommitSha === null;
  if (!targetValid) {
    return { passedByControl: {}, valid: false };
  }

  const passedByControl = {};
  const controlsValid = evidenceSet.controls.every((record) => {
    if (
      !hasExactKeys(record, productionControlKeys) ||
      !productionControlNames.includes(record.control) ||
      !Array.isArray(record.issueRefs) ||
      !record.issueRefs.every(
        (issueRef) =>
          typeof issueRef === "string" && /^PRD-\d{3,}$/.test(issueRef)
      )
    ) {
      return false;
    }

    const pending =
      record.status === "PENDING" &&
      record.operatorCode === null &&
      record.reviewerCode === null &&
      record.performedAt === null &&
      record.evidenceRecordSha256 === null &&
      record.independentFromOperator === null &&
      record.issueRefs.length === 0;
    const executed =
      ["PASSED", "FAILED"].includes(record.status) &&
      typeof record.operatorCode === "string" &&
      /^OP-[A-Z0-9-]{3,20}$/.test(record.operatorCode) &&
      typeof record.reviewerCode === "string" &&
      new RegExp(
        `^${productionControls[record.control].reviewerPrefix}-[A-Z0-9-]{3,20}$`
      ).test(record.reviewerCode) &&
      record.operatorCode !== record.reviewerCode &&
      record.independentFromOperator === true &&
      validDate(record.performedAt) &&
      /^[a-f0-9]{64}$/.test(record.evidenceRecordSha256) &&
      (record.status === "PASSED"
        ? record.issueRefs.length === 0
        : record.issueRefs.length > 0);
    passedByControl[record.control] = executed && record.status === "PASSED";
    return pending || executed;
  });

  return {
    passedByControl: controlsValid ? passedByControl : {},
    valid: controlsValid
  };
}

function add(blockers, condition, code, message) {
  if (!condition) blockers.push({ code, message });
}

export function evaluatePilotRelease(
  manifest,
  evidence,
  pilotData,
  dataReview,
  humanApprovals,
  approvalArtifactHashes,
  productionEvidence,
  productionTargetFingerprints
) {
  const blockers = [];
  const safetyViolations = [];

  add(
    safetyViolations,
    manifest.schemaVersion === 1,
    "MANIFEST_VERSION",
    "The release manifest must use schema version 1."
  );
  add(
    safetyViolations,
    manifest.geography?.city === "Berkeley" &&
      manifest.geography?.expansionEnabled === false,
    "GEOGRAPHY_SCOPE",
    "The pilot must remain limited to Berkeley and must not enable expansion."
  );
  add(
    safetyViolations,
    manifest.propertyScope?.accessMode === "INVITE_ONLY",
    "PILOT_ACCESS_MODE",
    "The ten-property pilot must remain invite-only."
  );

  const sourceIds = new Set(
    Array.isArray(pilotData?.sources)
      ? pilotData.sources.map((source) => source.sourceId)
      : []
  );
  const pilotDataValid =
    pilotData?.schemaVersion === 1 &&
    Array.isArray(pilotData.sources) &&
    pilotData.sources.every(validateSource) &&
    Array.isArray(pilotData.properties) &&
    pilotData.properties.every((property) =>
      validateProperty(property, sourceIds, manifest.geography?.areas ?? [])
    );
  add(
    safetyViolations,
    pilotDataValid,
    "PILOT_DATA_SCHEMA",
    "Pilot data must use the versioned source/property approval manifest without unknown fields."
  );
  add(
    safetyViolations,
    manifest.data?.manifestFile === "config/pilot-data-manifest.json",
    "PILOT_DATA_FILE",
    "The release manifest must use the governed pilot data manifest."
  );
  add(
    safetyViolations,
    manifest.data?.qualityReviewFile === "config/pilot-data-review.json",
    "PILOT_DATA_REVIEW_FILE",
    "The release manifest must use the governed independent data-quality review."
  );
  add(
    safetyViolations,
    manifest.humanApprovalFile === "config/pilot-human-approvals.json",
    "HUMAN_APPROVAL_FILE",
    "The release manifest must use the governed human-approval record."
  );
  add(
    safetyViolations,
    manifest.productionEvidenceFile === "config/pilot-production-evidence.json",
    "PRODUCTION_EVIDENCE_FILE",
    "The release manifest must use the governed production-evidence record."
  );
  const dataReviewResult = evaluatePilotDataReview(dataReview, pilotData);
  add(
    safetyViolations,
    dataReviewResult.valid,
    "PILOT_DATA_REVIEW_SCHEMA",
    "The data-quality review must cover the exact manifest fingerprint and full cohort without unknown fields."
  );
  const approvedSources = pilotDataValid ? pilotData.sources : [];
  const approvedProperties = pilotDataValid ? pilotData.properties : [];
  if (manifest.data?.realDataEnabled) {
    add(
      safetyViolations,
      approvedSources.length > 0 && approvedProperties.length > 0,
      "UNAPPROVED_REAL_DATA",
      "Real data requires governed, exactly approved source and property records."
    );
  }

  const monetization = manifest.monetization ?? {};
  const evidenceValid =
    evidence?.schemaVersion === 1 &&
    Array.isArray(evidence.sessions) &&
    evidence.sessions.every(validateSession) &&
    Array.isArray(evidence.reservationsOrPurchases) &&
    evidence.reservationsOrPurchases.every(validateTransaction) &&
    validateDecision(evidence.productDecision);
  add(
    safetyViolations,
    evidenceValid,
    "MONETIZATION_EVIDENCE_SCHEMA",
    "Monetization evidence must use the privacy-minimized versioned ledger schema."
  );
  add(
    safetyViolations,
    monetization.evidenceFile === "research/monetization/evidence.json",
    "MONETIZATION_EVIDENCE_FILE",
    "The release manifest must use the governed monetization evidence ledger."
  );
  const qualifiedSessions = evidenceValid
    ? evidence.sessions.filter((session) => session.qualified).length
    : 0;
  const reservationOrPurchaseEvidence = evidenceValid
    ? evidence.reservationsOrPurchases.filter(
        (record) => record.status === "ACTIVE"
      ).length
    : 0;
  const explicitProductDecision =
    evidenceValid && evidence.productDecision?.status === "ACCEPTED";
  for (const [field, message] of [
    ["publicEvidenceFree", "All public evidence must remain free."],
    ["correctionsFree", "Corrections and disputes must remain free."],
    ["tenantResourcesFree", "Tenant resources must remain free."]
  ]) {
    add(safetyViolations, monetization[field] === true, field, message);
  }
  for (const [field, message] of [
    ["landlordInfluenceEnabled", "Landlord influence is prohibited."],
    ["personalizedPricingEnabled", "Personalized pricing is prohibited."],
    ["recurringAutoRenewalEnabled", "Recurring auto-renewal is prohibited."],
    ["dataSalesEnabled", "User-data sales are prohibited."]
  ]) {
    add(safetyViolations, monetization[field] === false, field, message);
  }

  if (monetization.paymentsEnabled) {
    add(
      safetyViolations,
      monetization.mode === "PAID_ONE_TIME" &&
        monetization.t27Status === "COMPLETE" &&
        explicitProductDecision &&
        qualifiedSessions >= 10 &&
        reservationOrPurchaseEvidence > 0,
      "UNVALIDATED_PAYMENTS",
      "One-time payments require completed T27 research, real reservation/purchase evidence, and an explicit product decision."
    );
  } else {
    add(
      safetyViolations,
      monetization.mode === "FREE_ONLY",
      "FREE_ONLY_MODE",
      "A payment-disabled pilot must declare FREE_ONLY mode."
    );
  }

  add(
    blockers,
    approvedProperties.length >= manifest.propertyScope?.minimumMvpProperties,
    "PROPERTY_SCOPE",
    `At least ${manifest.propertyScope?.minimumMvpProperties ?? "the configured minimum"} approved Berkeley properties are required for this pilot.`
  );
  add(
    blockers,
    manifest.data?.realDataEnabled === true &&
      approvedSources.length > 0 &&
      approvedProperties.length > 0,
    "APPROVED_DATA",
    "No real source is approved or enabled."
  );
  add(
    blockers,
    dataReviewResult.accepted,
    "DATA_QUALITY_REVIEW",
    "Independent full-cohort Data Steward review is still required."
  );
  const humanApprovalResult = evaluateHumanApprovals(
    humanApprovals,
    approvalArtifactHashes,
    dataReviewResult.accepted
  );
  add(
    safetyViolations,
    humanApprovalResult.valid,
    "HUMAN_APPROVAL_SCHEMA",
    "Human approvals must cover the exact current review artifacts without unknown or unsupported fields."
  );

  for (const [role, label] of Object.entries({
    CALIFORNIA_COUNSEL: "California counsel",
    PRIVACY_LEAD: "Privacy Lead",
    TRUST_OPERATIONS: "Trust Operations",
    DATA_STEWARD: "Data Steward",
    PRODUCT_OWNER: "Product Owner",
    PRODUCTION_SECURITY: "Production Security",
    SUPPORT_OWNER: "named pilot support owner"
  })) {
    add(
      blockers,
      humanApprovalResult.approvedByRole[role] === true,
      `APPROVAL_${role}`,
      `Approval is still required from ${label}.`
    );
  }

  const productionEvidenceResult = evaluateProductionEvidence(
    productionEvidence,
    productionTargetFingerprints
  );
  add(
    safetyViolations,
    productionEvidenceResult.valid,
    "PRODUCTION_EVIDENCE_SCHEMA",
    "Production evidence must cover the exact data and migration set with independently reviewed, privacy-minimized run records."
  );
  for (const [control, definition] of Object.entries(productionControls)) {
    add(
      blockers,
      productionEvidenceResult.passedByControl[control] === true,
      `PRODUCTION_${control}`,
      `Production readiness still requires ${definition.label}.`
    );
  }

  const launchReady =
    safetyViolations.length === 0 &&
    blockers.length === 0 &&
    manifest.decision === "READY";

  if (manifest.decision === "READY" && !launchReady) {
    safetyViolations.push({
      code: "FALSE_READY_DECLARATION",
      message: "The manifest declares READY while launch blockers remain."
    });
  }

  return {
    blockers,
    dataEvidence: {
      approvedProperties: approvedProperties.length,
      approvedSources: approvedSources.length,
      qualityReviewAccepted: dataReviewResult.accepted
    },
    humanApprovalEvidence: {
      approvedRoles: Object.values(humanApprovalResult.approvedByRole).filter(
        Boolean
      ).length,
      artifactSetValid: humanApprovalResult.valid,
      requiredRoles: approvalRoles.length
    },
    launchReady,
    monetizationEvidence: {
      explicitProductDecision,
      qualifiedSessions,
      reservationOrPurchaseEvidence
    },
    productionEvidence: {
      evidenceSetValid: productionEvidenceResult.valid,
      passedControls: Object.values(
        productionEvidenceResult.passedByControl
      ).filter(Boolean).length,
      requiredControls: productionControlNames.length
    },
    safetyValid: safetyViolations.length === 0,
    safetyViolations
  };
}

export async function loadPilotRelease(path = manifestPath) {
  return JSON.parse(await readFile(path, "utf8"));
}

export async function loadMonetizationEvidence(path = evidencePath) {
  return JSON.parse(await readFile(path, "utf8"));
}

export async function loadPilotDataManifest(path = dataManifestPath) {
  return JSON.parse(await readFile(path, "utf8"));
}

export async function loadPilotDataReview(path = dataReviewPath) {
  return JSON.parse(await readFile(path, "utf8"));
}

export async function loadHumanApprovals(path = humanApprovalsPath) {
  return JSON.parse(await readFile(path, "utf8"));
}

export async function loadApprovalArtifactHashes(
  paths = requiredApprovalArtifacts
) {
  return Object.fromEntries(
    await Promise.all(
      paths.map(async (path) => {
        const contents = await readFile(
          new URL(`../${path}`, import.meta.url),
          "utf8"
        );
        return [path, sha256(contents)];
      })
    )
  );
}

export async function loadProductionEvidence(path = productionEvidencePath) {
  return JSON.parse(await readFile(path, "utf8"));
}

export async function loadMigrationSetFingerprint() {
  const migrationsRoot = new URL(
    "../packages/db/prisma/migrations/",
    import.meta.url
  );
  const directories = (await readdir(migrationsRoot, { withFileTypes: true }))
    .filter((entry) => entry.isDirectory())
    .map((entry) => entry.name)
    .sort();
  const migrations = await Promise.all(
    directories.map(async (directory) => {
      const path = `${directory}/migration.sql`;
      const contents = await readFile(new URL(path, migrationsRoot), "utf8");
      return { path, sha256: sha256(contents) };
    })
  );
  return sha256(canonicalJson(migrations));
}

export async function loadProductionTargetFingerprints(pilotData) {
  return {
    migrationSetSha256: await loadMigrationSetFingerprint(),
    pilotDataSha256: pilotDataFingerprint(pilotData)
  };
}

async function main() {
  const manifest = await loadPilotRelease();
  const evidence = await loadMonetizationEvidence();
  const pilotData = await loadPilotDataManifest();
  const dataReview = await loadPilotDataReview();
  const humanApprovals = await loadHumanApprovals();
  const approvalArtifactHashes = await loadApprovalArtifactHashes();
  const productionEvidence = await loadProductionEvidence();
  const productionTargetFingerprints =
    await loadProductionTargetFingerprints(pilotData);
  const result = evaluatePilotRelease(
    manifest,
    evidence,
    pilotData,
    dataReview,
    humanApprovals,
    approvalArtifactHashes,
    productionEvidence,
    productionTargetFingerprints
  );
  const report = {
    decision: manifest.decision,
    ...result
  };
  process.stdout.write(`${JSON.stringify(report, null, 2)}\n`);

  if (!result.safetyValid || process.argv.includes("--require-ready")) {
    if (!result.safetyValid || !result.launchReady) process.exitCode = 1;
  }
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  await main();
}
