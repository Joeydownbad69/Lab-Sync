import { NextResponse } from 'next/server'
import { ZodError } from 'zod'

export function apiError(message: string, status = 500) {
  return NextResponse.json({ error: message }, { status })
}

export function handleError(err: unknown) {
  if (err instanceof ZodError) {
    return NextResponse.json(
      { error: 'Validation failed', issues: err.flatten().fieldErrors },
      { status: 422 }
    )
  }
  if (err instanceof Error) {
    if (err.message === 'UNAUTHORIZED') return apiError('Unauthorized', 401)
    if (err.message === 'FORBIDDEN')    return apiError('Forbidden', 403)
    if (err.message === 'NOT_FOUND')    return apiError('Not found', 404)
    if (err.message === 'CONFLICT')     return apiError('Conflict', 409)
  }
  console.error('[API Error]', err)
  return apiError('Internal server error', 500)
}
