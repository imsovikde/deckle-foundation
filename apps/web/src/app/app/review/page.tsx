"use client";

import { ReviewSession } from "@/components/ReviewSession";

export default function AppReviewPage() {
  return <ReviewSession title="Library" backHref="/app" filter={() => true} />;
}
