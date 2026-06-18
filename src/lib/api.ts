import axios from "axios";
import type {
  ApiResult,
  CreateShareRequest,
  FolderNode,
  LogEntry,
  LogQuery,
  PagedResult,
  Share,
  UploadCheckRequest,
  UploadCheckResponse,
} from "@shared/types";
import type { ChildItem } from "@/lib/types";

const http = axios.create({ baseURL: "/api", timeout: 0 });

http.interceptors.response.use(
  (r) => r,
  (err) => {
    const payload = err.response?.data;
    if (payload?.error) return Promise.reject(new Error(payload.error));
    if (payload?.message) return Promise.reject(new Error(payload.message));
    return Promise.reject(new Error(err.message || "网络异常"));
  },
);

async function unwrap<T>(p: Promise<{ data: ApiResult<T> }>): Promise<T> {
  const { data } = await p;
  if (!data.success) throw new Error(data.error || "请求失败");
  return data.data as T;
}

export const api = {
  folders: {
    tree: () => unwrap<FolderNode[]>(http.get("/folders/tree")),
    create: (name: string, parentId: string | null) =>
      unwrap<FolderNode>(http.post("/folders", { name, parentId })),
  },
  items: {
    list: (parentId: string | null) =>
      unwrap<ChildItem[]>(http.get("/items", { params: { parentId } })),
    rename: (id: string, type: "folder" | "file", name: string) =>
      unwrap<void>(http.patch(`/items/${id}/rename`, { type, name })),
    move: (id: string, type: "folder" | "file", targetParentId: string | null) =>
      unwrap<void>(http.patch(`/items/${id}/move`, { type, targetParentId })),
    remove: (id: string, type: "folder" | "file") =>
      unwrap<void>(http.delete(`/items/${id}`, { data: { type } })),
  },
  upload: {
    check: (req: UploadCheckRequest) =>
      unwrap<UploadCheckResponse>(http.post("/upload/check", req)),
    chunk: (taskId: string, index: number, blob: Blob) => {
      const form = new FormData();
      form.append("taskId", taskId);
      form.append("index", String(index));
      form.append("chunk", blob, "chunk.bin");
      return unwrap<{ ok: boolean }>(
        http.post("/upload/chunk", form, {
          headers: { "Content-Type": "multipart/form-data" },
        }),
      );
    },
    merge: (taskId: string) =>
      unwrap<{ fileId: string; instant: boolean }>(http.post("/upload/merge", { taskId })),
  },
  shares: {
    create: (req: CreateShareRequest) =>
      unwrap<Share>(http.post("/shares", req)),
    list: (status: "active" | "expired" | "all") =>
      unwrap<Share[]>(http.get("/shares", { params: { status } })),
    revoke: (id: string) => unwrap<void>(http.delete(`/shares/${id}`)),
    verify: (token: string, password?: string) =>
      unwrap<{
        ok: boolean;
        fileName: string;
        mimeType: string;
        size: number;
        previewable: boolean;
        expiresAt: string | null;
        accessCount: number;
        passwordRequired: boolean;
      }>(http.post(`/shares/${token}/verify`, { password })),
    previewUrl: (token: string, password?: string) =>
      `/api/shares/${token}/preview${password ? `?p=${encodeURIComponent(password)}` : ""}`,
    downloadUrl: (token: string, password?: string) =>
      `/api/shares/${token}/download${password ? `?p=${encodeURIComponent(password)}` : ""}`,
  },
  logs: {
    query: (q: LogQuery) =>
      unwrap<PagedResult<LogEntry>>(
        http.get("/logs", {
          params: {
            action: q.action || undefined,
            from: q.from || undefined,
            to: q.to || undefined,
            keyword: q.keyword || undefined,
            page: q.page ?? 1,
            pageSize: q.pageSize ?? 20,
          },
        }),
      ),
  },
  files: {
    previewUrl: (id: string) => `/api/files/${id}/preview`,
    downloadUrl: (id: string) => `/api/files/${id}/download`,
  },
};

export const API_BASE = "/api";
