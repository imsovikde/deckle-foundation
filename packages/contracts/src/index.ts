/**
 * @anneal/contracts — the single validation source of truth for BOTH sides
 * of every API call (PRD AR-06, TRD 12.1). A field typed once is typed
 * everywhere. Never duplicate a schema in an app package.
 */
export * from "./habit.js";
export * from "./study.js";

export const API_VERSION = "v1" as const;
