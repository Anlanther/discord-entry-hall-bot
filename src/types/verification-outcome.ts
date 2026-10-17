import { FailedUser } from "./failed-user";
import { ProcessedUser } from "./processed-user";

export type VerificationStatus = "passed" | "failed" | "skipped";

/** A message that met the requirements and had the roles assigned. */
export interface PassedVerification {
  status: "passed";
  user: ProcessedUser;
  deleted: boolean;
}

/** A message that did not meet the requirements or could not be processed. */
export interface FailedVerification {
  status: "failed";
  user: FailedUser;
  deleted: boolean;
}

/** A message that was left untouched (e.g. the user was already verified). */
export interface SkippedVerification {
  status: "skipped";
  user: ProcessedUser;
  deleted: boolean;
}

export type VerificationOutcome =
  | PassedVerification
  | FailedVerification
  | SkippedVerification;
