import jwt from 'jsonwebtoken'

const SECRET = process.env.JWT_SECRET || process.env.NEXTAUTH_SECRET || 'dev-secret'

export type SessionPayload = {
  sub: string
  email: string
  role: string
  name?: string
  iat?: number
  exp?: number
}

export type SignableUser = {
  id: string
  email: string
  role: string
  name?: string | null
}

export function signSession(user: SignableUser) {
  const payload: SessionPayload = {
    sub: user.id,
    email: user.email,
    role: user.role,
    name: user.name ?? undefined,
  }
  return jwt.sign(payload, SECRET, { expiresIn: '24h' })
}

export function verifyToken(token: string): SessionPayload | null {
  try {
    return jwt.verify(token, SECRET) as SessionPayload
  } catch {
    return null
  }
}
