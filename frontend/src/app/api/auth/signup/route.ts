import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import bcrypt from 'bcryptjs'
import { prisma } from '@/lib/prisma'
import { signSession } from '@/lib/auth'
import { handleError, apiError } from '@/lib/errors'

const SignupSchema = z.object({
  email: z.string().email(),
  password: z.string().min(8, 'Password must be at least 8 characters'),
  name: z.string().min(1).optional(),
  role: z.enum(['student', 'staff']).default('student'),
})

export async function POST(req: NextRequest) {
  try {
    const body = SignupSchema.parse(await req.json())

    const existing = await prisma.user.findUnique({ where: { email: body.email.toLowerCase() } })
    if (existing) return apiError('Email already in use', 409)

    const passwordHash = await bcrypt.hash(body.password, 12)
    const user = await prisma.user.create({
      data: {
        email: body.email.toLowerCase(),
        passwordHash,
        name: body.name,
        role: body.role,
      },
    })

    const token = signSession(user)
    const res = NextResponse.json(
      { ok: true, user: { id: user.id, email: user.email, name: user.name, role: user.role } },
      { status: 201 }
    )
    res.cookies.set('token', token, { httpOnly: true, path: '/', maxAge: 60 * 60 * 24, sameSite: 'lax' })
    return res
  } catch (err) {
    return handleError(err)
  }
}
