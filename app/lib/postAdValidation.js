export function parsePostingPrice(value) {
  if (value == null || (typeof value === "string" && value.trim() === "")) return { ok: true, value: null };
  if (typeof value !== "number" && typeof value !== "string") return { ok: false, error: "Enter a valid amount in rupees, or leave Price blank." };
  const raw = String(value).replace(/[०-९]/g, digit => String(digit.charCodeAt(0) - 0x966)).trim().replace(/^(?:₹|INR\s*|Rs\.?\s*)/i, "").trim();
  // Accept digits, international and Indian digit grouping, with up to two paise digits.
  const match = /^(\d+|\d{1,3}(?:,\d{3})+|\d{1,2}(?:,\d{2})*,\d{3})(?:\.(\d{1,2}))?$/.exec(raw);
  if (!match) return { ok: false, error: "Enter a valid amount in rupees (e.g. 25000 or 25,000.50), or leave Price blank." };
  const whole = match[1].replace(/,/g, "").replace(/^0+(?=\d)/, "");
  if (whole.length > 10) return { ok: false, error: "Price must not exceed ₹9,999,999,999.99." };
  return { ok: true, value: whole + "." + (match[2] || "").padEnd(2, "0") };
}

export function validPostingId(value) {
  return Number.isSafeInteger(value) && value > 0 && value <= 2147483647;
}
