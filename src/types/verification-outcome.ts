import { FailedUser } from "./failed-user";
import { ProcessedUser } from "./processed-user";

export type VerificationStatus = "passed" | "failed" | "skipped";

export interface PassedVerification {
  status: "passed";
  user: ProcessedUser;
  deleted: boolean;
}

export interface FailedVerification {
  status: "failed";
  user: FailedUser;
  deleted: boolean;
}

export interface SkippedVerification {
  status: "skipped";
  user: ProcessedUser;
  deleted: boolean;
}

export type VerificationOutcome =
  | PassedVerification
  | FailedVerification
  | SkippedVerification;
