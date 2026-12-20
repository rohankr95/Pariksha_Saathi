import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { auth } from "@/lib/auth";

export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;

  // Notes can be browsed by guests, but downloading requires a signed-in
  // account — this pushes guests to register as students. Backstops the
  // client-side gate and covers direct links (e.g. the "most downloaded" strip).
  const base = process.env.AUTH_URL || new URL(_req.url).origin;
  const session = await auth();
  if (!session?.user) {
    return NextResponse.redirect(new URL(`/login?callbackUrl=${encodeURIComponent("/notes")}`, base));
  }

  const note = await prisma.note.findFirst({ where: { id, isPublished: true, deletedAt: null } });
  if (!note) return NextResponse.json({ error: "Not found" }, { status: 404 });

  await prisma.note.update({ where: { id }, data: { downloads: { increment: 1 } } });

  // `base` (computed above) avoids resolving against the request's own URL —
  // behind a reverse proxy, Next.js's standalone server reports its own internal
  // bind address (e.g. 0.0.0.0:3000) here, not the public domain. AUTH_URL is
  // read at request time (NEXT_PUBLIC_* vars are inlined at build time, before
  // the real domain is known) and is already required for self-hosted deploys.
  return NextResponse.redirect(new URL(note.fileUrl, base));
}
