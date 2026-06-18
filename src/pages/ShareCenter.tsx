import { useCallback, useEffect, useState } from "react";
import {
  Share2,
  Copy,
  Check,
  Trash2,
  Link2,
  Lock,
  Clock,
  Eye,
  Inbox,
  RefreshCw,
} from "lucide-react";
import { motion } from "framer-motion";
import PageHeader from "@/components/PageHeader";
import { api } from "@/lib/api";
import { formatDateTime, relativeTime } from "@/lib/format";
import { toast } from "@/store/toastStore";
import { cn } from "@/lib/utils";
import type { Share } from "@shared/types";

type Tab = "active" | "expired";

export default function ShareCenter() {
  const [tab, setTab] = useState<Tab>("active");
  const [shares, setShares] = useState<Share[]>([]);
  const [loading, setLoading] = useState(true);
  const [copied, setCopied] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const list = await api.shares.list(tab);
      setShares(list);
    } catch (e) {
      toast.error((e as Error).message);
    } finally {
      setLoading(false);
    }
  }, [tab]);

  useEffect(() => {
    void load();
  }, [load]);

  const copy = async (s: Share) => {
    const link = `${window.location.origin}/s/${s.token}`;
    try {
      await navigator.clipboard.writeText(link);
      setCopied(s.id);
      toast.success("链接已复制");
      setTimeout(() => setCopied((c) => (c === s.id ? null : c)), 1800);
    } catch {
      toast.error("复制失败");
    }
  };

  const revoke = async (s: Share) => {
    if (!confirm(`确定吊销「${s.fileName}」的分享链接？吊销后链接立即失效。`)) return;
    try {
      await api.shares.revoke(s.id);
      toast.success("已吊销分享链接");
      void load();
    } catch (e) {
      toast.error((e as Error).message);
    }
  };

  const activeCount = shares.length;

  return (
    <div className="flex h-full flex-col">
      <PageHeader
        icon={<Share2 className="h-4 w-4" />}
        title="分享中心"
        subtitle="管理带过期时间的文件分享链接"
        actions={
          <button className="btn-ghost h-9 px-3" onClick={() => void load()}>
            <RefreshCw className={cn("h-4 w-4", loading && "animate-spin-slow")} />
            <span className="hidden sm:inline">刷新</span>
          </button>
        }
      />

      <div className="flex items-center gap-2 border-b border-vault-border px-5 py-2.5 md:px-7">
        {(["active", "expired"] as Tab[]).map((t) => (
          <button
            key={t}
            onClick={() => setTab(t)}
            className={cn(
              "rounded-lg px-3 py-1.5 text-[13px] font-medium transition",
              tab === t
                ? "bg-gold/10 text-gold ring-1 ring-inset ring-gold/30"
                : "text-vault-muted hover:bg-vault-raised hover:text-vault-text",
            )}
          >
            {t === "active" ? "有效链接" : "已过期 / 已吊销"}
            {t === "active" && activeCount > 0 && (
              <span className="ml-1.5 rounded bg-vault-raised px-1.5 py-0.5 font-mono text-[11px] text-vault-muted">
                {activeCount}
              </span>
            )}
          </button>
        ))}
        <div className="ml-auto text-[12px] text-vault-faint">
          在文件管理中选择文件即可创建分享
        </div>
      </div>

      <div className="scrollbar-thin min-h-0 flex-1 overflow-y-auto px-5 py-4 md:px-7">
        {loading ? (
          <div className="flex h-40 items-center justify-center">
            <div className="h-5 w-5 animate-spin-slow rounded-full border-2 border-vault-border border-t-gold" />
          </div>
        ) : shares.length === 0 ? (
          <div className="flex flex-col items-center justify-center gap-3 py-20 text-center">
            <div className="grid h-16 w-16 place-items-center rounded-2xl border border-vault-border bg-vault-surface text-vault-faint">
              <Inbox className="h-7 w-7" />
            </div>
            <div>
              <div className="text-sm font-medium text-vault-text">
                {tab === "active" ? "暂无有效分享链接" : "暂无过期或已吊销的链接"}
              </div>
              <div className="mt-1 text-[12px] text-vault-faint">
                前往文件管理，对文件点击「分享」即可生成链接
              </div>
            </div>
          </div>
        ) : (
          <div className="grid gap-3">
            {shares.map((s, i) => (
              <motion.div
                key={s.id}
                layout
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: Math.min(i * 0.03, 0.2) }}
                className="vault-panel flex flex-wrap items-center gap-3 p-3.5"
              >
                <div className="grid h-10 w-10 shrink-0 place-items-center rounded-lg border border-vault-border bg-vault-raised text-azure">
                  <Link2 className="h-5 w-5" />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2">
                    <span className="truncate text-[14px] font-medium text-vault-text">{s.fileName}</span>
                    {s.passwordProtected && (
                      <span className="chip border-gold/40 text-gold">
                        <Lock className="h-3 w-3" /> 提取码
                      </span>
                    )}
                    {tab === "active" && s.expiresAt && (
                      <span className="chip border-azure/40 text-azure">
                        <Clock className="h-3 w-3" /> {relativeTime(s.expiresAt)}
                      </span>
                    )}
                    {tab === "active" && !s.expiresAt && (
                      <span className="chip border-jade/40 text-jade">永久</span>
                    )}
                  </div>
                  <div className="mt-0.5 flex items-center gap-2 font-mono text-[11px] text-vault-faint">
                    <span className="truncate">/s/{s.token}</span>
                    <span>·</span>
                    <span className="flex items-center gap-1">
                      <Eye className="h-3 w-3" /> {s.accessCount} 次访问
                    </span>
                    <span>·</span>
                    <span>创建于 {formatDateTime(s.createdAt)}</span>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  {tab === "active" && (
                    <button className="btn-ghost h-8 px-3 text-[12px]" onClick={() => copy(s)}>
                      {copied === s.id ? (
                        <Check className="h-3.5 w-3.5 text-jade" />
                      ) : (
                        <Copy className="h-3.5 w-3.5" />
                      )}
                      {copied === s.id ? "已复制" : "复制链接"}
                    </button>
                  )}
                  {tab === "active" && (
                    <button className="btn-danger h-8 px-3 text-[12px]" onClick={() => revoke(s)}>
                      <Trash2 className="h-3.5 w-3.5" />
                      吊销
                    </button>
                  )}
                  {tab === "expired" && (
                    <span className="text-[12px] text-vault-faint">
                      {s.revoked ? "已吊销" : "已过期"}
                      {s.expiresAt ? ` · ${formatDateTime(s.expiresAt)}` : ""}
                    </span>
                  )}
                </div>
              </motion.div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
