import fs from 'fs'
import type { Response } from 'express'
import { storagePathFor } from './storage.js'

export function streamFile(
  res: Response,
  md5: string,
  fileName: string,
  mimeType: string,
  disposition: 'inline' | 'attachment',
): boolean {
  const p = storagePathFor(md5)
  if (!fs.existsSync(p)) {
    res.status(404).json({ success: false, error: '物理文件缺失' })
    return false
  }
  const encoded = encodeURIComponent(fileName)
  res.setHeader('Content-Type', mimeType || 'application/octet-stream')
  res.setHeader(
    'Content-Disposition',
    `${disposition}; filename*=UTF-8''${encoded}`,
  )
  const stat = fs.statSync(p)
  res.setHeader('Content-Length', stat.size)
  res.setHeader('Accept-Ranges', 'bytes')
  fs.createReadStream(p).pipe(res)
  return true
}
