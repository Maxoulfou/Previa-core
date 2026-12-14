import test from "node:test";
import assert from "node:assert/strict";
import {
  fraction,
  unemployment,
  accidentDaily,
  federal,
  disabilityIncome,
} from "../src/swiss";
import { neTax, communes } from "../src/ne";
test("AFC 2026 · ordinaire, parental, seuil de perception", () => {
  assert.equal(federal(100000, false), 2684.35);
  assert.equal(federal(100000, true), 1816);
  assert.equal(federal(100000, true, 1), 1553);
  assert.equal(federal(30000, true), 0);
  assert.equal(federal(80000, false), 1378.2);
  assert.throws(() => federal(-1, false));
});
test("NE · coefficients, tranche et splitting", () => {
  assert.equal(Object.keys(communes).length, 24);
  assert.equal(neTax(7700, "Boudry", false).total, 0);
  assert.deepEqual(neTax(10300, "La Grande Béroche", false), {
    canton: 63.84,
    local: 32.43,
    total: 96.27,
  });
  assert.equal(neTax(500000, "Neuchâtel", false).total, 130977);
  assert.ok(
    neTax(100000, "Laténa", true).total < neTax(100000, "Laténa", false).total,
  );
  assert.throws(() => neTax(1, "Inconnue", false));
});
test("AI, LAA · seuils et coordination", () => {
  assert.deepEqual(
    [0, 39, 40, 41, 49, 50, 69, 70, 100].map(fraction),
    [0, 0, 0.25, 0.275, 0.475, 0.5, 0.69, 1, 1],
  );
  assert.throws(() => fraction(40.5));
  assert.equal(accidentDaily(180000, 50), (148200 * 0.4) / 365);
  assert.equal(
    disabilityIncome([0, 2000, 3000, 1000, 0, 0], 0.4, 40, true, 6000, true),
    500 + 1920 + 250,
  );
  assert.equal(
    disabilityIncome([0, 2000, 3000, 1000, 0, 0], 0.05, 5, true, 6000, true),
    0,
  );
});
test("AC · gain plafonné, palier fixe, attente, droits à confirmer", () => {
  assert.equal(unemployment(4000, 3800, false, false)?.daily, 140);
  assert.equal(unemployment(3000, 6000, true, false)?.wait, 5);
  assert.equal(unemployment(1000, 13000, false, false)?.salary, 12350);
  assert.equal(unemployment(6000, 4000, false, true)?.rate, 80);
  assert.equal(unemployment(0, 400, false, false), null);
});
