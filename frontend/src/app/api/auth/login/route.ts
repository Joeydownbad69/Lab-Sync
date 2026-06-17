import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import bcrypt from 'bcryptjs'
import { prisma } from '@/lib/prisma'
import { signSession } from '@/lib/auth'
import { handleError, apiError } from '@/lib/errors'

const LoginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(1),
})

export async function POST(req: NextRequest) {
  try {
    const body = LoginSchema.parse(await req.json())

    const user = await prisma.user.findUnique({ where: { email: body.email.toLowerCase() } })
    if (!user) return apiError('Invalid credentials', 401)

    const valid = await bcrypt.compare(body.password, user.passwordHash)
    if (!valid) return apiError('Invalid credentials', 401)

    const token = signSession({ id: user.id, email: user.email, name: user.name ?? undefined, role: user.role })
    const res = NextResponse.json({
      ok: true,
      user: { id: user.id, email: user.email, name: user.name, role: user.role },
    })
    res.cookies.set('token', token, { httpOnly: true, path: '/', maxAge: 60 * 60 * 24, sameSite: 'lax' })
    return res
  } catch (err) {
    return handleError(err)
  }
}
