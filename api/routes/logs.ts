import { Router } from 'express'
import { queryLogs } from '../services/logs.js'
import { asyncHandler, ok } from '../utils/http.js'
import type { LogQuery } from '../../shared/types.js'

const router = Router()

function str(v: unknown): string | undefined {
  if (v === undefined || v === null) return undefined
  if (Array.isArray(v)) return String(v[0])
  return String(v)
}

router.get(
  '/',
  asyncHandler((req, res) => {
    const q: LogQuery = {
      action: str(req.query.action) as LogQuery['action'],
      from: str(req.query.from),
      to: str(req.query.to),
      keyword: str(req.query.keyword),
      page: Number(str(req.query.page) ?? 1),
      pageSize: Number(str(req.query.pageSize) ?? 50),
    }
    ok(res, queryLogs(q))
  }),
)

export default router
