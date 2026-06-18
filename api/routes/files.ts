import { Router, type Request, type Response } from 'express'
import { getFile } from '../services/items.js'
import { log } from '../utils/logger.js'
import { streamFile } from '../utils/stream.js'
import { asyncHandler, fail } from '../utils/http.js'

const router = Router()

function serve(req: Request, res: Response, disposition: 'inline' | 'attachment'): void {
  const file = getFile(String(req.params.id))
  if (!file) {
    fail(res, '文件不存在', 404)
    return
  }
  log({
    action: disposition === 'attachment' ? 'download' : 'preview',
    itemType: 'file',
    itemId: file.id,
    itemName: file.name,
  })
  streamFile(res, file.md5, file.name, file.mimeType, disposition)
}

router.get('/:id/preview', asyncHandler((req, res) => serve(req, res, 'inline')))

router.get(
  '/:id/download',
  asyncHandler((req, res) => serve(req, res, 'attachment')),
)

export default router
