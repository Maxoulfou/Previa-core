import { rules } from "./rules";
import {
  type Profile,
  calculate,
  today,
  childCount,
  afterBirthday,
  lpp,
} from "./model";
export const n = (x: number) =>
  Math.round(x)
    .toString()
    .replace(/\B(?=(\d{3})+(?!\d))/g, "’");
export const money = (x: number) => n(x) + " CHF";
export const day = 86400000;
export const date = (x: number) =>
  new Date(x).toISOString().slice(0, 10).split("-").reverse().join(".");
const startOf = (p: Profile) => Date.parse(p.family.date || today());
function serial(t: number) {
  const d = new Date(t),
    y = d.getUTCFullYear(),
    m = d.getUTCMonth();
  return (
    y * 12 +
    m +
    (d.getUTCDate() - 1) / new Date(Date.UTC(y, m + 1, 0)).getUTCDate()
  );
}
function later(t: number, count: number) {
  const x = serial(t) + count,
    y = Math.floor(x / 12),
    m = Math.floor(x) % 12;
  return Date.UTC(
    y,
    m,
    1 +
      Math.round(
        (x - Math.floor(x)) * new Date(Date.UTC(y, m + 1, 0)).getUTCDate(),
      ),
  );
}
export function retirement(p: Profile) {
  const start = startOf(p);
  return p.dob
    ? Math.max(start, afterBirthday(p.dob, p.retAge))
    : later(start, p.remaining * 12);
}
const breaks = (p: Profile) =>
  p.family.children.flatMap((c) => [
    Date.parse(c.birth),
    afterBirthday(c.birth, c.endAge),
  ]);
export type Kind = "sick" | "acc" | "death" | "deathAcc" | "job" | "ret";
export const headings: Record<Kind, string> = {
  sick: "Incapacité · maladie",
  acc: "Incapacité · accident",
  death: "Décès · maladie",
  deathAcc: "Décès · accident",
  job: "Perte d’emploi",
  ret: "Retraite",
};
type Flow = { label: string; need: number; sources: number[]; cash?: number };
export type Phase = {
  start: number;
  end: number;
  months: number;
  paid: number;
  gap: number;
  opening: number;
  draw: number;
  closing: number;
  short: number;
  excess: number;
  cash: number;
} & Flow;
export type Scenario = {
  kind: Kind;
  person: string;
  ix: number;
  ph: Phase[];
  worst: Phase;
  missing: number;
  loss: number;
  first: number;
  capital: number;
  initial: number;
  extra: number;
  explain: string;
  action: string;
};
export function build(
  kind: Kind,
  person: string,
  ix: number,
  from: number,
  to: number,
  cuts: number[],
  initial: number,
  flow: (t: number) => Flow,
  explain: string,
  action: string,
): Scenario {
  const dates = [
    from,
    ...Array.from(new Set(cuts.filter((t) => t > from && t < to))).sort(
      (a, b) => a - b,
    ),
    to,
  ];
  let balance = initial,
    missing = 0,
    first = 0,
    loss = 0,
    capital = 0,
    extra = 0;
  const ph: Phase[] = [];
  for (let i = 1; i < dates.length; i++) {
    const start = dates[i - 1],
      end = dates[i],
      data = flow(start),
      cash = data.cash || 0;
    const months = serial(end) - serial(start);
    const paid = data.sources.reduce((a, b) => a + b, 0);
    const gap = Math.max(0, data.need - paid),
      excess = Math.max(0, paid - data.need) * months;
    capital += cash;
    balance += cash;
    const draw = Math.min(balance, gap * months),
      short = Math.max(0, gap * months - draw);
    if (short > 0 && missing === 0)
      first = Math.min(end - day, later(start, balance / gap));
    const period = {
      ...data,
      opening: balance,
      cash,
      months,
      start,
      end,
      paid,
      gap,
      draw,
      short,
      closing: balance - draw,
      excess,
    };
    const prev = ph.at(-1);
    if (
      prev &&
      !cash &&
      data.label === prev.label &&
      prev.need === data.need &&
      prev.sources.every((v, k) => v === data.sources[k])
    ) {
      prev.end = end;
      prev.months += months;
      prev.draw += draw;
      prev.short += short;
      prev.closing = period.closing;
      prev.excess += excess;
    } else ph.push(period);
    loss += gap * months;
    balance -= draw;
    missing += short;
    extra += excess;
  }
  const worst = ph.reduce((a, b) => (a.gap >= b.gap ? a : b));
  return {
    kind,
    person,
    ix,
    ph,
    worst,
    missing,
    first,
    loss,
    capital,
    initial,
    extra,
    explain,
    action,
  };
}
const plans = (p: Profile, k: "ret" | "death" | "dis" | "accDis") =>
  p.plans.reduce((s, v) => s + v[k], 0);
