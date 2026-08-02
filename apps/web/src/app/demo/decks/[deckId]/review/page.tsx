"use client";

import { use } from "react";
import { ReviewSession } from "@/components/ReviewSession";

export default function DemoDeckReviewPage({ params }: { params: Promise<{ deckId: string }> }) {
  const { deckId } = use(params);
  return (
    <ReviewSession
      title="Deck"
      backHref={`/demo/decks/${deckId}`}
      filter={(c) => c.deckId === deckId}
      demo
    />
  );
}
