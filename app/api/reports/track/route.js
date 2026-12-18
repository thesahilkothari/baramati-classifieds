import { NextResponse } from "next/server";
import { prisma } from "../../../lib/prisma";
export async function POST(request) {
  const { referenceNumber } = await request.json().catch(() => ({}));
  const ref = String(referenceNumber || "").trim().toUpperCase();
  if (!/^MC-RPT-\d{8}-[A-F0-9]{32}$/.test(ref)) return NextResponse.json({ error: "Enter a Version 2 report reference. For older reports contact support." }, { status: 400 });
  const ticket = await prisma.reportTicket.findUnique({ where: { referenceNumber: ref }, select: { status: true, createdAt: true, updatedAt: true } });
  return ticket ? NextResponse.json({ ticket }) : NextResponse.json({ error: "Report not found." }, { status: 404 });
}
