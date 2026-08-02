"use client";

import { use } from "react";
import { DeckView } from "@/components/DeckView";

export default function AppDeckPage({ params }: { params: Promise<{ deckId: string }> }) {
  const { deckId } = use(params);
  return <DeckView deckId={deckId} basePath="/app" />;
}
