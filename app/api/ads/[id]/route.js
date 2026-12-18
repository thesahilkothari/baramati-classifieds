import { NextResponse } from "next/server";
import { prisma } from "@/app/lib/prisma";
import { publicAdWhere, publicAdSelect } from "../../../lib/publicAd";
export async function GET(req, { params }) {
  const id = Number((await params).id);
  if (!Number.isInteger(id) || id < 1) return NextResponse.json({ error: "Ad not found" }, { status: 404 });
  const ad = await prisma.ad.findFirst({ where: { AND: [{ id }, publicAdWhere()] }, select: publicAdSelect });
  return ad ? NextResponse.json({ ad }) : NextResponse.json({ error: "Ad not found" }, { status: 404 });
}
