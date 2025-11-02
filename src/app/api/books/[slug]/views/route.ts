import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { slugify } from '@/lib/slug';

export async function GET(_req: NextRequest, ctx: { params: Promise<{ slug: string }> }) {
  const { slug } = await ctx.params;
  const books = await prisma.book.findMany({ select: { id: true, title: true, totalViews: true } });
  const book = books.find((b) => slugify(b.title) === slug) || null;
  if (!book) return NextResponse.json({ error: 'Livro não encontrado' }, { status: 404 });
  // Use denormalized aggregate for performance
  return NextResponse.json({ count: book.totalViews || 0 });
}
