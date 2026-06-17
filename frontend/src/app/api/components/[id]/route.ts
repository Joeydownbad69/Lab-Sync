import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { prisma } from '@/lib/prisma';
import { handleError, apiError } from '@/lib/errors';

const UpdateComponentSchema = z.object({
  name: z.string().min(1).optional(),
  description: z.string().optional(),
  location: z.string().min(1).optional(),
  quantityTotal: z.number().int().min(0).optional(),
  quantityAvailable: z.number().int().min(0).optional(),
});

export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const component = await prisma.component.findUnique({ where: { id } });
    if (!component) return apiError('Component not found', 404);
    return NextResponse.json(component);
  } catch (err) {
    return handleError(err);
  }
}

export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const body = UpdateComponentSchema.parse(await request.json());
    const component = await prisma.component.update({ where: { id }, data: body });
    return NextResponse.json(component);
  } catch (err) {
    return handleError(err);
  }
}

export async function DELETE(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    await prisma.component.delete({ where: { id } });
    return new NextResponse(null, { status: 204 });
  } catch (err) {
    return handleError(err);
  }
}
