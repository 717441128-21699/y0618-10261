import { db } from '../db.js'

type BindVal = string | number | bigint | null | Uint8Array
export type Params = Record<string, BindVal>

function get<T>(sql: string, params?: Params): T | null {
  const stmt = db.prepare(sql)
  const row = params ? stmt.get(params) : stmt.get()
  return row === undefined ? null : (row as unknown as T)
}

function all<T>(sql: string, params?: Params): T[] {
  const stmt = db.prepare(sql)
  const rows = params ? stmt.all(params) : stmt.all()
  return rows as unknown as T[]
}

function run(sql: string, params?: Params): void {
  const stmt = db.prepare(sql)
  if (params) stmt.run(params)
  else stmt.run()
}

export const query = { get, all, run }
