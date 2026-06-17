import { NextResponse } from 'next/server'
import { getGatewayState } from '@/lib/mqtt'

export async function GET() {
  const state = getGatewayState()
  return NextResponse.json(state)
}
