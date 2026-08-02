"use client";

import { ReviewSession } from "@/components/ReviewSession";

export default function DemoReviewPage() {
  return <ReviewSession title="Library" backHref="/demo" filter={() => true} demo />;
}
