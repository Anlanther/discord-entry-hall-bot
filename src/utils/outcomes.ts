import {
  FailedUser,
  FailedVerification,
  PassedVerification,
  ProcessedUser,
  ScanSummary,
  VerificationOutcome,
} from "../types";

/** Aggregates verification outcomes into the counts shown in the scan summary. */
export function summarizeOutcomes(
  outcomes: VerificationOutcome[],
): ScanSummary {
  return {
    processed: outcomes.filter((o) => o.status === "passed").length,
    failed: outcomes.filter((o) => o.status === "failed").length,
    skipped: outcomes.filter((o) => o.status === "skipped").length,
    deleted: outcomes.filter((o) => o.deleted).length,
  };
}

export function getPassedUsers(
  outcomes: VerificationOutcome[],
): ProcessedUser[] {
  return outcomes
    .filter((o): o is PassedVerification => o.status === "passed")
    .map((o) => o.user);
}

export function getFailedUsers(outcomes: VerificationOutcome[]): FailedUser[] {
  return outcomes
    .filter((o): o is FailedVerification => o.status === "failed")
    .map((o) => o.user);
}