export const income = (p: Profile, cause: "sick" | "acc", t: number) => {
  const count = childCount(p, t),
    acc = cause === "acc";
  const ai = (acc ? p.accAI : p.ai) + p.disChild * count;
  const insured = Math.min(p.salary, p.laaLimit) / 12;
  const laa = acc
    ? p.deriveLaa
      ? Math.min(0.8 * insured, Math.max(0, 0.9 * insured - ai))
      : p.accLaa
    : 0;
  const pension = lpp(
    p,
    ((acc ? p.accLpp : p.invalid) + count * p.disChildLpp) / 12,
    ai + laa,
  );
  return [
    0,
    ai,
    laa,
    pension,
    plans(p, acc ? "accDis" : "dis") / 12,
    p.disExtra,
  ];
};
export function project(
  p: Profile,
  i: number,
  kind: Exclude<Kind, "ret">,
): Scenario | null {
  const start = startOf(p),
    until = retirement(p),
    reserve = p.family.reserve,
    salary = p.salary / 12;
  if (kind === "death" || kind === "deathAcc") {
    const acc = kind === "deathAcc",
      capital = p.deathCap + plans(p, "death");
    return build(
      kind,
      p.name,
      i,
      start,
      p.deathUntil
        ? Date.parse(p.deathUntil) + day
        : later(start, p.deathYears * 12),
      breaks(p),
      reserve,
      (t) => {
        const kids = childCount(p, t);
        const avs = (p.stopSurvivor && !kids ? 0 : p.surv) + kids * p.orphan;
        const insured = Math.min(p.salary, p.laaLimit) / 12;
        const laa = acc
          ? p.deriveLaa
            ? Math.min(
                (kids * 0.15 + (p.family.married ? 0.4 : 0)) * insured,
                0.7 * insured,
                Math.max(0, 0.9 * insured - avs),
              )
            : p.survivorLaa
          : 0;
        const pension = lpp(
          p,
          (p.partner + p.child + (acc ? p.orphanAcc : p.orphanPension) * kids) /
            12,
          avs + laa,
        );
        return {
          label: kids ? kids + " enfant" + (kids > 1 ? "s" : "") : "Survivants",
          need: p.deathGoal || p.need,
          sources: [0, avs, laa, pension, 0, p.deathExtra],
          cash: t === start ? capital : 0,
        };
      },
      "Le besoin correspond à la part du budget à financer pour les proches. " +
        (acc
          ? p.deriveLaa
            ? "La LAA est estimée avec les taux du dossier importé."
            : "Le montant LAA renseigné s’ajoute aux rentes coordonnées."
          : "Seules les rentes déclarées sont retenues.") +
        " Les capitaux sont disponibles une seule fois, au départ.",
      p.family.married
        ? "Demandez les montants réellement cumulables et la durée des rentes du conjoint."
        : "Vérifiez les bénéficiaires du 3e pilier et l’annonce du partenaire à la caisse. Aucune rente AVS de concubin n’est présumée.",
    );
  }
  if (until <= start) return null;
  if (kind === "job") {
    const wait = start + p.waiting * day,
      end = later(wait, p.jobDays / rules.workDays),
      c = calculate(p, "job");
    return build(
      kind,
      p.name,
      i,
      start,
      Math.min(until, later(start, p.jobHorizon)),
      [wait, end],
      reserve,
      (t) => {
        const active = t >= wait && t < end;
        return {
          label: t < wait ? "Attente" : active ? "Indemnités" : "Fin de droits",
          need: c.goal,
          sources: [active ? c.total - p.jobExtra : 0, 0, 0, 0, 0, p.jobExtra],
        };
      },
      "Le calcul répartit " +
        n(p.jobDays) +
        " indemnités sur une base de 21,7 jours par mois. Après " +
        p.waiting +
        " jours calendaires d’attente simulés, le revenu dépend des droits saisis. Aucun nouvel emploi n’est présumé.",
      "Confirmez les jours indemnisables avec la caisse et testez la durée que votre épargne peut financer après la fin des droits.",
    );
  }
  const acc = kind === "acc",
    c = calculate(p, kind);
  const maintained = start + p.salaryDays * day;
  const transition = Math.max(
    maintained,
    p.exactDays ? start + p.exactDays * day : later(start, c.months),
  );
  const priv = p.payAfterDelay ? start + p.delay * day : transition;
  return build(
    kind,
    p.name,
    i,
    start,
    until,
    [maintained, transition, priv, ...breaks(p)],
    reserve,
    (t) => {
      const kids = childCount(p, t),
        long = t >= transition;
      const sources = long
        ? income(p, kind, t)
        : [
            t < maintained ? salary : c.total - p[`${kind}Extra`],
            0,
            0,
            0,
            0,
            p[`${kind}Extra`],
          ];
      sources[4] = t >= priv ? plans(p, acc ? "accDis" : "dis") / 12 : 0;
      return {
        label:
          t < maintained
            ? "Salaire"
            : !long
              ? "Indemnités"
              : kids
                ? "Rentes + " + kids + " enf."
                : "Rentes",
        need: long ? p.disGoal || p.need : c.goal,
        sources,
      };
    },
    (p.salaryDays
      ? "Le salaire est maintenu " + p.salaryDays + " jours. "
      : "") +
      (transition > maintained
        ? "Les indemnités prennent ensuite le relais. "
        : "") +
      (transition >= until
        ? "La période étudiée se termine avant la phase d’invalidité."
        : "Dès le " +
          date(transition) +
          ", le calcul passe aux rentes pour invalidité totale.") +
      (p.payAfterDelay
        ? " La rente privée débute après " + p.delay + " jours."
        : ""),
    acc
      ? "Confirmez la coordination AI, LAA et caisse de pension. Vérifiez le salaire assuré et les compléments de votre employeur."
      : "Vérifiez la date de fin du salaire, la durée des indemnités maladie et le début effectif des rentes AI et LPP.",
  );
}
function retired(ps: Profile[], idx: number) {
  const times = ps.map(retirement),
    from = Math.min(...times),
    to = Math.max(...ps.map((p, i) => later(times[i], p.retYears * 12)));
  const house = ps[0].family;
  return build(
    "ret",
    ps.length > 1 ? "Ménage" : ps[0].name,
    idx,
    from,
    to,
    times,
    house.reserve,
    (t) => {
      const active = ps.filter((_, i) => times[i] <= t);
      const sum = (fn: (p: Profile) => number) =>
        active.reduce((s, p) => s + fn(p), 0);
      const total = sum((p) => p.avs);
      const ratio =
        active.length === 2 && house.married && total > 0
          ? Math.min(1, house.avsLimit / total)
          : 1;
      const cash = ps.reduce(
        (a, p, i) =>
          a +
          (times[i] === t
            ? plans(p, "ret") + (p.retMode === "capital" ? p.retCap : 0)
            : 0),
        0,
      );
      return {
        label: active.length === 2 ? "Deux retraites" : "Une retraite",
        need: sum((p) => p.retGoal || p.need),
        sources: [
          0,
          sum((p) => p.avs * (p.annual13 ? 13 / 12 : 1)) * ratio,
          0,
          sum((p) => (p.retMode === "pension" ? p.pension : 0)) / 12,
          0,
          sum((p) => p.retExtra),
        ],
        cash,
      };
    },
    (ps.length === 2
      ? "À chaque départ, on ajoute le besoin et les prestations de la personne retraitée. Le salaire du partenaire encore actif est hors calcul. "
      : "Les rentes sont comparées à votre budget de retraite. ") +
      (house.married && ps.length === 2
        ? "Le plafond AVS du couple s’applique dès la seconde retraite."
        : "Le capital ne devient disponible qu’au départ de son titulaire."),
    "Comparez rente et capital LPP, puis testez une retraite plus longue. Une somme disponible à un départ ultérieur ne finance pas un manque antérieur.",
  );
}
export function analyse(ps: Profile[]) {
  const all: Scenario[] = [];
  for (const [i, p] of ps.entries())
    for (const k of ["sick", "acc", "death", "deathAcc", "job"] as const) {
      const s = project(p, i, k);
      if (s) all.push(s);
    }
  if (ps.length === 2 && ps[0].family.joint) all.push(retired(ps, -1));
  else ps.forEach((p, i) => all.push(retired([p], i)));
  return all;
}
export function alerts(p: Profile) {
  const a: string[] = [];
  if (!p.dob)
    a.push(
      "Date de naissance absente. Départ simulé dans " + p.remaining + " ans.",
    );
  if (!p.salary)
    a.push(
      "Salaire absent. Les indemnités calculées au taux peuvent être nulles.",
    );
  if (!p.sickMonths && !p.exactDays)
    a.push("Durée des indemnités maladie non renseignée ou nulle.");
  if (!p.accMonths && !p.exactDays)
    a.push("Durée des indemnités accident non renseignée ou nulle.");
  if (!p.jobDays) a.push("Aucune indemnité de chômage déclarée.");
  if (!p.avs || !(p.retMode === "pension" ? p.pension : p.retCap))
    a.push(
      "AVS ou prestation de retraite LPP nulle. Vérifiez les projections.",
    );
  if (!p.ai && !p.invalid)
    a.push("Aucune rente AI ou LPP de maladie renseignée.");
  if (!p.accLaa && !p.deriveLaa)
    a.push("Rente accident LAA non renseignée ou nulle.");
  if (p.deriveLaa)
    a.push("Estimation LAA simplifiée à confirmer avec l’assureur.");
  if (p.partner && !p.family.married)
    a.push("Rente de partenaire à confirmer auprès de la caisse.");
  if (p.family.children.length && p.child)
    a.push(
      "Rentes d’orphelin fixes et par enfant à vérifier pour éviter un doublon.",
    );
  if (p.salary > 0 && p.net > p.salary / 12)
    a.push(
      "Le revenu net dépasse le brut mensuel moyen. Contrôlez les unités et le 13e salaire.",
    );
  if (p.jobFixed && p.jobPay > 9880)
    a.push(
      "Indemnité AC au-delà du maximum mensuel moyen simulé. Vérifiez si des compléments ont été inclus.",
    );
  if (p.exactDays > 0 && p.salaryDays > p.exactDays)
    a.push("Le maintien du salaire dépasse la fin indiquée des indemnités.");
  if (
    p.plans.some((v, i) =>
      p.plans
        .slice(0, i)
        .some(
          (x) =>
            v.type === x.type &&
            v.label === x.label &&
            v.death === x.death &&
            v.ret === x.ret &&
            v.dis === x.dis &&
            v.accDis === x.accDis,
        ),
    )
  )
    a.push(
      "Deux contrats ont les mêmes caractéristiques. Écartez un double comptage.",
    );
  if (
    p.salary &&
    income(p, "sick", startOf(p)).reduce((x, y) => x + y, 0) > p.salary / 12
  )
    a.push(
      "Les rentes maladie dépassent le salaire brut. Vérifiez la coordination et le plafond de la caisse.",
    );
  return a;
}
