import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { prisma } from '@/lib/prisma';
import { handleError } from '@/lib/errors';

const CreateComponentSchema = z.object({
  name: z.string().min(1),
  description: z.string().optional(),
  location: z.string().min(1),
  quantity: z.number().int().min(0),
});

export async function GET() {
  try {
    const components = await prisma.component.findMany({ orderBy: { createdAt: 'desc' } });
    return NextResponse.json(components);
  } catch (err) {
    return handleError(err);
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = CreateComponentSchema.parse(await request.json());
    const component = await prisma.component.create({
      data: {
        name: body.name,
        description: body.description,
        location: body.location,
        quantityTotal: body.quantity,
        quantityAvailable: body.quantity,
        qrCodeValue: `component:${Date.now()}`,
      },
    });
    return NextResponse.json(component, { status: 201 });
  } catch (err) {
    return handleError(err);
  }
}
