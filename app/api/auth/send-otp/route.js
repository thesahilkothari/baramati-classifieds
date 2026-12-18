import { NextResponse } from "next/server";
export async function POST() {
  return NextResponse.json({ error: "SMS verification is unavailable. Use secure email verification." }, { status: 410 });
}
