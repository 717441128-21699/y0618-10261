import { query } from '../utils/query.js'
import type { LogEntry, LogQuery, PagedResult } from '../../shared/types.js'

export function queryLogs(q: LogQuery): PagedResult<LogEntry> {
  const page = Math.max(1, q.page ?? 1)
  const pageSize = Math.min(200, Math.max(1, q.pageSize ?? 50))
  const offset = (page - 1) * pageSize

  const conditions: string[] = []
  const params: Record<string, string | number> = {}
  if (q.action) {
    conditions.push('action = :action')
    params.action = q.action
  }
  if (q.from) {
    conditions.push('created_at >= :from')
    params.from = q.from
  }
  if (q.to) {
    conditions.push('created_at <= :to')
    params.to = q.to
  }
  if (q.keyword) {
    conditions.push('(item_name LIKE :kw OR detail LIKE :kw)')
    params.kw = `%${q.keyword}%`
  }
  const where = conditions.length ? `WHERE ${conditions.join(' AND ')}` : ''

  const totalRow = query.get<{ c: number }>(
    `SELECT COUNT(*) as c FROM logs ${where}`,
    params,
  )
  const total = totalRow?.c ?? 0

  const rows = query.all<LogEntry>(
    `SELECT id, action, item_type as itemType, item_id as itemId, item_name as itemName,
            detail, result, created_at as createdAt
     FROM logs ${where}
     ORDER BY created_at DESC, id DESC
     LIMIT :limit OFFSET :offset`,
    { ...params, limit: pageSize, offset },
  )

  return { items: rows, total }
}
