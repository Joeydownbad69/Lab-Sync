import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { publishCommand } from '@/lib/mqtt'
import { handleError } from '@/lib/errors'

const CommandSchema = z.object({
  command: z.enum(['lock', 'unlock']),
})

export async function POST(request: NextRequest) {
  try {
    const { command } = CommandSchema.parse(await request.json())
    await publishCommand(command)
    return NextResponse.json({ ok: true, command })
  } catch (err) {
    return handleError(err)
  }
}
