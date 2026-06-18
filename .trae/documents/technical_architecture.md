## 1. 架构设计

```mermaid
flowchart TD
    subgraph FE["前端 (React + Vite)"]
        FE1["文件管理台"]
        FE2["分享中心"]
        FE3["操作日志"]
        FE4["文件预览"]
    end
    subgraph BE["后端 (Express)"]
        BE1["文件/目录 Controller"]
        BE2["上传 Controller\n(check/chunk/merge)"]
        BE3["分享 Controller"]
        BE4["日志 Controller"]
        BE5["预览/下载 Controller"]
    end
    subgraph DATA["数据层"]
        DB[("SQLite\n(nebula.db)")]
        FS[("本地文件系统\nstorage/ + chunks/")]
    end
    FE1 --> BE1
    FE1 --> BE2
    FE2 --> BE3
    FE3 --> BE4
    FE4 --> BE5
    BE1 --> DB
    BE2 --> DB
    BE2 --> FS
    BE3 --> DB
    BE4 --> DB
    BE5 --> FS
```

## 2. 技术说明

- **前端**：React@18 + TypeScript + tailwindcss@3 + vite，状态管理使用 Zustand，HTTP 客户端使用 axios，MD5 计算使用 `spark-md5`，图标使用 `lucide-react`，动效使用 `framer-motion`。
- **初始化工具**：vite-init（`npm create vite@latest`）。
- **后端**：Express@4 + TypeScript，文件存储使用 `multer` 处理分片落盘，数据库使用 `better-sqlite3`（同步 API、零外部服务、适合私有部署）。
- **数据库**：SQLite（单文件 `nebula.db`），无需额外安装数据库服务。
- **文件系统**：`storage/` 存最终文件（以 hash 命名去重），`chunks/<taskId>/` 存临时分片。

## 3. 路由定义

| 路由 | 用途 |
|-------|---------|
| `/` | 文件管理台（主界面） |
| `/shares` | 分享中心 |
| `/logs` | 操作日志 |
| 预览为模态框 | 不单独占用路由 |

## 4. API 定义

### 4.1 文件/目录

```typescript
// 目录树
GET /api/folders/tree
Response: FolderNode[] // {id, name, parentId, children: FolderNode[]}

// 列出目录下文件
GET /api/folders/:folderId/children?type=folder|file
Response: Array<Folder | File>

// 创建文件夹
POST /api/folders
Body: { name: string; parentId: string | null }

// 重命名
PATCH /api/items/:id/rename
Body: { name: string }

// 移动
PATCH /api/items/:id/move
Body: { targetParentId: string | null }

// 删除（软删除）
DELETE /api/items/:id
```

### 4.2 上传（分片/秒传/断点续传）

```typescript
// 上传前检查：秒传 + 断点续传
POST /api/upload/check
Body: {
  md5: string;
  fileName: string;
  size: number;
  parentId: string | null;
  chunkSize: number;
  totalChunks: number;
}
Response: {
  taskId: string;
  instant: boolean;          // true = 秒传命中
  uploadedChunks: number[];  // 已上传分片索引（断点续传）
}

// 上传单个分片（multipart/form-data）
POST /api/upload/chunk
FormData: { taskId, index, chunk: File }
Response: { index: number; ok: boolean }

// 合并分片
POST /api/upload/merge
Body: { taskId: string }
Response: { fileId: string; instant: boolean }
```

### 4.3 分享

```typescript
POST /api/shares
Body: { fileId: string; expiresInHours: number; password?: string }
Response: { token: string; url: string; expiresAt: string }

GET /api/shares?status=active|expired
Response: Share[] // {id, token, fileId, fileName, createdAt, expiresAt, accessCount, passwordProtected}

DELETE /api/shares/:id  // 吊销

// 访客校验（无需登录）
POST /api/shares/:token/verify
Body: { password?: string }
Response: { ok: boolean; fileName: string; previewUrl?: string; downloadUrl: string }
```

### 4.4 预览/下载

```typescript
GET /api/files/:id/preview   // 内联 inline
GET /api/files/:id/download  // 附件 attachment
```

### 4.5 日志

```typescript
GET /api/logs?action=&from=&to=&keyword=&page=&pageSize=
Response: { items: LogEntry[]; total: number }
// LogEntry: {id, action, itemType, itemName, itemId, detail, result, createdAt}
```

## 5. 服务端架构图

```mermaid
flowchart LR
    C["Controller"] --> S["Service"]
    S --> R["Repository\n(better-sqlite3)"]
    S --> FS["FileStorage\n(fs)"]
    R --> DB[("SQLite")]
    FS --> DISK[("磁盘")]
    S --> L["Logger\n(写 logs 表)"]
```

## 6. 数据模型

### 6.1 ER 图

```mermaid
erDiagram
    FOLDER ||--o{ FOLDER : "parent"
    FOLDER ||--o{ FILE : "contains"
    FILE ||--o{ SHARE : "shared_as"
    FILE ||--o{ LOG : "logged"
    UPLOAD_TASK ||--o{ CHUNK : "has"
    FILE ||--o{ UPLOAD_TASK : "produced_by"
```

### 6.2 数据定义语言

