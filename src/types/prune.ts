export interface PruneSummary {
  /** Number of members that matched the prune criteria. */
  total: number;
  /** Number of members that were successfully kicked. */
  kicked: number;
  /** Number of members that could not be kicked. */
  failed: number;
}
