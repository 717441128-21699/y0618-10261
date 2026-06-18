import { AnimatePresence, motion } from "framer-motion";
import {
  CloudUpload,
  X,
  Pause,
  Play,
  RotateCw,
  Trash2,
  CheckCircle2,
  AlertTriangle,
  Loader2,
  Zap,
  ChevronDown,
} from "lucide-react";
import { useUploadStore } from "@/store/uploadStore";
import { formatBytes } from "@/lib/format";
import { cn } from "@/lib/utils";
import type { UploadTask } from "@/lib/types";

function statusMeta(t: UploadTask) {
  switch (t.status) {
    case "hashing":
      return { icon: Loader2, spin: true, color: "text-azure", label: "指纹计算" };
    case "checking":
      return { icon: Loader2, spin: true, color: "text-azure", label: "校验中" };
    case "uploading":
      return { icon: CloudUpload, spin: false, color: "text-gold", label: "上传中" };
    case "merging":
      return { icon: Loader2, spin: true, color: "text-azure", label: "合并中" };
    case "done":
      return { icon: CheckCircle2, spin: false, color: "text-jade", label: t.instant ? "秒传" : "完成" };
    case "error":
      return { icon: AlertTriangle, spin: false, color: "text-coral", label: "失败" };
    case "paused":
      return { icon: Pause, spin: false, color: "text-vault-muted", label: "已暂停" };
  }
}

function TaskRow({ task }: { task: UploadTask }) {
  const { pause, retry, remove } = useUploadStore();
  const meta = statusMeta(task);
  const Icon = meta.icon;
  const busy = ["hashing", "checking", "uploading", "merging"].includes(task.status);

  return (
    <motion.div
      layout
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, x: 20 }}
      className="vault-raised rounded-lg p-2.5"
    >
      <div className="flex items-center gap-2">
        <Icon className={cn("h-4 w-4 shrink-0", meta.color, meta.spin && "animate-spin-slow")} />
        <div className="min-w-0 flex-1">
          <div className="truncate text-[13px] font-medium text-vault-text">{task.file.name}</div>
          <div className="flex items-center gap-2 text-[11px] text-vault-faint">
            <span>{formatBytes(task.file.size)}</span>
            <span>·</span>
            <span className={meta.color}>{meta.label}</span>
            {task.instant && <Zap className="h-3 w-3 text-gold" />}
          </div>
        </div>
        <div className="flex items-center gap-0.5">
          {busy && (
            <button onClick={() => pause(task.id)} className="btn-subtle h-7 w-7 p-0" title="暂停">
              <Pause className="h-3.5 w-3.5" />
            </button>
          )}
          {(task.status === "error" || task.status === "paused") && (
            <button onClick={() => retry(task.id)} className="btn-subtle h-7 w-7 p-0" title="继续">
              <Play className="h-3.5 w-3.5" />
            </button>
          )}
          <button
            onClick={() => remove(task.id)}
            className="btn-subtle h-7 w-7 p-0 hover:text-coral"
            title="移除"
          >
            <Trash2 className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-vault-base">
        <motion.div
          className={cn(
            "h-full rounded-full",
            task.status === "done" ? "bg-jade" : task.status === "error" ? "bg-coral" : "bg-gold",
          )}
          initial={false}
          animate={{ width: `${task.progress}%` }}
          transition={{ type: "spring", stiffness: 200, damping: 30 }}
        />
      </div>
      <div className="mt-1 flex items-center justify-between text-[10.5px] text-vault-faint">
        <span className="truncate pr-2">{task.message}</span>
        <span className="font-mono shrink-0">{task.progress}%</span>
      </div>
    </motion.div>
  );
}

export default function UploadPanel() {
  const { tasks, panelOpen, togglePanel, clearFinished } = useUploadStore();

  const active = tasks.filter((t) => !["done", "error", "paused"].includes(t.status));
  const done = tasks.filter((t) => t.status === "done");
  const overall =
    tasks.length > 0
      ? Math.round(tasks.reduce((s, t) => s + t.progress, 0) / tasks.length)
      : 0;

  if (tasks.length === 0) return null;

  if (!panelOpen) {
    return (
      <button
        onClick={() => togglePanel(true)}
        className="fixed bottom-5 right-5 z-[70] flex items-center gap-2.5 rounded-full border border-gold/40 bg-vault-surface/95 px-4 py-2.5 shadow-panel backdrop-blur-xl transition hover:border-gold"
      >
        <div className="relative grid h-5 w-5 place-items-center">
          <CloudUpload className="h-4 w-4 text-gold" />
          {active.length > 0 && (
            <span className="absolute -right-1 -top-1 h-2 w-2 animate-ping rounded-full bg-gold" />
          )}
        </div>
        <span className="text-[13px] font-medium text-vault-text">{active.length} 项上传中</span>
        <span className="font-mono text-[12px] text-gold">{overall}%</span>
      </button>
    );
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 24, scale: 0.96 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      exit={{ opacity: 0, y: 24, scale: 0.96 }}
      className="fixed bottom-5 right-5 z-[70] flex max-h-[60vh] w-[380px] max-w-[calc(100vw-2.5rem)] flex-col overflow-hidden rounded-2xl border border-vault-border bg-vault-surface/95 shadow-panel backdrop-blur-xl"
    >
      <div className="flex items-center justify-between border-b border-vault-border px-4 py-3">
        <div className="flex items-center gap-2">
          <CloudUpload className="h-4 w-4 text-gold" />
          <span className="text-sm font-semibold text-vault-text">上传队列</span>
          <span className="rounded-md bg-vault-raised px-1.5 py-0.5 font-mono text-[11px] text-vault-muted">
            {tasks.length}
          </span>
        </div>
        <div className="flex items-center gap-1">
          {done.length > 0 && (
            <button
              onClick={clearFinished}
              className="btn-subtle h-7 px-2 text-[11px]"
              title="清空已完成"
            >
              清空已完成
            </button>
          )}
          <button onClick={() => togglePanel(false)} className="btn-subtle h-7 w-7 p-0" title="收起">
            <ChevronDown className="h-4 w-4" />
          </button>
          <button onClick={() => togglePanel(false)} className="btn-subtle h-7 w-7 p-0" title="关闭">
            <X className="h-4 w-4" />
          </button>
        </div>
      </div>

      <div className="scrollbar-thin flex-1 space-y-2 overflow-y-auto p-3">
        <AnimatePresence initial={false}>
          {tasks.map((t) => (
            <TaskRow key={t.id} task={t} />
          ))}
        </AnimatePresence>
      </div>

      <div className="border-t border-vault-border px-4 py-2.5">
        <div className="flex items-center justify-between text-[11px] text-vault-faint">
          <span>总进度</span>
          <span className="font-mono text-gold">{overall}%</span>
        </div>
        <div className="mt-1.5 h-1 overflow-hidden rounded-full bg-vault-base">
          <motion.div
            className="h-full rounded-full bg-gradient-to-r from-gold/60 to-gold"
            animate={{ width: `${overall}%` }}
            transition={{ type: "spring", stiffness: 200, damping: 30 }}
          />
        </div>
      </div>
    </motion.div>
  );
}
