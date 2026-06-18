import type { FolderNode } from "@shared/types";

export function flattenTree(nodes: FolderNode[]): Map<string, { node: FolderNode; parentId: string | null }> {
  const map = new Map<string, { node: FolderNode; parentId: string | null }>();
  function walk(list: FolderNode[], parentId: string | null) {
    for (const n of list) {
      map.set(n.id, { node: n, parentId });
      if (n.children?.length) walk(n.children, n.id);
    }
  }
  walk(nodes, null);
  return map;
}

export function findPath(tree: FolderNode[], targetId: string | null): FolderNode[] {
  if (!targetId) return [];
  const flat = flattenTree(tree);
  const path: FolderNode[] = [];
  let cur = flat.get(targetId);
  while (cur) {
    path.unshift(cur.node);
    cur = cur.parentId ? flat.get(cur.parentId) : undefined;
  }
  return path;
}

export function insertIntoTree(tree: FolderNode[], folder: FolderNode): FolderNode[] {
  function clone(list: FolderNode[]): FolderNode[] {
    return list.map((n) => ({ ...n, children: n.children?.length ? clone(n.children) : [] }));
  }
  const next = clone(tree);
  if (!folder.parentId) {
    return [...next, { ...folder, children: [] }].sort((a, b) => a.name.localeCompare(b.name));
  }
  function insert(list: FolderNode[]): boolean {
    for (const n of list) {
      if (n.id === folder.parentId) {
        n.children = [...(n.children ?? []), { ...folder, children: [] }].sort((a, b) =>
          a.name.localeCompare(b.name),
        );
        return true;
      }
      if (n.children?.length && insert(n.children)) return true;
    }
    return false;
  }
  insert(next);
  return next;
}

export function removeFromTree(tree: FolderNode[], id: string): FolderNode[] {
  function filter(list: FolderNode[]): FolderNode[] {
    return list
      .filter((n) => n.id !== id)
      .map((n) => ({ ...n, children: n.children?.length ? filter(n.children) : [] }));
  }
  return filter(tree);
}
