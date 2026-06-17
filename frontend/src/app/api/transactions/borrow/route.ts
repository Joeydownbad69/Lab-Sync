import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { Prisma } from '@prisma/client';
import { prisma } from '@/lib/prisma';
import { handleError, apiError } from '@/lib/errors';
import { publishCommand } from '@/lib/mqtt';

const BorrowSchema = z.object({
  userId: z.string().cuid(),
  componentId: z.string().cuid(),
  dueDate: z.string().datetime().optional(),
  notes: z.string().optional(),
});

export async function POST(request: NextRequest) {
  try {
    const body = BorrowSchema.parse(await request.json());

    const transaction = await prisma.$transaction(async (tx: Prisma.TransactionClient) => {
      const component = await tx.component.findUnique({ where: { id: body.componentId } });
      if (!component) throw new Error('NOT_FOUND');
      if (component.quantityAvailable <= 0) {
        return NextResponse.json({ error: 'Component not available' }, { status: 400 });
      }

      await tx.component.update({
        where: { id: body.componentId },
        data: { quantityAvailable: { decrement: 1 } },
      });

      return tx.transaction.create({
        data: {
          userId: body.userId,
          componentId: body.componentId,
          type: 'borrow',
          status: 'approved',
          dueDate: body.dueDate ? new Date(body.dueDate) : undefined,
          notes: body.notes,
        },
        include: { component: true, user: { select: { id: true, name: true, email: true } } },
      });
    });

    publishCommand('unlock').catch((e) =>
      console.error('[MQTT] Failed to send unlock:', e)
    );

    return NextResponse.json(transaction, { status: 201 });
  } catch (err) {
    return handleError(err);
  }
}
