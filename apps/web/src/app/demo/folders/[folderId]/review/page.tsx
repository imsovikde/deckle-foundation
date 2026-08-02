"use client";

import { use, useMemo } from "react";
import { ReviewSession } from "@/components/ReviewSession";
import { useLibrary } from "@/lib/store";

export default function DemoFolderReviewPage({
  params,
}: {
  params: Promise<{ folderId: string }>;
}) {
  const { folderId } = use(params);
  const db = useLibrary(true);

  const deckIds = useMemo(() => {
    const folderIds = new Set([
      folderId,
      ...db.folders.filter((f) => f.parentId === folderId).map((f) => f.id),
    ]);
    return new Set(
      db.decks.filter((d) => d.folderId && folderIds.has(d.folderId)).map((d) => d.id),
    );
  }, [db.folders, db.decks, folderId]);

  return (
    <ReviewSession
      title="Folder"
      backHref={`/demo/folders/${folderId}`}
      filter={(c) => deckIds.has(c.deckId)}
      demo
    />
  );
}
