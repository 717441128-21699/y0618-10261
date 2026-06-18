import { db } from '../db.js'
import type { LogAction, ItemType } from '../../shared/types.js'

export interface LogInput {
  action: LogAction
  itemType?: ItemType | null
  itemId?: string | null
  itemName?: string | null
  detail?: Record<string, unknown> | null
  result?: 'success' | 'failed'
}

export function log(input: LogInput): void {
  try {
    db.prepare(
      `INSERT INTO logs (action, item_type, item_id, item_name, detail, result)
       VALUES (:action, :itemType, :itemId, :itemName, :detail, :result)`,
    ).run({
      action: input.action,
      itemType: input.itemType ?? null,
      itemId: input.itemId ?? null,
      itemName: input.itemName ?? null,
      detail: input.detail ? JSON.stringify(input.detail) : null,
      result: input.result ?? 'success',
    })
  } catch (e) {
    console.error('[logger] failed to write log', e)
  }
}
