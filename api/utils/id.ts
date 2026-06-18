import crypto from 'crypto'

export function genId(): string {
  return crypto.randomUUID()
}

const TOKEN_ALPHABET =
  'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789'

export function genToken(length = 16): string {
  const bytes = crypto.randomBytes(length)
  let out = ''
  for (let i = 0; i < length; i++) {
    out += TOKEN_ALPHABET[bytes[i] % TOKEN_ALPHABET.length]
  }
  return out
}

export function hashPassword(password: string): string {
  return crypto.createHash('sha256').update(password).digest('hex')
}

export function verifyPassword(password: string, hash: string | null): boolean {
  if (!hash) return true
  return hashPassword(password) === hash
}

export function md5Hash(buf: Buffer): string {
  return crypto.createHash('md5').update(buf).digest('hex')
}
