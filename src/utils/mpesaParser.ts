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
  const s = desc.toLowerCase();

  // ── Airtime & Data ────────────────────────────────────────────────
  if (/safaricom|safcom|airtime|bundles?|airtel|telkom|faiba|data plan/.test(s))
    return "Airtime & Data";

  // ── Utilities ─────────────────────────────────────────────────────
  if (/kplc|kenya power|token|units|nairobi water|nawasco|zuku|jtl|postpay|prepay|stima|electricity|water bill/.test(s))
    return "Utilities";

  // ── Food & Groceries ─────────────────────────────────────────────
  if (/naivas|quickmart|carrefour|chandarana|cleanshelf|tuskys|food(\s|$)|groceries|butchery|kfc|java|artcaffe|chicken inn|pizza|burger|restaurant|cafe|canteen|mama mboga|hotel|chips|ugali|nyama|mkate/.test(s))
    return "Food & Groceries";

  // ── Transport ─────────────────────────────────────────────────────
  if (/shell|total energies|rubis|ola energy|kenol|kobil|fuel|petrol|diesel|uber|bolt|little|indriver|matatu|bus\s|boda|expressway|sgr|railway|taxi/.test(s))
    return "Transport";

  // ── Rent & Housing ───────────────────────────────────────────────
  if (/rent|landlord|caretaker|bedsitter|apartment|house\s|nyumba|estate/.test(s))
    return "Rent";

  // ── Health ────────────────────────────────────────────────────────
  if (/pharmacy|chemist|hospital|clinic|aga khan|gertrudes|kenyatta|mater|goodlife|mydawa|dawa|doctor|lab|nhif|sha |health/.test(s))
    return "Health";

  // ── Entertainment ─────────────────────────────────────────────────
  if (/netflix|dstv|showmax|startimes|youtube premium|spotify|ticket|cinema|nu metro|imax|lounge|bar |club |karaoke/.test(s))
    return "Entertainment";

  // ── Shopping ──────────────────────────────────────────────────────
  if (/jumia|kilimall|jiji|mall|clothing|shoes|fashion|garments|beauty|salon|barber|cosmetic|hardware|electronics/.test(s))
    return "Shopping";

  // ── Education ─────────────────────────────────────────────────────
  if (/school|college|university|tuition|fees|books|stationery|knec|kcse|kcpe|helb/.test(s))
    return "Education";

  // ── Loans & Savings ───────────────────────────────────────────────
  if (/fuliza|m-shwari|mshwari|kcb mpesa|hustler fund|equity|co-op|stanbic|absa|ncba|faulu|loan|repay|saving/.test(s))
    return "Loans & Savings";

  // ── Send Money (person-to-person) ─────────────────────────────────
  if (/sent to|send money|transfer/.test(s))
    return "Transfer";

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
