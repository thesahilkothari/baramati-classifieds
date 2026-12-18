import { randomInt } from "node:crypto";
export function generateOtp() { return randomInt(100000, 1000000).toString(); }
export async function sendOtpSms() { throw new Error("SMS provider is not configured."); }
