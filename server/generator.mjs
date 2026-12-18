function parseKv(input) {
  const out = {};
  for (const part of String(input || "").trim().split(/\s+/)) {
    const idx = part.indexOf("=");
    if (idx > 0) out[part.slice(0, idx).trim()] = part.slice(idx + 1).trim();
  }
  return out;
}

export function generate({ input = "currency=USD scale=2 maxMinorUnits=1000000000" } = {}) {
  const kv = parseKv(input);
  const currency = kv.currency || "USD";
  const scale = Number(kv.scale ?? 2);
  const maxMinorUnits = String(kv.maxMinorUnits || "1000000000");
  if (!/^[A-Z]{3}$/.test(currency)) return { ok: false, error: "currency must be 3 uppercase letters." };
  if (!Number.isInteger(scale) || scale < 0 || scale > 6) return { ok: false, error: "scale must be 0..6." };
  if (!/^\d+$/.test(maxMinorUnits)) return { ok: false, error: "maxMinorUnits must be positive digits." };

  const lines = [
    `export const LEDGER_CURRENCY = ${JSON.stringify(currency)};`,
    `export const LEDGER_SCALE = ${scale};`,
    `export const MAX_MINOR_UNITS = ${maxMinorUnits}n;`,
    "",
    "export function postBalancedTransfer({ entries, fromAccount, toAccount, minorUnits, currency = LEDGER_CURRENCY }) {",
    "  if (currency !== LEDGER_CURRENCY) throw new Error(`Currency mismatch: expected ${LEDGER_CURRENCY}.`);",
    "  if (typeof minorUnits !== \"bigint\" || minorUnits <= 0n || minorUnits > MAX_MINOR_UNITS) {",
    "    throw new RangeError(\"minorUnits must be a positive BigInt within ledger cap.\");",
    "  }",
    "  if (!fromAccount || !toAccount || fromAccount === toAccount) throw new Error(\"Distinct accounts required.\");",
    "  const txId = `tx-${entries.length + 1}`;",
    "  const debit = { txId, account: fromAccount, delta: -minorUnits, currency };",
    "  const credit = { txId, account: toAccount, delta: minorUnits, currency };",
    "  if (debit.delta + credit.delta !== 0n) throw new Error(\"Unbalanced posting.\");",
    "  entries.push(debit, credit);",
    "  return [debit, credit];",
    "}",
    "",
    "export function verifyTrialBalance(entries) {",
    "  let net = 0n;",
    "  for (const e of entries) net += e.delta;",
    "  return net === 0n;",
    "}",
  ];
  return { ok: true, currency, scale, code: lines.join("\n") + "\n" };
}
