export const dynamic = "force-dynamic";

// Deploy-target smoke test. Confirms the same build runs on both Vercel and
// the Cloudflare Workers runtime.
export function GET() {
  return Response.json({
    status: "ok",
    target: process.env.DEPLOY_TARGET ?? "unknown",
    time: new Date().toISOString(),
  });
}
