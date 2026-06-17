import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { handleError } from '@/lib/errors';

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const userId = searchParams.get('userId');
    const status = searchParams.get('status');

    const transactions = await prisma.transaction.findMany({
      where: {
        ...(userId ? { userId } : {}),
        ...(status ? { status: status as any } : {}),
      },
      orderBy: { createdAt: 'desc' },
      include: {
        component: { select: { id: true, name: true, location: true } },
        user: { select: { id: true, name: true, email: true, role: true } },
      },
    });
    return NextResponse.json(transactions);
  } catch (err) {
    return handleError(err);
  }
}
