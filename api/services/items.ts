import { query } from '../utils/query.js'
import { log } from '../utils/logger.js'
import { getDescendantFolderIds } from './folders.js'
import type { ItemType, FileItem } from '../../shared/types.js'

export interface ChildItem {
  id: string
  name: string
  type: ItemType
  size: number
  mimeType: string
  md5: string
  createdAt: string
  updatedAt: string
}

export function listChildren(parentId: string | null): ChildItem[] {
  const folderRows = query.all<{ id: string; name: string; createdAt: string; updatedAt: string }>(
    `SELECT id, name, created_at as createdAt, updated_at as updatedAt
     FROM folders WHERE parent_id IS :parentId AND deleted_at IS NULL
     ORDER BY name ASC`,
    { parentId },
  )

  const fileRows = query.all<{
    id: string
    name: string
    size: number
    md5: string
    mimeType: string
    createdAt: string
    updatedAt: string
  }>(
    `SELECT id, name, size, md5, mime_type as mimeType, created_at as createdAt, updated_at as updatedAt
     FROM files WHERE folder_id IS :parentId AND deleted_at IS NULL
     ORDER BY name ASC`,
    { parentId },
  )

  const folders: ChildItem[] = folderRows.map((r) => ({
    id: r.id,
    name: r.name,
    type: 'folder',
    size: 0,
    mimeType: '',
    md5: '',
    createdAt: r.createdAt,
    updatedAt: r.updatedAt,
  }))
  const files: ChildItem[] = fileRows.map((r) => ({
    id: r.id,
    name: r.name,
    type: 'file',
    size: r.size,
    mimeType: r.mimeType,
    md5: r.md5,
    createdAt: r.createdAt,
    updatedAt: r.updatedAt,
  }))
  return [...folders, ...files]
}

export function renameItem(id: string, type: ItemType, name: string): void {
  const table = type === 'folder' ? 'folders' : 'files'
  query.run(
    `UPDATE ${table} SET name = :name, updated_at = datetime('now') WHERE id = :id`,
    { name, id },
  )
  log({
    action: 'rename',
    itemType: type,
    itemId: id,
    itemName: name,
    detail: { type },
  })
}

export function moveItem(
  id: string,
  type: ItemType,
  targetParentId: string | null,
): void {
  if (type === 'folder') {
    if (targetParentId) {
      if (id === targetParentId) throw new Error('不能将文件夹移动到自身')
      if (getDescendantFolderIds(id).includes(targetParentId)) {
        throw new Error('不能将文件夹移动到其子目录下')
      }
      if (!query.get<{ id: string }>(`SELECT id FROM folders WHERE id = :id AND deleted_at IS NULL`, { id: targetParentId })) {
        throw new Error('目标文件夹不存在')
      }
    }
    query.run(`UPDATE folders SET parent_id = :pid, updated_at = datetime('now') WHERE id = :id`, { pid: targetParentId, id })
  } else {
    if (targetParentId && !query.get<{ id: string }>(`SELECT id FROM folders WHERE id = :id AND deleted_at IS NULL`, { id: targetParentId })) {
      throw new Error('目标文件夹不存在')
    }
    query.run(`UPDATE files SET folder_id = :pid, updated_at = datetime('now') WHERE id = :id`, { pid: targetParentId, id })
  }
  log({
    action: 'move',
    itemType: type,
    itemId: id,
    detail: { targetParentId },
  })
}

export function deleteItem(id: string, type: ItemType): void {
  const table = type === 'folder' ? 'folders' : 'files'
  const row = query.get<{ name: string }>(`SELECT name FROM ${table} WHERE id = :id`, { id })
  query.run(`UPDATE ${table} SET deleted_at = datetime('now') WHERE id = :id`, { id })
  log({
    action: 'delete',
    itemType: type,
    itemId: id,
    itemName: row?.name ?? null,
  })
}

export function getFile(id: string): FileItem | null {
  return query.get<FileItem>(
    `SELECT id, name, folder_id as folderId, size, md5, mime_type as mimeType,
            total_chunks as totalChunks, chunk_size as chunkSize,
            created_at as createdAt, updated_at as updatedAt
     FROM files WHERE id = :id AND deleted_at IS NULL`,
    { id },
  )
}
