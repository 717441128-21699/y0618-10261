import { Router } from 'express'
import {
  listChildren,
  renameItem,
  moveItem,
  deleteItem,
} from '../services/items.js'
import { asyncHandler, ok, fail } from '../utils/http.js'
import type { ItemType } from '../../shared/types.js'

const router = Router()

function parseParentId(v: unknown): string | null {
  if (!v || v === 'root' || v === '') return null
  return String(v)
}

router.get(
  '/',
  asyncHandler((req, res) => {
    const parentId = parseParentId(req.query.parentId)
    ok(res, listChildren(parentId))
  }),
)

router.patch(
  '/:id/rename',
  asyncHandler((req, res) => {
    const id = String(req.params.id)
    const type = String(req.body?.type) as ItemType
    const name = String(req.body?.name ?? '').trim()
    if (!name) return fail(res, '名称不能为空')
    if (type !== 'folder' && type !== 'file') return fail(res, '类型非法')
    renameItem(id, type, name)
    ok(res, { id, name, type })
  }),
)

router.patch(
  '/:id/move',
  asyncHandler((req, res) => {
    const id = String(req.params.id)
    const type = String(req.body?.type) as ItemType
    const targetParentId = parseParentId(req.body?.targetParentId)
    if (type !== 'folder' && type !== 'file') return fail(res, '类型非法')
    moveItem(id, type, targetParentId)
    ok(res, { id, targetParentId, type })
  }),
)

router.delete(
  '/:id',
  asyncHandler((req, res) => {
    const id = String(req.params.id)
    const type = String(req.query?.type ?? req.body?.type) as ItemType
    if (type !== 'folder' && type !== 'file') return fail(res, '类型非法')
    deleteItem(id, type)
    ok(res, { id, type })
  }),
)

export default router
