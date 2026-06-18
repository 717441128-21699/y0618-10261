import { useCallback, useEffect, useState } from "react";
import { useParams } from "react-router-dom";
import {
  ShieldCheck,
  Lock,
  Download,
  Eye,
  FileText,
  Image as ImageIcon,
  Film,
  AlertTriangle,
  Link2,
  Clock,
} from "lucide-react";
import { motion } from "framer-motion";
import { api } from "@/lib/api";
import { formatBytes, formatDateTime, relativeTime } from "@/lib/format";
import { toast } from "@/store/toastStore";

type Phase = "loading" | "password" | "ready" | "error";

interface Info {
  fileName: string;
  mimeType: string;
  size: number;
  previewable: boolean;
  expiresAt: string | null;
  accessCount: number;
  passwordRequired: boolean;
}

function previewKind(mimeType: string, name: string): "image" | "pdf" | "video" | "download" {
  const mt = (mimeType || "").toLowerCase();
  const ext = name.split(".").pop()?.toLowerCase() ?? "";
  if (mt.startsWith("image/") || ["png", "jpg", "jpeg", "gif", "webp", "bmp", "svg", "avif"].includes(ext))
    return "image";
  if (mt === "application/pdf" || ext === "pdf") return "pdf";
  if (mt.startsWith("video/") || ["mp4", "webm", "mov", "mkv", "ogv"].includes(ext)) return "video";
  return "download";
}

