import table from "./tax26.json";
export { table };
export function federal(income: number, parent: boolean, dependents = 0) {
  if (
    !Number.isFinite(income) ||
    income < 0 ||
    !Number.isInteger(dependents) ||
    dependents < 0
  )
    throw Error("Base fiscale invalide");
  const [t, b, r] = (parent ? table.married : table.single)
    .filter((x) => income >= x[0])
    .at(-1)!;
  const cents =
    b +
    Math.floor((income - t) / 100) * r -
    (parent ? dependents * table.childCreditCHF * 100 : 0);
  return cents < table.minimumCHF * 100 ? 0 : Math.floor(cents / 5) / 20;
}
export function fraction(d: number) {
  if (!Number.isInteger(d) || d < 0 || d > 100)
    throw Error("Degré AI invalide");
  return d < 40
    ? 0
    : d < 50
      ? (25 + (d - 40) * 2.5) / 100
      : d < 70
        ? d / 100
        : 1;
}
export function unemployment(
  m6: number,
  m12: number,
  children: boolean,
  disability: boolean,
) {
  const salary = Math.min(12350, Math.max(m6, m12));
  if (!Number.isFinite(salary) || salary < 500) return null;
  const rate = children || disability || salary <= 3797 ? 80 : 70;
  const annual = salary * 12;
  const wait = children
    ? annual <= 60000
      ? 0
      : 5
    : annual <= 36000
      ? 0
      : annual <= 60000
        ? 5
        : annual <= 90000
          ? 10
          : annual <= 125000
            ? 15
            : 20;
  const floor = !children && !disability && salary >= 3797 && salary <= 4340;
  const daily = floor ? 140 : ((salary / 21.7) * rate) / 100;
  return { salary, rate, wait, daily, monthly: daily * 21.7, floor };
}
export const accidentDaily = (salary: number, degree: number) =>
  (((Math.min(148200, Math.max(salary, 0)) * 0.8) / 365) *
    Math.max(0, Math.min(100, degree))) /
  100;
export function disabilityIncome(
  sources: number[],
  work: number,
  ai: number,
  acc: boolean,
  insured: number,
  derive: boolean,
) {
  const [temporary, state, laa, lpp, privatePension, extra] = sources;
  const part = fraction(ai),
    publicIncome = state * part;
  const rent =
    !acc || ai < 10
      ? 0
      : derive
        ? Math.min(
            (insured * 0.8 * ai) / 100,
            Math.max(0, insured * 0.9 - publicIncome),
          )
        : (laa * ai) / 100;
  return (
    temporary * work +
    publicIncome +
    rent +
    lpp * part +
    (privatePension + extra) * work
  );
}
