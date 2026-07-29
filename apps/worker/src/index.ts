/**
 * @anneal/worker — background jobs (purge, export, FSRS parameter fitting).
 *
 * Deployed separately with its OWN credentials and narrower database grants
 * than apps/api (TRD 4.4). Job payloads carry identifiers only, never user
 * content (TRD 4.5).
 *
 * Nothing is implemented yet.
 */
export {};
