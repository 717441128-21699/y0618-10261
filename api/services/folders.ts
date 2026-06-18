import { query } from '../utils/query.js'
import { genId } from '../utils/id.js'
import { log } from '../utils/logger.js'
import type { FolderNode } from '../../shared/types.js'

interface FolderRow {
  id: string
  name: string
  parentId: string | null
  createdAt: string
  updatedAt: string
}

const COLS = `id, name, parent_id as parentId, created_at as createdAt, updated_at as updatedAt`

function rowToNode(r: FolderRow): FolderNode & { children: FolderNode[] } {
  return {
    id: r.id,
    name: r.name,
    parentId: r.parentId,
    createdAt: r.createdAt,
    updatedAt: r.updatedAt,
    children: [],
  }
}

export function getFolderTree(): FolderNode[] {
  const rows = query.all<FolderRow>(
    `SELECT ${COLS} FROM folders WHERE deleted_at IS NULL ORDER BY name ASC`,
  )

  const map = new Map<string, FolderNode & { children: FolderNode[] }>()
  for (const r of rows) map.set(r.id, rowToNode(r))

  const roots: FolderNode[] = []
  for (const node of map.values()) {
    if (node.parentId && map.has(node.parentId)) {
      map.get(node.parentId)!.children.push(node)
    } else {
      roots.push(node)
    }
  }
  return roots
}

export function getFolder(id: string): FolderRow | null {
  return query.get<FolderRow>(
    `SELECT ${COLS} FROM folders WHERE id = :id AND deleted_at IS NULL`,
    { id },
  )
}

export function createFolder(name: string, parentId: string | null): FolderRow {
  if (parentId && !getFolder(parentId)) {
    throw new Error('目标文件夹不存在')
  }
  const id = genId()
  query.run(
    `INSERT INTO folders (id, name, parent_id) VALUES (:id, :name, :parentId)`,
    { id, name, parentId },
  )
  const created = getFolder(id)!
  log({
    action: 'create_folder',
    itemType: 'folder',
    itemId: id,
    itemName: name,
    detail: { parentId },
  })
  return created
}

export function getDescendantFolderIds(id: string): string[] {
  const ids: string[] = []
  const stack = [id]
  while (stack.length) {
    const cur = stack.pop()!
    const children = query.all<{ id: string }>(
      `SELECT id FROM folders WHERE parent_id = :pid AND deleted_at IS NULL`,
      { pid: cur },
    )
    for (const c of children) {
      ids.push(c.id)
      stack.push(c.id)
    }
  }
  return ids
}
