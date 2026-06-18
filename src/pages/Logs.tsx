import { useCallback, useEffect, useState } from "react";
import {
  ScrollText,
  Search,
  ChevronLeft,
  ChevronRight,
  Filter,
  RefreshCw,
} from "lucide-react";
import PageHeader from "@/components/PageHeader";
import { api } from "@/lib/api";
import { formatDateTime, actionLabel, actionColor } from "@/lib/format";
import { toast } from "@/store/toastStore";
import { cn } from "@/lib/utils";
import type { LogAction, LogEntry } from "@shared/types";

const ACTIONS: (LogAction | "")[] = [
  "",
  "upload",
  "instant_upload",
  "share",
  "download",
  "preview",
  "move",
  "rename",
  "delete",
  "create_folder",
];

const PAGE_SIZE = 15;

export default function Logs() {
  const [action, setAction] = useState<LogAction | "">("");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [keyword, setKeyword] = useState("");
  const [page, setPage] = useState(1);
  const [items, setItems] = useState<LogEntry[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.logs.query({
        action: action || undefined,
        from: from || undefined,
        to: to || undefined,
        keyword: keyword || undefined,
        page,
        pageSize: PAGE_SIZE,
      });
      setItems(res.items);
      setTotal(res.total);
    } catch (e) {
      toast.error((e as Error).message);
    } finally {
      setLoading(false);
    }
  }, [action, from, to, keyword, page]);

  useEffect(() => {
    void load();
  }, [load]);

  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const resetPage = () => setPage(1);

  return (
    <div className="flex h-full flex-col">
      <PageHeader
        icon={<ScrollText className="h-4 w-4" />}
        title="操作日志"
        subtitle="记录上传 · 分享 · 下载 · 移动等全部行为"
        actions={
          <button className="btn-ghost h-9 px-3" onClick={() => void load()}>
            <RefreshCw className={cn("h-4 w-4", loading && "animate-spin-slow")} />
            <span className="hidden sm:inline">刷新</span>
          </button>
        }
      />

      <div className="flex flex-wrap items-center gap-2 border-b border-vault-border px-5 py-2.5 md:px-7">
        <Filter className="h-3.5 w-3.5 text-vault-faint" />
        <select
          value={action}
          onChange={(e) => {
            setAction(e.target.value as LogAction | "");
            resetPage();
          }}
          className="input h-8 w-auto py-0 text-[12px]"
        >
          {ACTIONS.map((a) => (
            <option key={a} value={a}>
              {a === "" ? "全部操作" : actionLabel(a)}
            </option>
          ))}
        </select>
        <input
          type="date"
          value={from}
          onChange={(e) => {
            setFrom(e.target.value);
            resetPage();
          }}
          className="input h-8 w-auto py-0 text-[12px]"
        />
        <span className="text-[12px] text-vault-faint">至</span>
        <input
          type="date"
          value={to}
          onChange={(e) => {
            setTo(e.target.value);
            resetPage();
          }}
          className="input h-8 w-auto py-0 text-[12px]"
        />
        <div className="relative">
          <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-vault-faint" />
          <input
            value={keyword}
            onChange={(e) => {
              setKeyword(e.target.value);
              resetPage();
            }}
            placeholder="搜索文件名"
            className="input h-8 w-44 pl-8 text-[12px]"
          />
        </div>
        {(action || from || to || keyword) && (
          <button
            className="btn-subtle h-8 text-[12px]"
            onClick={() => {
              setAction("");
              setFrom("");
              setTo("");
              setKeyword("");
              resetPage();
            }}
          >
            清除筛选
          </button>
        )}
      </div>

      <div className="scrollbar-thin min-h-0 flex-1 overflow-y-auto px-5 py-4 md:px-7">
        {loading ? (
          <div className="flex h-40 items-center justify-center">
            <div className="h-5 w-5 animate-spin-slow rounded-full border-2 border-vault-border border-t-gold" />
          </div>
        ) : items.length === 0 ? (
          <div className="flex flex-col items-center justify-center gap-3 py-20 text-center">
            <div className="grid h-16 w-16 place-items-center rounded-2xl border border-vault-border bg-vault-surface text-vault-faint">
              <ScrollText className="h-7 w-7" />
            </div>
            <div className="text-sm text-vault-text">暂无日志记录</div>
            <div className="text-[12px] text-vault-faint">调整筛选条件或上传文件后查看</div>
          </div>
        ) : (
          <div className="overflow-hidden rounded-lg border border-vault-border">
            <table className="w-full text-[13px]">
              <thead className="bg-vault-base/60 text-[11px] uppercase tracking-wider text-vault-faint">
                <tr>
                  <th className="px-3 py-2 text-left font-medium">时间</th>
                  <th className="px-3 py-2 text-left font-medium">操作</th>
                  <th className="px-3 py-2 text-left font-medium">对象</th>
                  <th className="hidden px-3 py-2 text-left font-medium md:table-cell">详情</th>
                  <th className="px-3 py-2 text-left font-medium">结果</th>
                </tr>
              </thead>
              <tbody>
                {items.map((log) => (
                  <tr key={log.id} className="border-t border-vault-border hover:bg-vault-raised/40">
                    <td className="whitespace-nowrap px-3 py-2 font-mono text-[12px] text-vault-muted">
                      {formatDateTime(log.createdAt)}
                    </td>
                    <td className="px-3 py-2">
                      <span className={cn("font-medium", actionColor(log.action))}>
                        {actionLabel(log.action)}
                      </span>
                    </td>
                    <td className="px-3 py-2">
                      <div className="flex items-center gap-2">
                        <span className="chip border-vault-border text-vault-muted">{log.itemType === "folder" ? "文件夹" : log.itemType === "file" ? "文件" : "—"}</span>
                        <span className="truncate text-vault-text">{log.itemName ?? "—"}</span>
                      </div>
                    </td>
                    <td className="hidden max-w-xs px-3 py-2 md:table-cell">
                      <span className="truncate font-mono text-[11px] text-vault-faint">
                        {log.detail ?? "—"}
                      </span>
                    </td>
                    <td className="px-3 py-2">
                      <span
                        className={cn(
                          "chip",
                          log.result === "success"
                            ? "border-jade/40 text-jade"
                            : "border-coral/40 text-coral",
                        )}
                      >
                        {log.result === "success" ? "成功" : "失败"}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {!loading && total > 0 && (
          <div className="mt-3 flex items-center justify-between text-[12px] text-vault-muted">
            <span>
              共 {total} 条 · 第 {page} / {totalPages} 页
            </span>
            <div className="flex items-center gap-1">
              <button
                disabled={page <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                className="btn-subtle h-8 w-8 p-0 disabled:opacity-30"
              >
                <ChevronLeft className="h-4 w-4" />
              </button>
              <button
                disabled={page >= totalPages}
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                className="btn-subtle h-8 w-8 p-0 disabled:opacity-30"
              >
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
