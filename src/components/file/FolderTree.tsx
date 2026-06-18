import { useState } from "react";
import { ChevronRight, Folder as FolderIcon, FolderOpen, HardDrive } from "lucide-react";
import type { FolderNode } from "@shared/types";
import { cn } from "@/lib/utils";

interface FolderTreeProps {
  tree: FolderNode[];
  currentId: string | null;
  onSelect: (id: string | null) => void;
}

function TreeItem({
  node,
  depth,
  currentId,
  onSelect,
  collapsed,
  toggle,
}: {
  node: FolderNode;
  depth: number;
  currentId: string | null;
  onSelect: (id: string | null) => void;
  collapsed: Set<string>;
  toggle: (id: string) => void;
}) {
  const hasChildren = !!node.children?.length;
  const isCollapsed = collapsed.has(node.id);
  const isActive = currentId === node.id;

  return (
    <div>
      <div
        className={cn(
          "group flex items-center gap-1 rounded-lg py-1.5 pr-2 text-[13px] transition-colors",
          isActive ? "bg-gold/10 text-gold" : "text-vault-muted hover:bg-vault-raised hover:text-vault-text",
        )}
        style={{ paddingLeft: 6 + depth * 14 }}
      >
        <button
          onClick={() => hasChildren && toggle(node.id)}
          className={cn(
            "grid h-4 w-4 shrink-0 place-items-center rounded transition",
            hasChildren ? "text-vault-faint hover:text-vault-text" : "opacity-0",
          )}
        >
          <ChevronRight className={cn("h-3.5 w-3.5 transition-transform", !isCollapsed && "rotate-90")} />
        </button>
        <button
          onClick={() => onSelect(node.id)}
          className="flex min-w-0 flex-1 items-center gap-1.5"
        >
          {isActive ? (
            <FolderOpen className="h-4 w-4 shrink-0 text-gold" />
          ) : (
            <FolderIcon className="h-4 w-4 shrink-0 text-gold/70" />
          )}
          <span className="truncate">{node.name}</span>
        </button>
      </div>
      {hasChildren && !isCollapsed && (
        <div>
          {node.children!.map((child) => (
            <TreeItem
              key={child.id}
              node={child}
              depth={depth + 1}
              currentId={currentId}
              onSelect={onSelect}
              collapsed={collapsed}
              toggle={toggle}
            />
          ))}
        </div>
      )}
    </div>
  );
}

export default function FolderTree({ tree, currentId, onSelect }: FolderTreeProps) {
  const [collapsed, setCollapsed] = useState<Set<string>>(new Set());
  const toggle = (id: string) =>
    setCollapsed((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });

  const rootActive = currentId === null;

  return (
    <div className="flex h-full flex-col">
      <div className="px-4 pb-2 pt-4">
        <div className="text-[11px] font-semibold uppercase tracking-wider text-vault-faint">
          目录树
        </div>
      </div>
      <div className="scrollbar-thin min-h-0 flex-1 overflow-y-auto px-2 pb-4">
        <button
          onClick={() => onSelect(null)}
          className={cn(
            "mb-1 flex w-full items-center gap-1.5 rounded-lg px-2 py-1.5 text-[13px] transition-colors",
            rootActive
              ? "bg-gold/10 text-gold"
              : "text-vault-muted hover:bg-vault-raised hover:text-vault-text",
          )}
        >
          <HardDrive className={cn("h-4 w-4 shrink-0", rootActive ? "text-gold" : "text-gold/70")} />
          <span>全部文件</span>
        </button>
        {tree.map((node) => (
          <TreeItem
            key={node.id}
            node={node}
            depth={0}
            currentId={currentId}
            onSelect={onSelect}
            collapsed={collapsed}
            toggle={toggle}
          />
        ))}
        {tree.length === 0 && (
          <div className="px-2 py-6 text-center text-[12px] text-vault-faint">
            暂无文件夹
            <br />
            点击工具栏「新建文件夹」
          </div>
        )}
      </div>
    </div>
  );
}
