import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  FolderTree as FolderTreeIcon,
  Upload,
  FolderPlus,
  LayoutGrid,
  List as ListIcon,
  ChevronRight,
  HardDrive,
  Search,
  Pencil,
  FolderInput,
  Share2,
  Download,
  Trash2,
  Eye,
  CloudUpload,
  FilePlus2,
} from "lucide-react";
import { motion } from "framer-motion";
import PageHeader from "@/components/PageHeader";
import FolderTree from "@/components/file/FolderTree";
import FileIconComponent from "@/components/file/FileIcon";
import NewFolderDialog from "@/components/dialogs/NewFolderDialog";
import RenameDialog from "@/components/dialogs/RenameDialog";
import MoveDialog from "@/components/dialogs/MoveDialog";
import CreateShareDialog from "@/components/dialogs/CreateShareDialog";
import PreviewModal from "@/components/PreviewModal";
import UploadPanel from "@/components/UploadPanel";
import { api } from "@/lib/api";
import { findPath } from "@/lib/tree";
import { formatBytes, formatDateTime } from "@/lib/format";
import { useUploadStore } from "@/store/uploadStore";
import { toast } from "@/store/toastStore";
import { previewKindFor } from "@/components/file/FileIcon";
import { cn } from "@/lib/utils";
import type { FolderNode } from "@shared/types";
import type { ChildItem } from "@/lib/types";

type SortKey = "name" | "size" | "date";

