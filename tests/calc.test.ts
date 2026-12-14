import assert from "node:assert/strict";
import {
  defaults,
  policy,
  demo,
  calculate,
  metrics,
  horizon,
  sanitize,
} from "../src/model";
const p = {
  ...defaults,
  name: "Exemple",
  need: 5000,
  salary: 84000,
  partner: 24000,
  plans: [{ ...policy, death: 180000, ret: 240000, dis: 12000, accDis: 6000 }],
  retCap: 480000,
  pension: 18000,
};
const calc = (k, over = {}) => calculate({ ...p, ...over }, k);
assert.equal(calc("death").total, 3000);
assert.equal(calc("death").gap, 2000);
assert.equal(calc("death", { deathGoal: 3000 }).rate, 1);
assert.equal(calc("death", { deathGoal: 2400 }).surplus, 600);
assert.equal(calc("ret").total, 2500);
assert.equal(calc("ret", { retMode: "capital" }).total, 3000);
assert.equal(
  calc("dis", { cause: "acc", accAI: 1200, accLaa: 3000, invalid: 8800 }).total,
  4700,
);
assert.equal(
  calc("dis", { ai: 500, invalid: 12000, accLaa: 1000 }).total,
  2500,
);
assert.equal(calc("job", { salary: 180000 }).total, 8645);
assert.equal(calc("job", { jobDays: 0 }).total, 0);
assert.equal(calc("acc", { salary: 180000 }).total, 9880);
assert.equal(
  calc("sick", { sickMonths: 10, sickPay: 3456, sickFixed: true }).total,
  3456,
);
assert.equal(
  horizon({ ...p, sickMonths: 24, sickRate: 80 }, "sick").totalGap,
  48000,
);
assert.equal(horizon({ ...p, jobDays: 217 }, "job").totalGap, 131000);
assert.deepEqual(sanitize(demo()), demo());
assert.throws(() => sanitize([{ ...p, need: 0 }]));
assert.throws(() => sanitize([{ ...p, deathYears: 0 }]));
for (const q of [p, ...demo()]) {
  let { all, avg } = metrics(q);
  assert(avg >= 0 && avg <= 1);
  for (const c of all) {
    assert(c.gap >= 0 && c.surplus >= 0 && c.rate <= 1);
    assert(Math.abs(c.total + c.gap - c.surplus - c.goal) < 0.001);
  }
}
console.log("OK · 6 scénarios, cas limites, capitaux, projections et import");