```sql
-- 文件夹（与文件统一用 items 表更简洁，这里拆分以清晰）
CREATE TABLE folders (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  parent_id TEXT REFERENCES folders(id) ON DELETE CASCADE,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now')),
  deleted_at TEXT
);

CREATE TABLE files (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  folder_id TEXT REFERENCES folders(id) ON DELETE SET NULL,
  size INTEGER NOT NULL,
  md5 TEXT NOT NULL,
  storage_key TEXT NOT NULL,   -- 实际磁盘文件名（hash），支持去重
  mime_type TEXT,
  total_chunks INTEGER,
  chunk_size INTEGER,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now')),
  deleted_at TEXT
);

-- 上传任务（支持断点续传）
CREATE TABLE upload_tasks (
  id TEXT PRIMARY KEY,
  md5 TEXT NOT NULL,
  file_name TEXT NOT NULL,
  size INTEGER NOT NULL,
  folder_id TEXT,
  chunk_size INTEGER NOT NULL,
  total_chunks INTEGER NOT NULL,
  status TEXT NOT NULL DEFAULT 'uploading', -- uploading|merging|done|failed
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

-- 分片记录
CREATE TABLE chunks (
  task_id TEXT NOT NULL REFERENCES upload_tasks(id) ON DELETE CASCADE,
  index INTEGER NOT NULL,
  storage_path TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  PRIMARY KEY (task_id, index)
);

-- 分享链接
CREATE TABLE shares (
  id TEXT PRIMARY KEY,
  token TEXT UNIQUE NOT NULL,
  file_id TEXT NOT NULL REFERENCES files(id) ON DELETE CASCADE,
  password_hash TEXT,
  expires_at TEXT NOT NULL,
  access_count INTEGER NOT NULL DEFAULT 0,
  revoked INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

-- 操作日志
CREATE TABLE logs (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  action TEXT NOT NULL,        -- upload|instant_upload|share|download|preview|move|rename|delete|create_folder
  item_type TEXT,              -- folder|file
  item_id TEXT,
  item_name TEXT,
  detail TEXT,                 -- JSON 字符串，额外信息
  result TEXT NOT NULL,        -- success|failed
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

-- 索引
CREATE INDEX idx_files_md5 ON files(md5);
CREATE INDEX idx_files_folder ON files(folder_id);
CREATE INDEX idx_folders_parent ON folders(parent_id);
CREATE INDEX idx_shares_token ON shares(token);
CREATE INDEX idx_shares_expires ON shares(expires_at);
CREATE INDEX idx_logs_action ON logs(action);
CREATE INDEX idx_logs_created ON logs(created_at);
CREATE INDEX idx_chunks_task ON chunks(task_id);
```

## 7. 关键实现要点

### 7.1 前端 MD5 计算（流式，避免大文件内存溢出）

使用 `spark-md5`，按 `chunkSize` 分块 `File.slice` 后用 `FileReader` 读取追加到 `SparkMD5.ArrayBuffer`，最后 `end()` 得到 MD5。

### 7.2 分片并发上传

维护一个大小为 3 的并发池（Promise 池），每完成一片从队列取下一片；某片失败重试 3 次；用户可暂停（清空池）/续传（重新 check）。

### 7.3 合并与去重

- 服务端 merge 时按 index 顺序拼接分片流写入 `storage/<md5>`，落库 files 表。
- 若 `storage/<md5>` 已存在（去重），则不重复写盘，仅新增 files 记录指向同一 storage_key。
- 清理 `chunks/<taskId>/` 与对应 chunks 行。

### 7.4 分享过期

- 创建时 `expires_at = now + expiresInHours`。
- 访问校验时 `expires_at < now` 或 `revoked = 1` 返回 410。
- 提供 `expires_in_hours = 0` 表示永久（`expires_at = NULL`）。

### 7.5 文件预览

- 根据 `mime_type` 路由：`image/*` → `<img>`；`application/pdf` → `<iframe>` 或 PDF.js；`video/*` → `<video>`；其它 → 下载按钮。
- 预览/下载走 `GET /api/files/:id/preview|download`，流式响应。

## 8. 目录结构

```
10261/
├── server/                    # 后端
│   ├── src/
│   │   ├── index.ts           # Express 入口
│   │   ├── db.ts              # SQLite 初始化与迁移
│   │   ├── routes/            # 路由
│   │   ├── services/          # 业务逻辑
│   │   └── utils/             # 工具（日志、hash、存储路径）
│   ├── storage/               # 最终文件
│   ├── chunks/                # 临时分片
│   ├── nebula.db              # SQLite 数据库（运行时生成）
│   └── package.json
├── src/                       # 前端
│   ├── pages/                 # 文件管理台 / 分享中心 / 操作日志
│   ├── components/            # 目录树、文件列表、上传面板、预览、移动对话框
│   ├── api/                   # axios 封装
│   ├── store/                 # Zustand 状态
│   ├── lib/                   # md5、uploader、format
│   ├── App.tsx
│   ├── main.tsx
│   └── index.css
├── index.html
├── vite.config.ts
├── tailwind.config.js
└── package.json
```

前后端共享同一仓库，前端由 Vite 开发服务器代理 `/api` 到后端 Express（端口 4000），生产构建后后端可托管前端静态资源。
