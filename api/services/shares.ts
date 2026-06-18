import { query } from '../utils/query.js'
import { genId, genToken, hashPassword, verifyPassword } from '../utils/id.js'
import { log } from '../utils/logger.js'
import { isPreviewable } from '../utils/mime.js'
import type { Share, CreateShareRequest } from '../../shared/types.js'

interface ShareRow {
  id: string
  token: string
  fileId: string
  fileName: string
  passwordProtected: number
  expiresAt: string | null
  accessCount: number
  revoked: number
  createdAt: string
}

function mapRow(r: ShareRow): Share {
  return {
    id: r.id,
    token: r.token,
    fileId: r.fileId,
    fileName: r.fileName,
    passwordProtected: !!r.passwordProtected,
    expiresAt: r.expiresAt,
    accessCount: r.accessCount,
    revoked: !!r.revoked,
    createdAt: r.createdAt,
  }
}

const SELECT = `
  SELECT s.id, s.token, s.file_id as fileId, f.name as fileName,
         CASE WHEN s.password_hash IS NOT NULL THEN 1 ELSE 0 END as passwordProtected,
         s.expires_at as expiresAt, s.access_count as accessCount,
         s.revoked, s.created_at as createdAt
  FROM shares s JOIN files f ON f.id = s.file_id
`

export function create(
  fileId: string,
  expiresInHours: number,
  password?: string,
): Share {
  const file = query.get<{ id: string; name: string }>(
    `SELECT id, name FROM files WHERE id = :id AND deleted_at IS NULL`,
    { id: fileId },
  )
  if (!file) throw new Error('文件不存在')

  const id = genId()
  const token = genToken(16)
  const passwordHash = password ? hashPassword(password) : null
  const expiresAt =
    expiresInHours > 0
      ? new Date(Date.now() + expiresInHours * 3600 * 1000)
          .toISOString()
          .replace('T', ' ')
          .replace(/\.\d+Z$/, '')
      : null

  query.run(
    `INSERT INTO shares (id, token, file_id, password_hash, expires_at)
     VALUES (:id, :token, :fileId, :passwordHash, :expiresAt)`,
    { id, token, fileId, passwordHash, expiresAt },
  )

  log({
    action: 'share',
    itemType: 'file',
    itemId: fileId,
    itemName: file.name,
    detail: { expiresInHours, hasPassword: !!password },
  })

  return mapRow(query.get<ShareRow>(`${SELECT} WHERE s.id = :id`, { id })!)
}

export function list(status: 'active' | 'expired' | 'all'): Share[] {
  let where = ''
  if (status === 'active') {
    where = `WHERE s.revoked = 0 AND (s.expires_at IS NULL OR s.expires_at > datetime('now'))`
  } else if (status === 'expired') {
    where = `WHERE s.revoked = 1 OR (s.expires_at IS NOT NULL AND s.expires_at <= datetime('now'))`
  }
  return query
    .all<ShareRow>(`${SELECT} ${where} ORDER BY s.created_at DESC`)
    .map(mapRow)
}

export function revoke(id: string): void {
  const row = query.get<{ fileId: string }>(
    `SELECT file_id as fileId FROM shares WHERE id = :id`,
    { id },
  )
  query.run(`UPDATE shares SET revoked = 1 WHERE id = :id`, { id })
  log({
    action: 'share',
    itemType: 'file',
    itemId: row?.fileId ?? null,
    detail: { revoked: true },
  })
}

export interface VerifyResult {
  ok: boolean
  fileName: string
  mimeType: string
  size: number
  previewable: boolean
  expiresAt: string | null
  accessCount: number
  passwordRequired: boolean
}

export function verify(token: string, password?: string): VerifyResult {
  const row = query.get<ShareRow>(`${SELECT} WHERE s.token = :token`, { token })
  if (!row) throw new Error('分享链接不存在')
  if (row.revoked) throw new Error('该链接已被吊销')
  if (row.expiresAt && new Date(row.expiresAt + 'Z').getTime() <= Date.now()) {
    throw new Error('该链接已过期')
  }
  const pwRow = query.get<{ h: string | null }>(
    `SELECT password_hash as h FROM shares WHERE id = :id`,
    { id: row.id },
  )
  const passwordRequired = !!pwRow?.h
  if (passwordRequired && !verifyPassword(password ?? '', pwRow!.h)) {
    return {
      ok: false,
      fileName: row.fileName,
      mimeType: '',
      size: 0,
      previewable: false,
      expiresAt: row.expiresAt,
      accessCount: row.accessCount,
      passwordRequired: true,
    }
  }
  query.run(
    `UPDATE shares SET access_count = access_count + 1 WHERE id = :id`,
    { id: row.id },
  )
  const file = query.get<{ name: string; size: number; mimeType: string }>(
    `SELECT name, size, mime_type as mimeType FROM files WHERE id = :id`,
    { id: row.fileId },
  )!
  return {
    ok: true,
    fileName: file.name,
    mimeType: file.mimeType,
    size: file.size,
    previewable: isPreviewable(file.mimeType),
    expiresAt: row.expiresAt,
    accessCount: row.accessCount + 1,
    passwordRequired: false,
  }
}

export function resolveShareFile(token: string): {
  md5: string
  fileName: string
  mimeType: string
} | null {
  const row = query.get<{
    md5: string
    fileName: string
    mimeType: string
    revoked: number
    expiresAt: string | null
  }>(
    `SELECT f.md5 as md5, f.name as fileName, f.mime_type as mimeType, s.revoked, s.expires_at as expiresAt
     FROM shares s JOIN files f ON f.id = s.file_id WHERE s.token = :token`,
    { token },
  )
  if (!row) return null
  if (row.revoked) return null
  if (row.expiresAt && new Date(row.expiresAt + 'Z').getTime() <= Date.now()) return null
  return { md5: row.md5, fileName: row.fileName, mimeType: row.mimeType }
}
