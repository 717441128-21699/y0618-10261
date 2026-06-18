import { Router } from 'express'
import multer from 'multer'
import { check, saveChunk, merge } from '../services/upload.js'
import { asyncHandler, ok, fail } from '../utils/http.js'
import type { UploadCheckRequest } from '../../shared/types.js'

const router = Router()
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 64 * 1024 * 1024 },
})

router.post(
  '/check',
  asyncHandler((req, res) => {
    const body = req.body ?? {}
    const payload: UploadCheckRequest = {
      md5: String(body.md5 ?? ''),
      fileName: String(body.fileName ?? ''),
      size: Number(body.size ?? 0),
      parentId:
        body.parentId && body.parentId !== 'root'
          ? String(body.parentId)
          : null,
      chunkSize: Number(body.chunkSize ?? 5 * 1024 * 1024),
      totalChunks: Number(body.totalChunks ?? 0),
    }
    if (!payload.md5 || !payload.fileName || payload.size <= 0) {
      return fail(res, '参数缺失: md5/fileName/size')
    }
    if (payload.totalChunks <= 0) {
      return fail(res, 'totalChunks 必须 > 0')
    }
    ok(res, check(payload))
  }),
)

router.post(
  '/chunk',
  upload.single('chunk'),
  asyncHandler((req, res) => {
    const taskId = String(req.body?.taskId ?? '')
    const index = Number(req.body?.index ?? -1)
    if (!taskId || index < 0) return fail(res, '参数缺失: taskId/index')
    if (!req.file) return fail(res, '未收到分片数据')
    saveChunk(taskId, index, req.file.buffer)
    ok(res, { taskId, index, ok: true })
  }),
)

router.post(
  '/merge',
  asyncHandler((req, res) => {
    const taskId = String(req.body?.taskId ?? '')
    if (!taskId) return fail(res, '参数缺失: taskId')
    const result = merge(taskId)
    ok(res, result)
  }),
)

export default router
