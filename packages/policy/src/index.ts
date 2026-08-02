/**
 * `@anneal/policy` — the authorization choke point and its types.
 *
 * SHIPPED TO CLIENTS FOR INTERFACE PREDICTION ONLY (TRD AZ-10). The frontend
 * may call `authorize` to decide whether to draw a control; that is a usability
 * hint and nothing more. The server re-evaluates every decision and is the only
 * authority. Never write code that assumes "the client already checked."
 *
 * The package holds no server-only state, which is what makes shipping it safe.
 */
export * from "./actor.js";
export * from "./authorize.js";

export const POLICY_VERSION = 1 as const;
