import bcrypt from 'bcryptjs'

export type UserRole = 'student' | 'staff' | 'admin'

export interface User {
  id: string
  email: string
  passwordHash: string
  name?: string
  role: UserRole
}

// In-memory user store (seed with an admin)
export const usersStore: User[] = []

async function ensureSeed() {
  if (usersStore.length === 0) {
    const pass = 'admin123'
    const hash = await bcrypt.hash(pass, 10)
    usersStore.push({ id: 'u-admin', email: 'admin@labsync.local', passwordHash: hash, name: 'Admin', role: 'admin' })
  }
}

export async function seedUsersIfNeeded() {
  await ensureSeed()
}

export async function findUserByEmail(email: string) {
  await seedUsersIfNeeded()
  return usersStore.find((u) => u.email.toLowerCase() === email.toLowerCase()) || null
}

export async function addUser(u: { email: string; password: string; name?: string; role: UserRole }) {
  await ensureSeed()
  const existing = await findUserByEmail(u.email)
  if (existing) throw new Error('User already exists')
  const passwordHash = await bcrypt.hash(u.password, 10)
  const user: User = { id: `u-${Date.now()}`, email: u.email, passwordHash, name: u.name, role: u.role }
  usersStore.push(user)
  return user
}

export async function verifyUser(email: string, password: string) {
  const user = await findUserByEmail(email)
  if (!user) return null
  const ok = await bcrypt.compare(password, user.passwordHash)
  if (!ok) return null
  return user
}
