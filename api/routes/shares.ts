import { Router, type Request, type Response } from 'express'
import {
  create,
  list,
  revoke,
  verify,
  resolveShareFile,
} from '../services/shares.js'
import { log } from '../utils/logger.js'
import { streamFile } from '../utils/stream.js'
import { asyncHandler, ok, fail } from '../utils/http.js'
import type { CreateShareRequest } from '../../shared/types.js'

const router = Router()

router.post(
  '/',
  asyncHandler((req, res) => {
    const body = req.body ?? {}
    const payload: CreateShareRequest = {
      fileId: String(body.fileId ?? ''),
      expiresInHours: Number(body.expiresInHours ?? 24),
      password: body.password ? String(body.password) : undefined,
    }
    if (!payload.fileId) return fail(res, '参数缺失: fileId')
    const share = create(payload.fileId, payload.expiresInHours, payload.password)
    ok(res, share, 201)
  }),
)

router.get(
  '/',
  asyncHandler((req, res) => {
    const status = (String(req.query?.status ?? 'active')) as
      | 'active'
      | 'expired'
      | 'all'
    ok(res, list(status === 'all' ? 'all' : status))
  }),
)

router.delete(
  '/:id',
  asyncHandler((req, res) => {
    revoke(String(req.params.id))
    ok(res, { id: req.params.id, revoked: true })
  }),
)

router.post(
  '/:token/verify',
  asyncHandler((req, res) => {
    const token = String(req.params.token)
    const password = req.body?.password ? String(req.body.password) : undefined
    try {
      const result = verify(token, password)
      ok(res, result)
    } catch (e) {
      return fail(res, (e as Error).message, 410)
    }
  }),
)

function streamShare(
  req: Request,
  res: Response,
  disposition: 'inline' | 'attachment',
): void {
  const token = String(req.params.token)
  const info = resolveShareFile(token)
  if (!info) {
    fail(res, '链接不存在或已失效', 410)
    return
  }
  const pwHeader = (req.headers["x-share-password"] as string | undefined) ?? undefined
  const pwQuery = typeof req.query.p === "string" ? (req.query.p as string) : undefined
  const password = pwHeader ?? pwQuery
  const row = verify(token, password)
  if (!row.ok) {
    fail(res, '提取码错误', 403)
    return
  }
  streamFile(res, info.md5, info.fileName, info.mimeType, disposition)
  log({
    action: disposition === 'attachment' ? 'download' : 'preview',
    itemType: 'file',
    itemName: info.fileName,
    detail: { via: 'share', token },
  })
}

router.get(
  '/:token/preview',
  asyncHandler((req, res) => streamShare(req, res, 'inline')),
)

router.get(
  '/:token/download',
  asyncHandler((req, res) => streamShare(req, res, 'attachment')),
)

export default router
