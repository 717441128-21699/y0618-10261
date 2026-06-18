import { useState } from "react";
import Modal from "@/components/ui/Modal";
import { Share2, Copy, Check, Link2, Lock } from "lucide-react";
import { api } from "@/lib/api";
import { toast } from "@/store/toastStore";
import { useUploadStore } from "@/store/uploadStore";
import { cn } from "@/lib/utils";
import type { Share } from "@shared/types";
import type { ChildItem } from "@/lib/types";

interface Props {
  file: ChildItem | null;
  onClose: () => void;
}

const PRESETS = [
  { label: "1 小时", hours: 1 },
  { label: "24 小时", hours: 24 },
  { label: "7 天", hours: 24 * 7 },
  { label: "永久", hours: 0 },
];

export default function CreateShareDialog({ file, onClose }: Props) {
  const [hours, setHours] = useState(24);
  const [usePassword, setUsePassword] = useState(false);
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<Share | null>(null);
  const [copied, setCopied] = useState(false);
  const notifyChanged = useUploadStore((s) => s.notifyChanged);

  const open = !!file;
  const link = result ? `${window.location.origin}/s/${result.token}` : "";

  const reset = () => {
    setResult(null);
    setCopied(false);
    setPassword("");
    setUsePassword(false);
    setHours(24);
  };

  const close = () => {
    reset();
    onClose();
  };

  const submit = async () => {
    if (!file) return;
    setLoading(true);
    try {
      const share = await api.shares.create({
        fileId: file.id,
        expiresInHours: hours,
        password: usePassword && password ? password : undefined,
      });
      setResult(share);
      notifyChanged();
      toast.success("分享链接已生成");
    } catch (e) {
      toast.error((e as Error).message);
    } finally {
      setLoading(false);
    }
  };

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(link);
      setCopied(true);
      toast.success("链接已复制到剪贴板");
      setTimeout(() => setCopied(false), 1800);
    } catch {
      toast.error("复制失败，请手动选择复制");
    }
  };

  return (
    <Modal
      open={open}
      onClose={close}
      title={result ? "分享链接已生成" : "创建分享链接"}
      subtitle={file ? file.name : undefined}
      icon={<Share2 className="h-4 w-4" />}
      size="md"
      footer={
        result ? (
          <button className="btn-gold" onClick={close}>
            完成
          </button>
        ) : (
          <>
            <button className="btn-ghost" onClick={close}>
              取消
            </button>
            <button className="btn-gold" onClick={submit} disabled={loading}>
              {loading ? "生成中…" : "生成链接"}
            </button>
          </>
        )
      }
    >
      {result ? (
        <div className="space-y-3">
          <div className="flex items-center gap-2 rounded-lg border border-gold/30 bg-gold/5 p-3">
            <Link2 className="h-4 w-4 shrink-0 text-gold" />
            <input
              readOnly
              value={link}
              className="flex-1 bg-transparent font-mono text-[12px] text-vault-text outline-none"
              onFocus={(e) => e.target.select()}
            />
            <button onClick={copy} className="btn-ghost h-8 px-2.5 text-[12px]">
              {copied ? <Check className="h-3.5 w-3.5 text-jade" /> : <Copy className="h-3.5 w-3.5" />}
              {copied ? "已复制" : "复制"}
            </button>
          </div>
          <div className="flex flex-wrap gap-2 text-[11px]">
            {result.expiresAt && (
              <span className="chip border-azure/40 text-azure">
                过期时间 {new Date(result.expiresAt + "Z").toLocaleString("zh-CN")}
              </span>
            )}
            {!result.expiresAt && <span className="chip border-jade/40 text-jade">永久有效</span>}
            {result.passwordProtected && (
              <span className="chip border-gold/40 text-gold">
                <Lock className="h-3 w-3" /> 提取码保护
              </span>
            )}
          </div>
        </div>
      ) : (
        <div className="space-y-4">
          <div>
            <label className="mb-1.5 block text-[12px] text-vault-muted">有效期</label>
            <div className="grid grid-cols-4 gap-2">
              {PRESETS.map((p) => (
                <button
                  key={p.hours}
                  onClick={() => setHours(p.hours)}
                  className={cn(
                    "rounded-lg border px-2 py-2 text-[13px] transition",
                    hours === p.hours
                      ? "border-gold bg-gold/10 text-gold"
                      : "border-vault-border text-vault-muted hover:border-vault-border-hi hover:text-vault-text",
                  )}
                >
                  {p.label}
                </button>
              ))}
            </div>
          </div>
          <div>
            <label className="mb-1.5 flex items-center gap-2 text-[12px] text-vault-muted">
              <input
                type="checkbox"
                checked={usePassword}
                onChange={(e) => setUsePassword(e.target.checked)}
                className="accent-gold"
              />
              启用提取码保护
            </label>
            {usePassword && (
              <input
                className="input mt-2"
                placeholder="设置提取码"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />
            )}
          </div>
        </div>
      )}
    </Modal>
  );
}
