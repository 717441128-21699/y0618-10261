import { AnimatePresence, motion } from "framer-motion";
import { X, Download, Eye, Maximize2 } from "lucide-react";
import { api } from "@/lib/api";
import { formatBytes, formatDateTime } from "@/lib/format";
import { previewKindFor } from "@/components/file/FileIcon";
import type { ChildItem } from "@/lib/types";

interface Props {
  file: ChildItem | null;
  onClose: () => void;
}

export default function PreviewModal({ file, onClose }: Props) {
  const open = !!file;
  const kind = file ? previewKindFor(file.name, file.mimeType) : "download";
  const previewUrl = file ? api.files.previewUrl(file.id) : "";
  const downloadUrl = file ? api.files.downloadUrl(file.id) : "";

  return (
    <AnimatePresence>
      {open && file && (
        <motion.div
          className="fixed inset-0 z-[95] flex flex-col bg-black/85 backdrop-blur-md"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
        >
          <div className="flex items-center justify-between gap-3 border-b border-white/10 px-5 py-3">
            <div className="flex min-w-0 items-center gap-3">
              <Eye className="h-4 w-4 shrink-0 text-gold" />
              <div className="min-w-0">
                <div className="truncate text-sm font-medium text-vault-text">{file.name}</div>
                <div className="flex items-center gap-2 text-[11px] text-vault-faint">
                  <span>{formatBytes(file.size)}</span>
                  <span>·</span>
                  <span>{file.mimeType || "未知类型"}</span>
                  <span>·</span>
                  <span>{formatDateTime(file.createdAt)}</span>
                </div>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <a
                href={downloadUrl}
                download={file.name}
                className="btn-ghost h-9 px-3 text-[13px]"
              >
                <Download className="h-4 w-4" />
                下载
              </a>
              <a
                href={previewUrl}
                target="_blank"
                rel="noreferrer"
                className="btn-ghost h-9 w-9 p-0"
                title="新窗口打开"
              >
                <Maximize2 className="h-4 w-4" />
              </a>
              <button onClick={onClose} className="btn-subtle h-9 w-9 p-0">
                <X className="h-5 w-5" />
              </button>
            </div>
          </div>

          <div className="relative flex-1 overflow-hidden">
            {kind === "image" && (
              <div className="flex h-full items-center justify-center p-6">
                <img
                  src={previewUrl}
                  alt={file.name}
                  className="max-h-full max-w-full rounded-lg object-contain shadow-panel"
                />
              </div>
            )}
            {kind === "video" && (
              <div className="flex h-full items-center justify-center bg-black p-4">
                <video
                  src={previewUrl}
                  controls
                  autoPlay
                  className="max-h-full max-w-full rounded-lg"
                >
                  您的浏览器不支持视频预览。
                </video>
              </div>
            )}
            {kind === "pdf" && (
              <iframe
                src={previewUrl}
                title={file.name}
                className="h-full w-full bg-white"
              />
            )}
            {kind === "download" && (
              <div className="flex h-full flex-col items-center justify-center gap-4 p-8 text-center">
                <div className="grid h-20 w-20 place-items-center rounded-2xl border border-vault-border bg-vault-surface text-vault-muted">
                  <Download className="h-9 w-9" />
                </div>
                <div>
                  <div className="text-sm font-medium text-vault-text">该格式暂不支持在线预览</div>
                  <div className="mt-1 text-[12px] text-vault-faint">
                    可直接下载到本地查看
                  </div>
                </div>
                <a
                  href={downloadUrl}
                  download={file.name}
                  className="btn-gold h-10 px-5"
                >
                  <Download className="h-4 w-4" />
                  下载文件
                </a>
              </div>
            )}
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
