import path from 'path'
import fs from 'fs'
import { STORAGE_DIR, CHUNKS_DIR } from '../db.js'

export function storagePathFor(md5: string): string {
  return path.join(STORAGE_DIR, md5)
}

export function storedExists(md5: string): boolean {
  return fs.existsSync(storagePathFor(md5))
}

export function chunkDir(taskId: string): string {
  return path.join(CHUNKS_DIR, taskId)
}

export function chunkPath(taskId: string, index: number): string {
  return path.join(chunkDir(taskId), `chunk_${index}`)
}

export function ensureChunkDir(taskId: string): string {
  const dir = chunkDir(taskId)
  fs.mkdirSync(dir, { recursive: true })
  return dir
}

export function deleteChunkDir(taskId: string): void {
  const dir = chunkDir(taskId)
  fs.rmSync(dir, { recursive: true, force: true })
}

export function mergeChunks(
  taskId: string,
  totalChunks: number,
  destMd5: string,
): void {
  const dest = storagePathFor(destMd5)
  fs.mkdirSync(path.dirname(dest), { recursive: true })
  const tmp = `${dest}.tmp.${taskId}`
  // verify all chunks exist first
  for (let i = 0; i < totalChunks; i++) {
    if (!fs.existsSync(chunkPath(taskId, i))) {
      throw new Error(`missing chunk ${i}`)
    }
  }
  // append chunks synchronously into a tmp file, then rename atomically
  for (let i = 0; i < totalChunks; i++) {
    const buf = fs.readFileSync(chunkPath(taskId, i))
    if (i === 0) fs.writeFileSync(tmp, buf)
    else fs.appendFileSync(tmp, buf)
  }
  fs.renameSync(tmp, dest)
}

export function resolveSafePath(base: string, target: string): string {
  return path.join(base, target)
}
