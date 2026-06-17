import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { prisma } from '@/lib/prisma';
import { handleError } from '@/lib/errors';

const CreateScheduleSchema = z.object({
  componentId: z.string().cuid(),
  assignedToId: z.string().cuid().optional(),
  startTime: z.string().datetime(),
  endTime: z.string().datetime(),
  notes: z.string().optional(),
});

export async function GET() {
  try {
    const schedules = await prisma.schedule.findMany({
      orderBy: { startTime: 'asc' },
      include: {
        component: { select: { id: true, name: true, location: true } },
        assignedTo: { select: { id: true, name: true, email: true } },
      },
    });
    return NextResponse.json(schedules);
  } catch (err) {
    return handleError(err);
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = CreateScheduleSchema.parse(await request.json());
    const start = new Date(body.startTime);
    const end = new Date(body.endTime);

    const conflict = await prisma.schedule.findFirst({
      where: {
        componentId: body.componentId,
        status: 'scheduled',
        startTime: { lt: end },
        endTime: { gt: start },
      },
    });
    if (conflict) {
      return NextResponse.json({ error: 'Schedule conflict with an existing booking' }, { status: 409 });
    }

    const schedule = await prisma.schedule.create({
      data: {
        componentId: body.componentId,
        assignedToId: body.assignedToId,
        startTime: start,
        endTime: end,
        notes: body.notes,
      },
      include: { component: true },
    });
    return NextResponse.json(schedule, { status: 201 });
  } catch (err) {
    return handleError(err);
  }
}
