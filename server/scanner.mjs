import path from "node:path";

const EXTS = new Set([".js", ".mjs", ".cjs", ".jsx", ".ts", ".tsx", ".mts", ".cts", ".py", ".html", ".sql"]);

export function isEligibleFile(filePath) {
  const norm = String(filePath || "").toLowerCase();
  if (norm.endsWith(".d.ts") || norm.endsWith(".min.js")) return false;
  return EXTS.has(path.extname(norm));
}

function codeLines(text, ext) {
  let src = String(text || "");
  if (ext !== ".py" && ext !== ".sql") src = src.replace(/\/\*[\s\S]*?\*\//g, (m) => m.replace(/[^\n]/g, " "));
  return src.split(/\r?\n/).map((line) => (ext === ".py" ? line.replace(/(^|\s)#.*$/, "$1") : ext === ".sql" ? line.replace(/--.*$/, "") : line.replace(/(^|[^:"'`\\])\/\/.*$/, "$1")));
}

export function scanText(rawText, fileLabel = "src/ledger.ts") {
  const ext = path.extname(String(fileLabel).toLowerCase());
  const rawLines = String(rawText || "").split(/\r?\n/);
  const lines = codeLines(rawText, ext);
  const findings = [];
  const push = (ruleId, severity, i, col, message, fixHint) => {
    findings.push({ ruleId, severity, file: fileLabel, line: i + 1, column: Math.max(1, col + 1), snippet: String(rawLines[i] || "").trim().slice(0, 140), message, fixHint });
  };
  const win = (a, b) => lines.slice(Math.max(0, a), Math.min(lines.length, b + 1)).join("\n");

  for (let i = 0; i < lines.length; i += 1) {
    const code = lines[i];
    if (!code.trim()) continue;

    if (/(?:wallet|account)\.(?:update|save)\b|balance\s*:\s*(?:req\.body|Number\()/.test(code) && !/journalEntry|postBalancedTransfer/i.test(win(i - 4, i + 4))) {
      push("LEDGER_DIRECT_BALANCE_OVERWRITE_WITHOUT_ENTRY", "CRITICAL", i, 0,
        "Mutating account balance directly without an accompanying double-entry journal posting breaks auditability.",
        "Post balanced debit and credit entries via postBalancedTransfer().");
    }
    if (/\b(?:creditAccount|debitAccount)\s*\(/.test(code) && !/creditAccount/.test(win(i + 1, i + 4)) && !/debitAccount/.test(win(i - 4, i - 1))) {
      push("LEDGER_UNBALANCED_SINGLE_SIDED_POSTING", "CRITICAL", i, 0,
        "Single-sided ledger posting adjusts one leg without an equal opposing leg.",
        "Create balanced debit + credit pairs atomically.");
    }
    if (/\btransfer\s*\([^)]*\b(?:req\.body\.amount|amount)\b/.test(code) && !/<=\s*0|<\s*1n|amount\s*>\s*0/.test(win(i - 4, i + 4))) {
      push("LEDGER_NEGATIVE_OR_ZERO_TRANSFER_UNCHECKED", "CRITICAL", i, 0,
        "Transfer amount is not strictly validated > 0, allowing negative transfers to invert flows.",
        "Reject amounts <= 0n before posting ledger entries.");
    }
    if (/amountUSD\s*\+\s*amountEUR|\.amount\s*\+\s*\w+\.amount/.test(code) && !/currency\s*!==|currency\s*===/.test(win(i - 3, i + 2))) {
      push("LEDGER_CROSS_CURRENCY_ADDITION", "HIGH", i, 0,
        "Adding monetary amounts without verifying matching currency codes corrupts totals.",
        "Assert identical ISO currency codes or convert via an explicit FX rate first.");
    }
    if (/\b(?:DELETE\s+FROM|UPDATE)\s+(?:ledger_entries|journal_entries|account_postings)\b/i.test(code)) {
      push("LEDGER_MUTABLE_DELETE_OR_UPDATE_ON_JOURNAL", "CRITICAL", i, 0,
        "Mutating or deleting historical rows in an append-only ledger table violates accounting immutability.",
        "Append compensating reversal entries instead of UPDATE/DELETE.");
    }
  }
  return findings;
}
