export interface FolderNode {
  id: string;
  name: string;
  parentId: string | null;
  createdAt: string;
  updatedAt: string;
  children?: FolderNode[];
}

export interface FileItem {
  id: string;
  name: string;
  folderId: string | null;
  size: number;
  md5: string;
  mimeType: string;
  totalChunks: number | null;
  chunkSize: number | null;
  createdAt: string;
  updatedAt: string;
}

export type ItemType = "folder" | "file";

export interface UploadCheckRequest {
  md5: string;
  fileName: string;
  size: number;
  parentId: string | null;
  chunkSize: number;
  totalChunks: number;
}

export interface UploadCheckResponse {
  taskId: string;
  instant: boolean;
  uploadedChunks: number[];
  fileId?: string;
}

export interface Share {
  id: string;
  token: string;
  fileId: string;
  fileName: string;
  passwordProtected: boolean;
  expiresAt: string | null;
  accessCount: number;
  revoked: boolean;
  createdAt: string;
}

export interface CreateShareRequest {
  fileId: string;
  expiresInHours: number;
  password?: string;
}

export type LogAction =
  | "upload"
  | "instant_upload"
  | "share"
  | "download"
  | "preview"
  | "move"
  | "rename"
  | "delete"
  | "create_folder";

export interface LogEntry {
  id: number;
  action: LogAction;
  itemType: ItemType | null;
  itemId: string | null;
  itemName: string | null;
  detail: string | null;
  result: "success" | "failed";
  createdAt: string;
}

export interface LogQuery {
  action?: LogAction | "";
  from?: string;
  to?: string;
  keyword?: string;
  page?: number;
  pageSize?: number;
}

export interface PagedResult<T> {
  items: T[];
  total: number;
}

export type PreviewKind = "image" | "pdf" | "video" | "download";

export interface ApiResult<T> {
  success: boolean;
  data?: T;
  error?: string;
}
