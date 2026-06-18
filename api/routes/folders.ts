import { Router } from 'express'
import { getFolderTree, createFolder } from '../services/folders.js'
import { asyncHandler, ok, fail } from '../utils/http.js'

const router = Router()

router.get(
  '/tree',
  asyncHandler((_req, res) => {
    ok(res, getFolderTree())
  }),
)

router.post(
  '/',
  asyncHandler((req, res) => {
    const name = String(req.body?.name ?? '').trim()
    const parentId =
      req.body?.parentId && req.body.parentId !== 'root'
        ? String(req.body.parentId)
        : null
    if (!name) return fail(res, '文件夹名称不能为空')
    const folder = createFolder(name, parentId)
    ok(res, folder, 201)
  }),
)

export default router
