"use client";

import { use } from "react";
import { LibraryView } from "@/components/LibraryView";

export default function DemoFolderPage({ params }: { params: Promise<{ folderId: string }> }) {
  const { folderId } = use(params);
  return <LibraryView basePath="/demo" demo folderId={folderId} />;
}
