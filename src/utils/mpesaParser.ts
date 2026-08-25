export interface ParsedTransaction {
  receipt_number: string | null;
  type: "income" | "expense";
  amount: number;
  category: string;
  description: string;
  date: string;
}

export function parseMpesaBlob(blob: string): ParsedTransaction[] {
  const messages = blob.split("\n\n").filter(m => m.trim());
  const results: ParsedTransaction[] = [];

  // Captures the 10-character alphanumeric M-Pesa receipt code at the start
  const RECEIPT_RE = /^([A-Z0-9]{10})\b/;

  for (const msg of messages) {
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

    if (msg.toLowerCase().includes("received") || msg.toLowerCase().includes("sent to you")) {
      type = "income";
    }

    if (amount > 0) {
      results.push({
        receipt_number,
        type,
        amount,
        category: "Other",
        description,
        date: new Date().toISOString(),
      });
    }
  }

  return results;
}
