import { NextRequest, NextResponse } from 'next/server'
import { verifyToken } from '@/lib/auth'
import { prisma } from '@/lib/prisma'
import { apiError } from '@/lib/errors'

export async function GET(req: NextRequest) {
  const token = req.cookies.get('token')?.value
  if (!token) return apiError('Not authenticated', 401)

  const payload = verifyToken(token)
  if (!payload) return apiError('Invalid or expired session', 401)

  const user = await prisma.user.findUnique({
    where: { id: payload.sub },
    select: { id: true, email: true, name: true, role: true },
  })
  if (!user) return apiError('User not found', 404)

  return NextResponse.json({ ok: true, user })
}

export async function DELETE(req: NextRequest) {
  const res = NextResponse.json({ ok: true })
  res.cookies.set('token', '', { maxAge: 0, path: '/' })
  return res
}
