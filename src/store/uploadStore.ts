import { create } from "zustand";
import { uploadFile } from "@/lib/uploader";
import type { UploadTask, UploadStatus } from "@/lib/types";

interface UploadStore {
  tasks: UploadTask[];
  panelOpen: boolean;
  refreshSignal: number;
  addFiles: (files: File[], parentId: string | null) => void;
  pause: (id: string) => void;
  retry: (id: string) => void;
  remove: (id: string) => void;
  clearFinished: () => void;
  togglePanel: (open?: boolean) => void;
  notifyChanged: () => void;
}

const controllers = new Map<string, { cancelled: boolean }>();

function genId(): string {
  return `up_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;
}

function progressFor(
  phase: "hashing" | "uploading" | "merging" | "done",
  hashedRatio: number,
  uploaded: number,
  total: number,
): number {
  if (phase === "hashing") return Math.round(hashedRatio * 20);
  if (phase === "merging") return 96;
  if (phase === "done") return 100;
  const base = 20;
  const ratio = total > 0 ? uploaded / total : 0;
  return Math.min(95, Math.round(base + ratio * 75));
}

async function run(task: UploadTask, set: (fn: (s: UploadStore) => Partial<UploadStore>) => void) {
  const ctrl = { cancelled: false };
  controllers.set(task.id, ctrl);
  try {
    const result = await uploadFile(
      task.file,
      task.parentId,
      (p) => {
        set((s) => ({
          tasks: s.tasks.map((t) =>
            t.id === task.id
              ? {
                  ...t,
                  status: p.phase === "done" ? "done" : (p.phase as UploadStatus),
                  uploaded: Array.from({ length: p.totalChunks }, (_, i) => i).slice(0, p.uploadedChunks),
                  progress: progressFor(p.phase, p.hashedRatio, p.uploadedChunks, p.totalChunks),
                  message: p.message,
                }
              : t,
          ),
        }));
      },
      () => ctrl.cancelled,
    );
    set((s) => ({
      tasks: s.tasks.map((t) =>
        t.id === task.id
          ? {
              ...t,
              status: "done",
              progress: 100,
              fileId: result.fileId,
              instant: result.instant,
              message: result.instant ? "秒传成功" : "上传完成",
              finishedAt: Date.now(),
            }
          : t,
      ),
      refreshSignal: s.refreshSignal + 1,
    }));
  } catch (e) {
    if (ctrl.cancelled) {
      set((s) => ({
        tasks: s.tasks.map((t) =>
          t.id === task.id ? { ...t, status: "paused", message: "已暂停，可继续上传未完成分片" } : t,
        ),
      }));
    } else {
      const msg = (e as Error).message || "上传失败";
      set((s) => ({
        tasks: s.tasks.map((t) =>
          t.id === task.id ? { ...t, status: "error", message: msg, error: msg } : t,
        ),
      }));
    }
  } finally {
    controllers.delete(task.id);
  }
}

export const useUploadStore = create<UploadStore>((set, get) => ({
  tasks: [],
  panelOpen: false,
  refreshSignal: 0,
  addFiles: (files, parentId) => {
    const newTasks: UploadTask[] = files.map((file) => ({
      id: genId(),
      file,
      parentId,
      md5: "",
      totalChunks: Math.max(1, Math.ceil(file.size / (5 * 1024 * 1024))),
      chunkSize: 5 * 1024 * 1024,
      uploaded: [],
      status: "hashing",
      progress: 0,
      message: "准备计算文件指纹…",
      startedAt: Date.now(),
    }));
    set((s) => ({ tasks: [...newTasks, ...s.tasks], panelOpen: true }));
    newTasks.forEach((task) => run(task, set));
  },
  pause: (id) => {
    const ctrl = controllers.get(id);
    if (ctrl) ctrl.cancelled = true;
    set((s) => ({
      tasks: s.tasks.map((t) =>
        t.id === id && (t.status === "uploading" || t.status === "hashing")
          ? { ...t, status: "paused", message: "正在暂停…" }
          : t,
      ),
    }));
  },
  retry: (id) => {
    const task = get().tasks.find((t) => t.id === id);
    if (!task) return;
    if (controllers.has(id)) return;
    set((s) => ({
      tasks: s.tasks.map((t) =>
        t.id === id ? { ...t, status: "hashing", message: "继续上传未完成分片…", error: undefined } : t,
      ),
    }));
    void run({ ...task, status: "hashing" }, set);
  },
  remove: (id) => {
    const ctrl = controllers.get(id);
    if (ctrl) ctrl.cancelled = true;
    controllers.delete(id);
    set((s) => ({ tasks: s.tasks.filter((t) => t.id !== id) }));
  },
  clearFinished: () =>
    set((s) => ({ tasks: s.tasks.filter((t) => t.status !== "done") })),
  togglePanel: (open) =>
    set((s) => ({ panelOpen: open ?? !s.panelOpen })),
  notifyChanged: () => set((s) => ({ refreshSignal: s.refreshSignal + 1 })),
}));