export default function FileManager() {
  const [tree, setTree] = useState<FolderNode[]>([]);
  const [items, setItems] = useState<ChildItem[]>([]);
  const [currentId, setCurrentId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [view, setView] = useState<"grid" | "list">(
    () => (localStorage.getItem("nv-view") as "grid" | "list") || "grid",
  );
  const [sort, setSort] = useState<SortKey>("name");
  const [keyword, setKeyword] = useState("");
  const [dragging, setDragging] = useState(false);

  const [newFolderOpen, setNewFolderOpen] = useState(false);
  const [renameTarget, setRenameTarget] = useState<ChildItem | null>(null);
  const [moveTarget, setMoveTarget] = useState<ChildItem | null>(null);
  const [shareTarget, setShareTarget] = useState<ChildItem | null>(null);
  const [previewTarget, setPreviewTarget] = useState<ChildItem | null>(null);

  const refreshSignal = useUploadStore((s) => s.refreshSignal);
  const addFiles = useUploadStore((s) => s.addFiles);
  const fileInput = useRef<HTMLInputElement>(null);

  const loadTree = useCallback(async () => {
    try {
      const t = await api.folders.tree();
      setTree(t);
    } catch (e) {
      toast.error((e as Error).message);
    }
  }, []);

  const loadItems = useCallback(async () => {
    setLoading(true);
    try {
      const list = await api.items.list(currentId);
      setItems(list);
    } catch (e) {
      toast.error((e as Error).message);
    } finally {
      setLoading(false);
    }
  }, [currentId]);

  useEffect(() => {
    void loadTree();
  }, [loadTree]);

  useEffect(() => {
    void loadItems();
  }, [loadItems]);

  useEffect(() => {
    if (refreshSignal > 0) {
      void loadItems();
      void loadTree();
    }
  }, [refreshSignal, loadItems, loadTree]);

  const breadcrumb = useMemo(() => findPath(tree, currentId), [tree, currentId]);

  const sorted = useMemo(() => {
    const kw = keyword.trim().toLowerCase();
    const filtered = kw ? items.filter((i) => i.name.toLowerCase().includes(kw)) : items;
    const folders = filtered.filter((i) => i.type === "folder");
    const files = filtered.filter((i) => i.type === "file");
    const cmp = (a: ChildItem, b: ChildItem) => {
      if (sort === "name") return a.name.localeCompare(b.name, "zh-CN");
      if (sort === "size") return b.size - a.size;
      return new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime();
    };
    return [...folders.sort(cmp), ...files.sort(cmp)];
  }, [items, sort, keyword]);

  const handleUpload = (files: FileList | null) => {
    if (!files || files.length === 0) return;
    addFiles(Array.from(files), currentId);
  };

  const onDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setDragging(false);
    if (e.dataTransfer.files?.length) handleUpload(e.dataTransfer.files);
  };

  const onFolderCreated = (folder: FolderNode) => {
    void loadTree();
    void loadItems();
    toast.success(`已创建文件夹「${folder.name}」`);
  };

  const onDelete = async (item: ChildItem) => {
    if (!confirm(`确定删除「${item.name}」？${item.type === "folder" ? "文件夹内所有内容将被标记删除。" : ""}`))
      return;
    try {
      await api.items.remove(item.id, item.type);
      toast.success(`已删除「${item.name}」`);
      void loadItems();
      void loadTree();
    } catch (e) {
      toast.error((e as Error).message);
    }
  };

  const folderCount = items.filter((i) => i.type === "folder").length;
  const fileCount = items.length - folderCount;

  return (
    <div className="flex h-full flex-col">
      <PageHeader
        icon={<FolderTreeIcon className="h-4 w-4" />}
        title="文件管理"
        subtitle="目录浏览 · 分片上传 · 预览分享"
        actions={
          <>
            <button className="btn-ghost h-9" onClick={() => setNewFolderOpen(true)}>
              <FolderPlus className="h-4 w-4" />
              <span className="hidden sm:inline">新建文件夹</span>
            </button>
            <button className="btn-gold h-9" onClick={() => fileInput.current?.click()}>
              <Upload className="h-4 w-4" />
              <span className="hidden sm:inline">上传文件</span>
            </button>
            <input
              ref={fileInput}
              type="file"
              multiple
              hidden
              onChange={(e) => {
                handleUpload(e.target.files);
                e.target.value = "";
              }}
            />
          </>
        }
      />

      <div className="flex min-h-0 flex-1">
        <aside className="hidden w-60 shrink-0 border-r border-vault-border bg-vault-base/30 lg:block">
          <FolderTree tree={tree} currentId={currentId} onSelect={setCurrentId} />
        </aside>

        <section className="flex min-w-0 flex-1 flex-col">
          <div className="flex flex-wrap items-center gap-2 border-b border-vault-border px-5 py-2.5 md:px-7">
            <nav className="flex min-w-0 flex-1 items-center gap-1 text-[13px]">
              <button
                onClick={() => setCurrentId(null)}
                className={cn(
                  "flex items-center gap-1 rounded px-1.5 py-0.5 transition hover:text-vault-text",
                  currentId === null ? "text-gold" : "text-vault-muted",
                )}
              >
                <HardDrive className="h-3.5 w-3.5" />
                <span>全部文件</span>
              </button>
              {breadcrumb.map((f) => (
                <span key={f.id} className="flex min-w-0 items-center gap-1">
                  <ChevronRight className="h-3.5 w-3.5 shrink-0 text-vault-faint" />
                  <button
                    onClick={() => setCurrentId(f.id)}
                    className={cn(
                      "truncate rounded px-1.5 py-0.5 transition hover:text-vault-text",
                      currentId === f.id ? "text-gold" : "text-vault-muted",
                    )}
                  >
                    {f.name}
                  </button>
                </span>
              ))}
            </nav>

            <div className="relative hidden sm:block">
              <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-vault-faint" />
              <input
                value={keyword}
                onChange={(e) => setKeyword(e.target.value)}
                placeholder="搜索当前目录"
                className="input h-8 w-44 pl-8 text-[12px]"
              />
            </div>

            <select
              value={sort}
              onChange={(e) => setSort(e.target.value as SortKey)}
              className="input h-8 w-auto py-0 text-[12px]"
            >
              <option value="name">按名称</option>
              <option value="size">按大小</option>
              <option value="date">按时间</option>
            </select>

            <div className="flex items-center rounded-lg border border-vault-border p-0.5">
              <button
                onClick={() => {
                  setView("grid");
                  localStorage.setItem("nv-view", "grid");
                }}
                className={cn(
                  "grid h-7 w-7 place-items-center rounded",
                  view === "grid" ? "bg-vault-raised text-gold" : "text-vault-faint hover:text-vault-text",
                )}
              >
                <LayoutGrid className="h-4 w-4" />
              </button>
              <button
                onClick={() => {
                  setView("list");
                  localStorage.setItem("nv-view", "list");
                }}
                className={cn(
                  "grid h-7 w-7 place-items-center rounded",
                  view === "list" ? "bg-vault-raised text-gold" : "text-vault-faint hover:text-vault-text",
                )}
              >
                <ListIcon className="h-4 w-4" />
              </button>
            </div>
          </div>

          <div
            className="scrollbar-thin relative min-h-0 flex-1 overflow-y-auto px-5 py-4 md:px-7"
            onDragOver={(e) => {
              e.preventDefault();
              setDragging(true);
            }}
            onDragLeave={(e) => {
              if (e.currentTarget === e.target) setDragging(false);
            }}
            onDrop={onDrop}
          >
            <div className="mb-3 flex items-center gap-3 text-[12px] text-vault-faint">
              <span>{folderCount} 个文件夹</span>
              <span>·</span>
              <span>{fileCount} 个文件</span>
            </div>

            {loading ? (
              <div className="flex h-40 items-center justify-center text-vault-faint">
                <div className="h-5 w-5 animate-spin-slow rounded-full border-2 border-vault-border border-t-gold" />
              </div>
            ) : sorted.length === 0 ? (
              <EmptyState
                hasKeyword={!!keyword}
                onUpload={() => fileInput.current?.click()}
                onNewFolder={() => setNewFolderOpen(true)}
              />
            ) : view === "grid" ? (
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
                {sorted.map((item) => (
                  <ItemCard
                    key={item.id}
                    item={item}
                    onOpen={() =>
                      item.type === "folder" ? setCurrentId(item.id) : setPreviewTarget(item)
                    }
                    onRename={() => setRenameTarget(item)}
                    onMove={() => setMoveTarget(item)}
                    onShare={() => setShareTarget(item)}
                    onPreview={() => setPreviewTarget(item)}
                    onDelete={() => onDelete(item)}
                  />
                ))}
              </div>
            ) : (
              <div className="overflow-hidden rounded-lg border border-vault-border">
                <table className="w-full text-[13px]">
                  <thead className="bg-vault-base/60 text-[11px] uppercase tracking-wider text-vault-faint">
                    <tr>
                      <th className="px-3 py-2 text-left font-medium">名称</th>
                      <th className="hidden px-3 py-2 text-right font-medium sm:table-cell">大小</th>
                      <th className="hidden px-3 py-2 text-left font-medium md:table-cell">修改时间</th>
                      <th className="px-3 py-2 text-right font-medium">操作</th>
                    </tr>
                  </thead>
                  <tbody>
                    {sorted.map((item) => (
                      <ItemRow
                        key={item.id}
                        item={item}
                        onOpen={() =>
                          item.type === "folder" ? setCurrentId(item.id) : setPreviewTarget(item)
                        }
                        onRename={() => setRenameTarget(item)}
                        onMove={() => setMoveTarget(item)}
                        onShare={() => setShareTarget(item)}
                        onPreview={() => setPreviewTarget(item)}
                        onDelete={() => onDelete(item)}
                      />
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </section>
      </div>

      {dragging && (
        <div className="pointer-events-none absolute inset-0 z-30 flex items-center justify-center bg-gold/5 backdrop-blur-[1px]">
          <div className="rounded-2xl border-2 border-dashed border-gold/50 bg-vault-surface/90 px-10 py-8 text-center">
            <CloudUpload className="mx-auto h-8 w-8 text-gold" />
            <div className="mt-2 text-sm font-medium text-gold">松开以上传到当前目录</div>
          </div>
        </div>
      )}

      <NewFolderDialog
        open={newFolderOpen}
        onClose={() => setNewFolderOpen(false)}
        parentId={currentId}
        onCreated={onFolderCreated}
      />
      <RenameDialog item={renameTarget} onClose={() => setRenameTarget(null)} />
      <MoveDialog item={moveTarget} tree={tree} onClose={() => setMoveTarget(null)} />
      <CreateShareDialog file={shareTarget} onClose={() => setShareTarget(null)} />
      <PreviewModal file={previewTarget} onClose={() => setPreviewTarget(null)} />
      <UploadPanel />
    </div>
  );
}

function EmptyState({
  hasKeyword,
  onUpload,
  onNewFolder,
}: {
  hasKeyword: boolean;
  onUpload: () => void;
  onNewFolder: () => void;
}) {
  return (
    <div className="flex flex-col items-center justify-center gap-3 py-20 text-center">
      <div className="grid h-16 w-16 place-items-center rounded-2xl border border-vault-border bg-vault-surface text-vault-faint">
        {hasKeyword ? <Search className="h-7 w-7" /> : <FilePlus2 className="h-7 w-7" />}
      </div>
      <div>
        <div className="text-sm font-medium text-vault-text">
          {hasKeyword ? "未找到匹配的文件" : "此目录为空"}
        </div>
        <div className="mt-1 text-[12px] text-vault-faint">
          {hasKeyword ? "试试其他关键词" : "上传文件或新建文件夹开始管理你的私有云"}
        </div>
      </div>
      {!hasKeyword && (
        <div className="mt-1 flex gap-2">
          <button className="btn-gold h-9 px-4" onClick={onUpload}>
            <Upload className="h-4 w-4" /> 上传文件
          </button>
          <button className="btn-ghost h-9 px-4" onClick={onNewFolder}>
            <FolderPlus className="h-4 w-4" /> 新建文件夹
          </button>
        </div>
      )}
    </div>
  );
}

interface ItemActions {
  item: ChildItem;
  onOpen: () => void;
  onRename: () => void;
  onMove: () => void;
  onShare: () => void;
  onPreview: () => void;
  onDelete: () => void;
}

function ItemCard(props: ItemActions) {
  const { item } = props;
  return (
    <motion.div
      initial={{ opacity: 0, y: 6 }}
      animate={{ opacity: 1, y: 0 }}
      className="group relative flex cursor-pointer flex-col rounded-xl border border-vault-border bg-vault-surface/60 p-3 transition hover:border-gold/40 hover:bg-vault-raised"
      onDoubleClick={props.onOpen}
    >
      <div className="flex items-start justify-between">
        <div className="grid h-10 w-10 place-items-center rounded-lg bg-vault-base/60">
          <FileIconComponent mimeType={item.mimeType} name={item.name} isFolder={item.type === "folder"} className="h-6 w-6" />
        </div>
        <div className="flex opacity-0 transition group-hover:opacity-100">
          {item.type === "file" && (
            <>
              <IconBtn title="预览" onClick={props.onPreview}>
                <Eye className="h-3.5 w-3.5" />
              </IconBtn>
              <IconBtn title="分享" onClick={props.onShare}>
                <Share2 className="h-3.5 w-3.5" />
              </IconBtn>
            </>
          )}
          <IconBtn title="重命名" onClick={props.onRename}>
            <Pencil className="h-3.5 w-3.5" />
          </IconBtn>
          <IconBtn title="移动" onClick={props.onMove}>
            <FolderInput className="h-3.5 w-3.5" />
          </IconBtn>
          <IconBtn title="删除" onClick={props.onDelete} danger>
            <Trash2 className="h-3.5 w-3.5" />
          </IconBtn>
        </div>
      </div>
      <button className="mt-2.5 text-left" onClick={props.onOpen}>
        <div className="line-clamp-2 break-all text-[13px] font-medium text-vault-text">{item.name}</div>
      </button>
      <div className="mt-1 flex items-center justify-between text-[11px] text-vault-faint">
        <span>{item.type === "folder" ? "文件夹" : formatBytes(item.size)}</span>
        <span>{formatDateTime(item.updatedAt)}</span>
      </div>
    </motion.div>
  );
}

function ItemRow(props: ItemActions) {
  const { item } = props;
  return (
    <tr
      className="group border-t border-vault-border transition hover:bg-vault-raised/50"
      onDoubleClick={props.onOpen}
    >
      <td className="px-3 py-2">
        <button onClick={props.onOpen} className="flex min-w-0 items-center gap-2.5 text-left">
          <FileIconComponent mimeType={item.mimeType} name={item.name} isFolder={item.type === "folder"} />
          <span className="truncate text-vault-text">{item.name}</span>
        </button>
      </td>
      <td className="hidden px-3 py-2 text-right text-vault-muted sm:table-cell">
        {item.type === "folder" ? "—" : formatBytes(item.size)}
      </td>
      <td className="hidden px-3 py-2 text-vault-muted md:table-cell">{formatDateTime(item.updatedAt)}</td>
      <td className="px-3 py-2">
        <div className="flex items-center justify-end gap-0.5 opacity-0 transition group-hover:opacity-100">
          {item.type === "file" && (
            <>
              <IconBtn title="预览" onClick={props.onPreview}>
                <Eye className="h-4 w-4" />
              </IconBtn>
              <IconBtn title="下载" onClick={() => (window.location.href = api.files.downloadUrl(item.id))}>
                <Download className="h-4 w-4" />
              </IconBtn>
              <IconBtn title="分享" onClick={props.onShare}>
                <Share2 className="h-4 w-4" />
              </IconBtn>
            </>
          )}
          <IconBtn title="重命名" onClick={props.onRename}>
            <Pencil className="h-4 w-4" />
          </IconBtn>
          <IconBtn title="移动" onClick={props.onMove}>
            <FolderInput className="h-4 w-4" />
          </IconBtn>
          <IconBtn title="删除" onClick={props.onDelete} danger>
            <Trash2 className="h-4 w-4" />
          </IconBtn>
        </div>
      </td>
    </tr>
  );
}

function IconBtn({
  title,
  onClick,
  danger,
  children,
}: {
  title: string;
  onClick: (e: React.MouseEvent) => void;
  danger?: boolean;
  children: React.ReactNode;
}) {
  return (
    <button
      title={title}
      onClick={(e) => {
        e.stopPropagation();
        onClick(e);
      }}
      className={cn(
        "grid h-7 w-7 place-items-center rounded-md text-vault-faint transition hover:bg-vault-overlay",
        danger ? "hover:text-coral" : "hover:text-vault-text",
      )}
    >
      {children}
    </button>
  );
}
