/**
 * This is the API server
 */

import express, {
  type Request,
  type Response,
  type NextFunction,
} from 'express'
import cors from 'cors'
import dotenv from 'dotenv'

import foldersRoutes from './routes/folders.js'
import itemsRoutes from './routes/items.js'
import uploadRoutes from './routes/upload.js'
import sharesRoutes from './routes/shares.js'
import logsRoutes from './routes/logs.js'
import filesRoutes from './routes/files.js'

dotenv.config()

const app: express.Application = express()

app.use(cors())
app.use(express.json({ limit: '10mb' }))
app.use(express.urlencoded({ extended: true, limit: '10mb' }))

app.get('/api/health', (_req: Request, res: Response): void => {
  res.status(200).json({ success: true, data: { status: 'ok' } })
})

app.use('/api/folders', foldersRoutes)
app.use('/api/items', itemsRoutes)
app.use('/api/upload', uploadRoutes)
app.use('/api/shares', sharesRoutes)
app.use('/api/logs', logsRoutes)
app.use('/api/files', filesRoutes)

app.use((error: Error, _req: Request, res: Response, _next: NextFunction) => {
  console.error('[api] error:', error)
  res.status(500).json({ success: false, error: error.message || 'Server internal error' })
})

app.use((_req: Request, res: Response) => {
  res.status(404).json({ success: false, error: 'API not found' })
})

export default app
