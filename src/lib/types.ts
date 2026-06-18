import type { ItemType, PreviewKind } from "@shared/types";

export interface ChildItem {
  id: string;
  name: string;
  type: ItemType;
  size: number;
  mimeType: string;
  md5: string;
  createdAt: string;
  updatedAt: string;
}

export type UploadStatus =
  | "hashing"
  | "checking"
  | "uploading"
  | "merging"
  | "done"
  | "error"
  | "paused";

export interface UploadTask {
  id: string;
  file: File;
  parentId: string | null;
  md5: string;
  totalChunks: number;
  chunkSize: number;
  uploaded: number[];
  status: UploadStatus;
  progress: number;
  message: string;
  fileId?: string;
  instant?: boolean;
  error?: string;
  startedAt: number;
  finishedAt?: number;
}

export function previewKindOf(mimeType: string, name: string): PreviewKind {
  const mt = (mimeType || "").toLowerCase();
  const ext = name.split(".").pop()?.toLowerCase() ?? "";
  if (mt.startsWith("image/") || ["png", "jpg", "jpeg", "gif", "webp", "bmp", "svg", "avif"].includes(ext))
    return "image";
  if (mt === "application/pdf" || ext === "pdf") return "pdf";
  if (mt.startsWith("video/") || ["mp4", "webm", "mov", "mkv", "ogv"].includes(ext)) return "video";
  return "download";
}
