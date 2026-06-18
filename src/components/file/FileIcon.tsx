import {
  Folder,
  File as FileIcon,
  FileText,
  Image as ImageIcon,
  Film,
  FileCode2,
  FileArchive,
  FileAudio,
  FileSpreadsheet,
  FileType2,
} from "lucide-react";
import { cn } from "@/lib/utils";
import type { PreviewKind } from "@shared/types";

interface FileIconProps {
  mimeType: string;
  name: string;
  isFolder?: boolean;
  className?: string;
}

export function iconFor(name: string, mimeType: string) {
  const ext = name.split(".").pop()?.toLowerCase() ?? "";
  const mt = (mimeType || "").toLowerCase();
  if (mt.startsWith("image/") || ["png", "jpg", "jpeg", "gif", "webp", "bmp", "svg", "avif"].includes(ext))
    return { Icon: ImageIcon, color: "text-azure" };
  if (mt.startsWith("video/") || ["mp4", "webm", "mov", "mkv", "ogv"].includes(ext))
    return { Icon: Film, color: "text-coral" };
  if (mt.startsWith("audio/") || ["mp3", "wav", "flac", "aac", "ogg", "m4a"].includes(ext))
    return { Icon: FileAudio, color: "text-jade" };
  if (mt === "application/pdf" || ext === "pdf")
    return { Icon: FileText, color: "text-coral" };
  if (["zip", "rar", "7z", "tar", "gz", "bz2"].includes(ext))
    return { Icon: FileArchive, color: "text-gold" };
  if (["xls", "xlsx", "csv"].includes(ext))
    return { Icon: FileSpreadsheet, color: "text-jade" };
  if (["doc", "docx", "txt", "md", "rtf"].includes(ext))
    return { Icon: FileText, color: "text-azure" };
  if (
    ["js", "ts", "jsx", "tsx", "py", "java", "c", "cpp", "go", "rs", "rb", "php", "sh", "json", "yml", "yaml", "html", "css"].includes(ext)
  )
    return { Icon: FileCode2, color: "text-gold" };
  return { Icon: FileType2, color: "text-vault-muted" };
}

export function previewKindFor(name: string, mimeType: string): PreviewKind {
  const ext = name.split(".").pop()?.toLowerCase() ?? "";
  const mt = (mimeType || "").toLowerCase();
  if (mt.startsWith("image/") || ["png", "jpg", "jpeg", "gif", "webp", "bmp", "svg", "avif"].includes(ext))
    return "image";
  if (mt === "application/pdf" || ext === "pdf") return "pdf";
  if (mt.startsWith("video/") || ["mp4", "webm", "mov", "mkv", "ogv"].includes(ext)) return "video";
  return "download";
}

export default function FileIconComponent({ mimeType, name, isFolder, className }: FileIconProps) {
  if (isFolder) return <Folder className={cn("h-5 w-5 text-gold", className)} />;
  const { Icon, color } = iconFor(name, mimeType);
  return <Icon className={cn("h-5 w-5", color, className)} />;
}