export default function ShareAccess() {
  const { token } = useParams<{ token: string }>();
  const [phase, setPhase] = useState<Phase>("loading");
  const [info, setInfo] = useState<Info | null>(null);
  const [password, setPassword] = useState("");
  const [mediaUrl, setMediaUrl] = useState<string | null>(null);
  const [error, setError] = useState("");
  const [pwError, setPwError] = useState(false);
  const [verifying, setVerifying] = useState(false);

  const tokenStr = token ?? "";

  const applyInfo = useCallback(
    async (data: Info, pw?: string) => {
      setInfo(data);
      if (!data.previewable) {
        setPhase("ready");
        return;
      }
      // build media URL
      if (!data.passwordRequired || !pw) {
        setMediaUrl(api.shares.previewUrl(tokenStr));
      } else {
        try {
          const res = await fetch(api.shares.previewUrl(tokenStr), {
            headers: { "X-Share-Password": pw },
          });
          if (!res.ok) throw new Error("加载失败");
          const blob = await res.blob();
          setMediaUrl(URL.createObjectURL(blob));
        } catch {
          toast.error("文件内容加载失败");
        }
      }
      setPhase("ready");
    },
    [tokenStr],
  );

  const check = useCallback(
    async (pw?: string) => {
      setVerifying(true);
      try {
        const data = await api.shares.verify(tokenStr, pw);
        if (data.passwordRequired && !data.ok) {
          setPwError(true);
          setPhase("password");
        } else {
          await applyInfo(data, pw);
        }
      } catch (e) {
        setError((e as Error).message);
        setPhase("error");
      } finally {
        setVerifying(false);
      }
    },
    [tokenStr, applyInfo],
  );

  useEffect(() => {
    if (tokenStr) void check();
  }, [tokenStr, check]);

  useEffect(() => {
    return () => {
      if (mediaUrl && mediaUrl.startsWith("blob:")) URL.revokeObjectURL(mediaUrl);
    };
  }, [mediaUrl]);

  const kind = info ? previewKind(info.mimeType, info.fileName) : "download";
  const downloadHref = info
    ? info.passwordRequired && password
      ? undefined
      : api.shares.downloadUrl(tokenStr)
    : undefined;

  const handleDownload = async () => {
    if (!info) return;
    if (!info.passwordRequired || !password) {
      window.location.href = api.shares.downloadUrl(tokenStr);
      return;
    }
    try {
      const res = await fetch(api.shares.downloadUrl(tokenStr), {
        headers: { "X-Share-Password": password },
      });
      if (!res.ok) throw new Error("下载失败");
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = info.fileName;
      a.click();
      URL.revokeObjectURL(url);
    } catch {
      toast.error("下载失败");
    }
  };

  return (
    <div className="min-h-screen w-full">
      <div className="mx-auto flex min-h-screen max-w-3xl flex-col px-5 py-8">
        <div className="mb-6 flex items-center gap-3">
          <div className="grid h-10 w-10 place-items-center rounded-xl bg-gradient-to-br from-gold/90 to-gold-hover/70 text-black shadow-glow">
            <ShieldCheck className="h-5 w-5" strokeWidth={2.4} />
          </div>
          <div>
            <div className="font-display text-[15px] font-semibold tracking-wide text-vault-text">
              Nebula Vault
            </div>
            <div className="text-[11px] text-vault-faint">私有文件云 · 安全分享</div>
          </div>
        </div>

        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          className="vault-panel shadow-panel flex-1 overflow-hidden"
        >
          {phase === "loading" && (
            <div className="flex h-64 items-center justify-center">
              <div className="h-6 w-6 animate-spin-slow rounded-full border-2 border-vault-border border-t-gold" />
            </div>
          )}

          {phase === "error" && (
            <div className="flex h-64 flex-col items-center justify-center gap-3 text-center">
              <AlertTriangle className="h-10 w-10 text-coral" />
              <div className="text-base font-medium text-vault-text">{error || "链接不可用"}</div>
              <div className="text-[12px] text-vault-faint">请联系分享者获取新的链接</div>
            </div>
          )}

          {phase === "password" && (
            <div className="flex flex-col items-center justify-center gap-4 px-8 py-12 text-center">
              <div className="grid h-14 w-14 place-items-center rounded-2xl border border-gold/30 bg-gold/5 text-gold">
                <Lock className="h-6 w-6" />
              </div>
              <div>
                <div className="text-base font-medium text-vault-text">该文件需要提取码</div>
                <div className="mt-1 text-[12px] text-vault-faint">请输入分享者提供的提取码以查看</div>
              </div>
              <div className="w-full max-w-xs">
                <input
                  autoFocus
                  type="text"
                  className="input text-center"
                  placeholder="输入提取码"
                  value={password}
                  onChange={(e) => {
                    setPassword(e.target.value);
                    setPwError(false);
                  }}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" && password) void check(password);
                  }}
                />
                {pwError && <div className="mt-2 text-[12px] text-coral">提取码错误，请重试</div>}
              </div>
              <button
                className="btn-gold h-9 w-full max-w-xs"
                disabled={!password || verifying}
                onClick={() => void check(password)}
              >
                {verifying ? "验证中…" : "确认查看"}
              </button>
            </div>
          )}

          {phase === "ready" && info && (
            <div>
              <div className="flex items-center gap-3 border-b border-vault-border px-5 py-4">
                <div className="grid h-11 w-11 place-items-center rounded-lg border border-vault-border bg-vault-raised text-gold">
                  <FileText className="h-5 w-5" />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="truncate text-[15px] font-medium text-vault-text">{info.fileName}</div>
                  <div className="mt-0.5 flex flex-wrap items-center gap-2 text-[11px] text-vault-faint">
                    <span>{formatBytes(info.size)}</span>
                    <span>·</span>
                    <span className="flex items-center gap-1">
                      <Eye className="h-3 w-3" /> {info.accessCount} 次访问
                    </span>
                    {info.expiresAt && (
                      <>
                        <span>·</span>
                        <span className="flex items-center gap-1 text-azure">
                          <Clock className="h-3 w-3" /> {relativeTime(info.expiresAt)}过期
                        </span>
                      </>
                    )}
                    {info.passwordRequired && (
                      <span className="chip border-gold/40 text-gold">
                        <Lock className="h-3 w-3" /> 提取码保护
                      </span>
                    )}
                  </div>
                </div>
                <button className="btn-gold h-9 px-4" onClick={handleDownload}>
                  <Download className="h-4 w-4" />
                  下载
                </button>
              </div>

              <div className="bg-vault-base/40 p-5">
                {info.previewable && mediaUrl ? (
                  <PreviewArea kind={kind} url={mediaUrl} name={info.fileName} />
                ) : info.previewable ? (
                  <div className="flex h-48 items-center justify-center">
                    <div className="h-5 w-5 animate-spin-slow rounded-full border-2 border-vault-border border-t-gold" />
                  </div>
                ) : (
                  <div className="flex h-48 flex-col items-center justify-center gap-3 text-center">
                    <Download className="h-9 w-9 text-vault-faint" />
                    <div>
                      <div className="text-sm text-vault-text">该格式不支持在线预览</div>
                      <div className="mt-1 text-[12px] text-vault-faint">点击右上角下载按钮保存文件</div>
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}
        </motion.div>

        <div className="mt-4 flex items-center justify-center gap-1.5 text-[11px] text-vault-faint">
          <Link2 className="h-3 w-3" />
          由 Nebula Vault 提供安全分享 · 链接将在过期后自动失效
        </div>
      </div>
    </div>
  );
}

function PreviewArea({
  kind,
  url,
  name,
}: {
  kind: "image" | "pdf" | "video" | "download";
  url: string;
  name: string;
}) {
  if (kind === "image")
    return (
      <div className="flex items-center justify-center">
        <img src={url} alt={name} className="max-h-[60vh] max-w-full rounded-lg shadow-panel" />
      </div>
    );
  if (kind === "video")
    return (
      <div className="flex items-center justify-center bg-black/40">
        <video src={url} controls autoPlay className="max-h-[60vh] max-w-full rounded-lg" />
      </div>
    );
  if (kind === "pdf") return <iframe src={url} title={name} className="h-[70vh] w-full rounded-lg bg-white" />;
  return null;
}
