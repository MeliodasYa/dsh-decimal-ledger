import assert from "node:assert/strict";
import test from "node:test";
import { apply as applyPlugin } from "../index.mjs";
import { generate } from "../server/generator.mjs";
import { scanText } from "../server/scanner.mjs";

test("Catches direct balance set, unbalanced posting, <=0 transfer, mixed currency & mutable SQL", () => {
  const dirty = `
async function pay(a, b, amount) {
  await wallet.update({ balance: req.body.amount });
  debitAccount(a, 100);
  transfer(a, b, req.body.amount);
  const sum = amountUSD + amountEUR;
  return { sum };
}
const q = "DELETE FROM ledger_entries WHERE id = 1";
`;
  const rules = new Set(scanText(dirty, "src/ledger.ts").map((f) => f.ruleId));
  for (const r of [
    "LEDGER_DIRECT_BALANCE_OVERWRITE_WITHOUT_ENTRY",
    "LEDGER_UNBALANCED_SINGLE_SIDED_POSTING",
    "LEDGER_NEGATIVE_OR_ZERO_TRANSFER_UNCHECKED",
    "LEDGER_CROSS_CURRENCY_ADDITION",
    "LEDGER_MUTABLE_DELETE_OR_UPDATE_ON_JOURNAL",
  ]) {
    assert.ok(rules.has(r), r);
  }
});

test("BigInt double-entry journal balances strictly and rejects <= 0n or currency mismatch", async () => {
  assert.equal(generate({ input: "currency=bad" }).ok, false);
  const res = generate({ input: "currency=USD scale=2 maxMinorUnits=1000000000" });
  assert.equal(res.ok, true);
  assert.equal(scanText(res.code, "ledger.mjs").length, 0);

  const mod = await import("data:text/javascript," + encodeURIComponent(res.code));
  const entries = [];
  mod.postBalancedTransfer({ entries, fromAccount: "cash", toAccount: "rev", minorUnits: 2500n });
  assert.equal(entries.length, 2);
  assert.equal(mod.verifyTrialBalance(entries), true);
  assert.throws(() => mod.postBalancedTransfer({ entries, fromAccount: "cash", toAccount: "rev", minorUnits: -50n }));
  assert.throws(() => mod.postBalancedTransfer({ entries, fromAccount: "cash", toAccount: "rev", minorUnits: 100n, currency: "EUR" }));
});

test("Cordis plugin registration enforces ownerAdmission 403/200", async () => {
  const routes = []; const tools = [];
  applyPlugin({
    inject(deps, fn) {
      if (deps.includes("tools")) fn({ tools: { register: (t) => tools.push(t) } });
      if (deps.includes("webServer")) fn({ connection: { admit: () => ({ peer: { principal: { kind: "owner" } } }) }, webServer: { register: (r) => routes.push(r) } });
    },
  });
  assert.equal(tools.length, 2);
  let status = 0;
  const res = { headersSent: false, writeHead(s) { status = s; }, end() {} };
  await routes[0].handler({ url: "/dsh-decimal-ledger/api/state", method: "GET" }, res, { principal: { kind: "guest" } });
  assert.equal(status, 403);
  await routes[0].handler({ url: "/dsh-decimal-ledger/api/state", method: "GET" }, res, { principal: { kind: "owner" } });
  assert.equal(status, 200);
});
