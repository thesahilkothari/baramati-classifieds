import { NextResponse } from "next/server";
export async function POST() {return NextResponse.json({error:"Browser payment verification retired. Existing gateway orders are reconciled by the signed provider webhook or support."},{status:410});}
