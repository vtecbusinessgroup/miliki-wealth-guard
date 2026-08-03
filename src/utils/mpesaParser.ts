// src/utils/mpesaParser.ts
// ─────────────────────────────────────────────────────────────────────────────
// Shared M-Pesa SMS parser used by both MpesaSyncModal (web paste flow)
// and the useMpesaSync hook (native bridge / CustomEvent flow).
// Keep function signatures identical to the originals in MpesaSyncModal.tsx
// so existing call sites need zero changes beyond updating the import path.
// ─────────────────────────────────────────────────────────────────────────────

export interface ParsedTx {
  id: string;
  type: "income" | "expense";
  amount: number;
  category: string;
  description: string;
  date: string;
}

// ── Keyword lists ─────────────────────────────────────────────────────────────

const EXPENSE_KEYWORDS = [
  "paid to", "sent to", "buy goods", "payment to", "business payment",
  "withdrew", "cash out", "airtime", "merchant",
];

const INCOME_KEYWORDS = [
  "received", "you have received", "deposited", "salary", "credit",
  "transferred to you",
];

// ── Category guesser ──────────────────────────────────────────────────────────

export function guessCategoryFromDescription(desc: string): string {
  const d = desc.toLowerCase();

  // Utilities — power, water, internet, airtime
  if (/kplc|kenya power|stima|nawasco|nairobi water|kisumu water|nyewasco|mombasa water|faiba|zuku|starlink|safaricom home|airtime|bundles|data bundle/.test(d))
    return "Utilities";

  // Food & Groceries
  if (/naivas|quickmart|carrefour|uchumi|tuskys|cleanshelf|java house|artcaffe|galito|kfc|pizza inn|chicken inn|pizza|burger|cafeteria|restaurant|eatery|grocery|supermarket|food court|cafe|canteen|subway|debonairs|steers|nakumatt/.test(d))
    return "Food";

  // Transport
  if (/uber|bolt|little cab|faras|matatu|bus fare|shuttle|transport|fuel|petrol|diesel|shell|total energies|rubis|kenol|hashi|galana|oil libya|commuter/.test(d))
    return "Transport";

  // Shopping & E-commerce
  if (/jumia|kilimall|jiji|masoko|amazon|aliexpress|shein|clothes|fashion|shoe|boutique|mall|plaza|hardware|building materials/.test(d))
    return "Shopping";

  // Rent & Housing
  if (/rent|landlord|bedsitter|apartment|estate|caretaker|property management|airbnb/.test(d))
    return "Rent";

  // Health
  if (/hospital|clinic|pharmacy|chemist|dawa|nhif|sha|health insurance|medical|doctor|dentist|optical|aga khan|kenyatta national|nairobi hospital|karen hospital|mp shah|avenue hospital/.test(d))
    return "Health";

  // Education
  if (/school fee|tuition|college|university|strathmore|kenyatta university|uon|usiu|kcse|kcpe|daystar|moi university|exam fee|library/.test(d))
    return "Education";

  // Entertainment
  if (/netflix|spotify|dstv|showmax|cinema|imax|sky dome|prestige cinema|club|bar|lounge|entertainment|concert|event|ticket/.test(d))
    return "Entertainment";

  // Salary / Income
  if (/salary|payroll|employer|stipend|wages|bonus|commission/.test(d))
    return "Salary";

  // Business
  if (/business|invoice|client|supplier|vendor|contractor/.test(d))
    return "Business";

  // Insurance
  if (/insurance|jubilee|britam|aar|cic|kenindia/.test(d))
    return "Insurance";

  // Savings & Investments
  if (/sacco|chama|mmf|savings|investment|treasury|cytonn|old mutual/.test(d))
    return "Savings";

  // Gift / Personal
  if (/gift|birthday|present|donation|harambee|tithe|offering/.test(d))
    return "Gift";

  return "Other";
}

// ── Core parser ───────────────────────────────────────────────────────────────

export function parseMpesaSMS(sms: string): ParsedTx | null {
  if (!sms || !/ksh/i.test(sms)) return null;

  // Amount: Ksh1,234.00 or KSh1234
  const amtMatch = sms.match(/[Kk][Ss][Hh]\.?\s*([\d,]+\.?\d*)/);
  if (!amtMatch) return null;
  const amount = parseFloat(amtMatch[1].replace(/,/g, ""));
  if (!amount || amount <= 0) return null;

  // Date: e.g. "29/7/26" or "29/07/2026"
  const dateMatch = sms.match(/(\d{1,2})\/(\d{1,2})\/(\d{2,4})/);
  let date = new Date().toISOString().slice(0, 10);
  if (dateMatch) {
    const [, d, m, y] = dateMatch;
    const year = y.length === 2 ? `20${y}` : y;
    date = `${year}-${m.padStart(2, "0")}-${d.padStart(2, "0")}`;
  }

  // Type detection
  const lower = sms.toLowerCase();
  const isIncome  = INCOME_KEYWORDS.some((k) => lower.includes(k));
  const isExpense = EXPENSE_KEYWORDS.some((k) => lower.includes(k));
  const type: "income" | "expense" = isIncome && !isExpense ? "income" : "expense";

  // Description — grab merchant / sender name
  const toMatch   = sms.match(/(?:paid to|sent to|payment to|business payment to)\s+([A-Z][A-Za-z0-9 &.'-]+?)(?:\s+on|\s+Ref|\s+New|\.|,|$)/i);
  const fromMatch = sms.match(/(?:received from|from)\s+([A-Z][A-Za-z0-9 ]+?)(?:\s+on|\s+Ref|\s+New|\.|,|$)/i);
  const description = (toMatch?.[1] ?? fromMatch?.[1] ?? "M-Pesa Transaction").trim();

  return {
    id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    type,
    amount,
    category: guessCategoryFromDescription(description),
    description,
    date,
  };
}

// ── Convenience: parse a raw blob that may contain multiple SMS messages ─────

export function parseMpesaBlob(raw: string): ParsedTx[] {
  const chunks = raw.split(/\n{2,}|---+/).map((s) => s.trim()).filter((s) => s.length > 10);
  const results: ParsedTx[] = [];
  for (const chunk of chunks) {
    const tx = parseMpesaSMS(chunk);
    if (tx) results.push(tx);
  }
  // Fallback: try the whole string as a single message
  if (results.length === 0) {
    const tx = parseMpesaSMS(raw);
    if (tx) results.push(tx);
  }
  return results;
}
