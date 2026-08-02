"use client";

import { use } from "react";
import { ReviewSession } from "@/components/ReviewSession";

export default function AppDeckReviewPage({ params }: { params: Promise<{ deckId: string }> }) {
  const { deckId } = use(params);
  return (
    <ReviewSession
      title="Deck"
      backHref={`/app/decks/${deckId}`}
      filter={(c) => c.deckId === deckId}
    />
  );
}
