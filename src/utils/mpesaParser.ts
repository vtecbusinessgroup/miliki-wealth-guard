export interface ParsedTransaction {
  receipt_number: string | null;
  type: "income" | "expense";
  amount: number;
  category: string;
  description: string;
  date: string;
}

// Re-exported for backward compatibility with MpesaSyncModal.tsx
export type ParsedTx = ParsedTransaction;

export function guessCategoryFromDescription(desc: string): string {
  const lower = desc.toLowerCase();
  if (lower.includes("safcom") || lower.includes("airtime") || lower.includes("safaricom")) return "Airtime & Data";
  if (lower.includes("kplc") || lower.includes("token") || lower.includes("water")) return "Utilities";
  if (lower.includes("food") || lower.includes("restaurant") || lower.includes("supermarket") || lower.includes("naivas") || lower.includes("quickmart")) return "Food & Groceries";
  if (lower.includes("fuel") || lower.includes("shell") || lower.includes("total") || lower.includes("rubis")) return "Transport";
  return "Other";
}

export function parseMpesaSMS(msg: string): ParsedTx | null {
  if (!msg || typeof msg !== "string") return null;

  // Captures the 10-character alphanumeric M-Pesa receipt code at the start
  const RECEIPT_RE = /^([A-Z0-9]{10})\b/;
  const receiptMatch = msg.match(RECEIPT_RE);
  const receipt_number = receiptMatch ? receiptMatch[1] : null;

  let type: "income" | "expense" = "expense";
  let amount = 0;
  
  // Fallback description to the first 40 chars of the message
  let description = msg.slice(0, 40).replace(/\n/g, " ") + "...";

  // Extract amount
  const amountMatch = msg.match(/Ksh([\d,]+\.\d{2})/);
  if (amountMatch) {
    amount = parseFloat(amountMatch[1].replace(/,/g, ""));
  }

  // Determine type
  if (msg.toLowerCase().includes("received") || msg.toLowerCase().includes("sent to you")) {
    type = "income";
  }

  if (amount > 0) {
    return {
      receipt_number,
      type,
      amount,
      category: guessCategoryFromDescription(msg),
      description,
      date: new Date().toISOString(),
    };
  }
  
  return null;
}

export function parseMpesaBlob(blob: string): ParsedTransaction[] {
  const messages = blob.split("\n\n").filter(m => m.trim());
  const results: ParsedTransaction[] = [];

  for (const msg of messages) {
    const parsed = parseMpesaSMS(msg);
    if (parsed) {
      results.push(parsed);
    }
  }

  return results;
}
