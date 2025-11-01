import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/authOptions";
import prisma from "@/lib/prisma";

// GET /api/notifications?cursor=isoString&limit=20
export async function GET(req: NextRequest) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) return NextResponse.json([], { status: 200 });
  const { searchParams } = new URL(req.url);
  const limit = Math.min(Math.max(parseInt(searchParams.get("limit") || "20", 10), 1), 50);
  const cursor = searchParams.get("cursor");
  const createdAtCursor = cursor ? new Date(cursor) : null;

  const where = { userId: session.user.id } as const;
  const items = await prisma.notification.findMany({
    where,
    orderBy: { createdAt: "desc" },
    take: limit + 1,
    ...(createdAtCursor ? { cursor: { createdAt: createdAtCursor, id: "" as unknown as string }, skip: 1 } : {}),
  }).catch(() => []);

  // Fallback pagination without compound cursor (id not known): keyset via timestamp only
  const list = Array.isArray(items) && items.length > 0 ? items : await prisma.notification.findMany({
    where: createdAtCursor ? { ...where, createdAt: { lt: createdAtCursor } } : where,
    orderBy: { createdAt: "desc" },
    take: limit + 1,
  });

  const hasMore = list.length > limit;
  const pageItems = hasMore ? list.slice(0, limit) : list;
  const nextCursor = hasMore ? pageItems[pageItems.length - 1]?.createdAt?.toISOString?.() : null;
  return NextResponse.json({ items: pageItems, nextCursor });
}

// PATCH /api/notifications  body: { ids?: string[]; allSelected?: boolean; checked: boolean }
export async function PATCH(req: NextRequest) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const body = await req.json().catch(() => ({}));
  const ids: string[] | undefined = Array.isArray(body?.ids) ? body.ids : undefined;
  const allSelected: boolean = !!body?.allSelected;
  const checked: boolean | undefined = typeof body?.checked === "boolean" ? body.checked : undefined;
  if (typeof checked !== "boolean") return NextResponse.json({ error: "Missing 'checked' boolean" }, { status: 400 });
  try {
    const where = ids && ids.length > 0
      ? { id: { in: ids }, userId: session.user.id }
      : allSelected
      ? { userId: session.user.id }
      : { id: "__none__", userId: session.user.id };
    const res = await prisma.notification.updateMany({ where, data: { checked } });
    return NextResponse.json({ ok: true, count: res.count });
  } catch {
    return NextResponse.json({ error: "Failed to update" }, { status: 500 });
  }
}

// DELETE /api/notifications  body: { ids?: string[]; allSelected?: boolean }
export async function DELETE(req: NextRequest) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const body = await req.json().catch(() => ({}));
  const ids: string[] | undefined = Array.isArray(body?.ids) ? body.ids : undefined;
  const allSelected: boolean = !!body?.allSelected;
  try {
    const where = ids && ids.length > 0
      ? { id: { in: ids }, userId: session.user.id }
      : allSelected
      ? { userId: session.user.id }
      : { id: "__none__", userId: session.user.id };
    const res = await prisma.notification.deleteMany({ where });
    return NextResponse.json({ ok: true, count: res.count });
  } catch {
    return NextResponse.json({ error: "Failed to delete" }, { status: 500 });
  }
}
