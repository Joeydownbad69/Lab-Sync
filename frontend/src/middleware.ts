import { NextResponse } from 'next/server'
import type { NextRequest } from 'next/server'
import { verifyToken } from '@/lib/auth'

const PUBLIC_PATHS = [
  '/landing',
  '/login',
  '/signup',
  '/api/auth/login',
  '/api/auth/signup',
]

const STAFF_ONLY_PATHS = ['/inventory', '/transactions', '/schedule', '/dashboard']
const STUDENT_PATHS = ['/student']

export function middleware(req: NextRequest) {
  const { pathname } = req.nextUrl

  if (PUBLIC_PATHS.some((p) => pathname.startsWith(p))) return NextResponse.next()
  if (pathname.startsWith('/_next') || pathname.startsWith('/favicon')) return NextResponse.next()

  const token = req.cookies.get('token')?.value
  if (!token) {
    const url = req.nextUrl.clone()
    url.pathname = '/landing'
    return NextResponse.redirect(url)
  }

  const payload = verifyToken(token)
  if (!payload) {
    const url = req.nextUrl.clone()
    url.pathname = '/landing'
    const res = NextResponse.redirect(url)
    res.cookies.set('token', '', { maxAge: 0, path: '/' })
    return res
  }

  const role = payload.role

  if (STAFF_ONLY_PATHS.some((p) => pathname.startsWith(p)) && role === 'student') {
    const url = req.nextUrl.clone()
    url.pathname = '/student'
    return NextResponse.redirect(url)
  }

  const res = NextResponse.next()
  res.headers.set('x-user-id', payload.sub)
  res.headers.set('x-user-role', role)
  return res
}

export const config = {
  matcher: ['/((?!_next/static|_next/image|favicon.ico).*)'],
}
