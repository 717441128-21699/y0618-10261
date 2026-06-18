import fs from 'fs'
import { query } from '../utils/query.js'
import { genId } from '../utils/id.js'
import { log } from '../utils/logger.js'
import { mimeOf } from '../utils/mime.js'
import {
  storedExists,
  mergeChunks,
  ensureChunkDir,
  chunkPath,
  deleteChunkDir,
} from '../utils/storage.js'
import type {
  UploadCheckRequest,
  UploadCheckResponse,
} from '../../shared/types.js'

interface UploadTaskRow {
  id: string
  md5: string
  file_name: string
  size: number
  folder_id: string | null
  chunk_size: number
  total_chunks: number
  status: string
}

export function check(req: UploadCheckRequest): UploadCheckResponse {
  const { md5, fileName, size, parentId, chunkSize, totalChunks } = req

  const existing = query.get<{ id: string }>(
    `SELECT id FROM files WHERE md5 = :md5 AND deleted_at IS NULL LIMIT 1`,
    { md5 },
  )

  if (existing && storedExists(md5)) {
    const id = genId()
    query.run(
      `INSERT INTO files (id, name, folder_id, size, md5, storage_key, mime_type, total_chunks, chunk_size)
       VALUES (:id, :name, :folderId, :size, :md5, :storageKey, :mimeType, :totalChunks, :chunkSize)`,
      {
        id,
        name: fileName,
        folderId: parentId,
        size,
        md5,
        storageKey: md5,
        mimeType: mimeOf(fileName),
        totalChunks,
        chunkSize,
      },
    )
    log({
      action: 'instant_upload',
      itemType: 'file',
      itemId: id,
      itemName: fileName,
      detail: { md5, size },
    })
    return { taskId: '', instant: true, uploadedChunks: [], fileId: id }
  }

  const task = query.get<{ id: string }>(
    `SELECT id FROM upload_tasks WHERE md5 = :md5 AND status != 'done'
     ORDER BY created_at DESC LIMIT 1`,
    { md5 },
  )

  if (task) {
    const chunks = query.all<{ idx: number }>(
      `SELECT idx FROM chunks WHERE task_id = :tid ORDER BY idx ASC`,
      { tid: task.id },
    )
    return {
      taskId: task.id,
      instant: false,
      uploadedChunks: chunks.map((c) => c.idx),
    }
  }

  const taskId = genId()
  query.run(
    `INSERT INTO upload_tasks (id, md5, file_name, size, folder_id, chunk_size, total_chunks)
     VALUES (:id, :md5, :fileName, :size, :folderId, :chunkSize, :totalChunks)`,
    {
      id: taskId,
      md5,
      fileName,
      size,
      folderId: parentId,
      chunkSize,
      totalChunks,
    },
  )
  return { taskId, instant: false, uploadedChunks: [] }
}

export function saveChunk(taskId: string, index: number, buffer: Buffer): void {
  const task = query.get<{ id: string; total_chunks: number }>(
    `SELECT id, total_chunks FROM upload_tasks WHERE id = :id`,
    { id: taskId },
  )
  if (!task) throw new Error('上传任务不存在')
  if (index < 0 || index >= task.total_chunks) {
    throw new Error('分片索引越界')
  }
  ensureChunkDir(taskId)
  fs.writeFileSync(chunkPath(taskId, index), buffer)
  query.run(
    `INSERT OR REPLACE INTO chunks (task_id, idx, storage_path)
     VALUES (:tid, :idx, :path)`,
    { tid: taskId, idx: index, path: chunkPath(taskId, index) },
  )
}

export function merge(taskId: string): { fileId: string; instant: boolean } {
  const task = query.get<UploadTaskRow>(
    `SELECT * FROM upload_tasks WHERE id = :id`,
    { id: taskId },
  )
  if (!task) throw new Error('上传任务不存在')

  const chunkRows = query.all<{ idx: number }>(
    `SELECT idx FROM chunks WHERE task_id = :tid`,
    { tid: taskId },
  )
  if (chunkRows.length < task.total_chunks) {
    throw new Error(`分片不完整: ${chunkRows.length}/${task.total_chunks}`)
  }

  if (!storedExists(task.md5)) {
    mergeChunks(taskId, task.total_chunks, task.md5)
  }

  const id = genId()
  query.run(
    `INSERT INTO files (id, name, folder_id, size, md5, storage_key, mime_type, total_chunks, chunk_size)
     VALUES (:id, :name, :folderId, :size, :md5, :storageKey, :mimeType, :totalChunks, :chunkSize)`,
    {
      id,
      name: task.file_name,
      folderId: task.folder_id,
      size: task.size,
      md5: task.md5,
      storageKey: task.md5,
      mimeType: mimeOf(task.file_name),
      totalChunks: task.total_chunks,
      chunkSize: task.chunk_size,
    },
  )

  query.run(
    `UPDATE upload_tasks SET status = 'done', updated_at = datetime('now') WHERE id = :id`,
    { id: taskId },
  )
  deleteChunkDir(taskId)
  query.run(`DELETE FROM chunks WHERE task_id = :tid`, { tid: taskId })

  log({
    action: 'upload',
    itemType: 'file',
    itemId: id,
    itemName: task.file_name,
    detail: {
      md5: task.md5,
      size: task.size,
      totalChunks: task.total_chunks,
    },
  })
  return { fileId: id, instant: false }
}
