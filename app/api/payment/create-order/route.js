import { NextResponse } from "next/server";
export async function POST() { return NextResponse.json({ error: "Online gateway checkout is unavailable. Use the current classified checkout." }, { status: 410 }); }
