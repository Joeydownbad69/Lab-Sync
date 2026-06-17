import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { Prisma } from '@prisma/client';
import { prisma } from '@/lib/prisma';
import { handleError, apiError } from '@/lib/errors';
import { publishCommand } from '@/lib/mqtt';

const ReturnSchema = z.object({
  transactionId: z.string().cuid(),
  notes: z.string().optional(),
});

export async function POST(request: NextRequest) {
  try {
    const body = ReturnSchema.parse(await request.json());

    const updated = await prisma.$transaction(async (tx: Prisma.TransactionClient) => {
      const txn = await tx.transaction.findUnique({ where: { id: body.transactionId } });
      if (!txn) throw new Error('NOT_FOUND');
      if (txn.status === 'completed') return apiError('Already returned', 400);

      await tx.component.update({
        where: { id: txn.componentId },
        data: { quantityAvailable: { increment: 1 } },
      });

      return tx.transaction.update({
        where: { id: body.transactionId },
        data: { status: 'completed', returnedAt: new Date(), notes: body.notes },
        include: { component: true },
      });
    });

    publishCommand('lock').catch((e) =>
      console.error('[MQTT] Failed to send lock:', e)
    );

    return NextResponse.json(updated);
  } catch (err) {
    return handleError(err);
  }
}
