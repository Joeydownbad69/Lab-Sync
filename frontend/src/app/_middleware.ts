import { NextResponse } from 'next/server'
import type { NextRequest } from 'next/server'

export function middleware(req: NextRequest) {
  const publicPaths = ['/', '/login', '/signup', '/api/auth/login', '/api/auth/signup']
  const path = req.nextUrl.pathname
  if (publicPaths.includes(path)) return NextResponse.next()
  // Check for cookie token (very basic guard)
  const token = req.cookies.get('token')?.value
  if (!token) {
    const url = req.nextUrl.clone()
    url.pathname = '/login'
    return NextResponse.redirect(url)
  }
  return NextResponse.next()
}

export const config = { matcher: '/((?!.*api/auth).*)' }
