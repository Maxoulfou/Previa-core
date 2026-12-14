import { rules } from "./rules";
export const cases = [
  ["death", "Décès", "heart", "Pour les bénéficiaires, sur la durée choisie."],
  [
    "dis",
    "Invalidité",
    "wheel",
    "Incapacité totale durable après la phase d’indemnités.",
  ],
  ["sick", "Maladie", "pulse", "Arrêt complet pendant la période indemnisée."],
  [
    "acc",
    "Accident",
    "band",
    "Incapacité totale pendant la période indemnisée.",
  ],
  [
    "job",
    "Perte d’emploi",
    "bag",
    "Chômage complet pendant la période indemnisée.",
  ],
  ["ret", "Retraite", "sun", "À la retraite, selon les prestations projetées."],
] as const;
export type Case = (typeof cases)[number][0];
export type Short = "sick" | "acc" | "job";
export const goalKeys = cases.map(([k]) => k + "Goal");
export type Child = { label: string; birth: string; endAge: number };
export const familyDefaults = {
  date: "",
  title: "",
  author: "",
  office: "",
  contact: "",
  married: false,
  joint: false,
  reserve: 0,
  avsLimit: rules.couple,
  children: [] as Child[],
};
export const extensions = {
  net: 0,
  dob: "",
  deathUntil: "",
  retAge: rules.referenceAge,
  remaining: 20,
  salaryDays: 0,
  waiting: 0,
  annual13: false,
  disChild: 0,
  disChildLpp: 0,
  orphan: 0,
  orphanPension: 0,
  orphanAcc: 0,
  survivorLaa: 0,
  stopSurvivor: false,
  payAfterDelay: false,
  delay: 730,
  jobHorizon: 36,
  capCoord: 0,
  deriveLaa: false,
  laaLimit: rules.insured,
  exactDays: 0,
  family: familyDefaults,
};
export const defaults = {
  ...extensions,
  name: "",
  salary: 0,
  need: 0,
  deathGoal: 0,
  sickGoal: 0,
  disGoal: 0,
  accGoal: 0,
  jobGoal: 0,
  retGoal: 0,
  avs: 0,
  ai: 0,
  surv: 0,
  partner: 0,
  child: 0,
  invalid: 0,
  pension: 0,
  deathCap: 0,
  deathYears: 15,
  retYears: 20,
  retCap: 0,
  retMode: "pension",
  sickRate: 0,
  sickMonths: 0,
  accRate: rules.accPercent,
  accMonths: 12,
  jobRate: rules.jobPercent,
  jobDays: 260,
  accAI: 0,
  accLaa: 0,
  accLpp: 0,
  cause: "sick",
  sickPay: 0,
  accPay: 0,
  jobPay: 0,
  sickFixed: false,
  accFixed: false,
  jobFixed: false,
  deathExtra: 0,
  disExtra: 0,
  accExtra: 0,
  sickExtra: 0,
  jobExtra: 0,
  retExtra: 0,
  plans: [] as Plan[],
};
export const policy = {
  label: "",
  type: "3a",
  death: 0,
  ret: 0,
  dis: 0,
  accDis: 0,
};
export type Plan = typeof policy;
export type Profile = typeof defaults;
export function demo(): Profile[] {
  const family = {
    ...familyDefaults,
    title: "Famille Martin",
    married: true,
    joint: true,
    reserve: 25000,
    children: [{ label: "Léa", birth: "2022-06-10", endAge: 18 }],
  };
  return [
    {
      ...defaults,
      name: "Camille Martin",
      net: 6100,
      family,
      dob: "1989-03-12",
      salaryDays: 30,
      disChild: 460,
      disChildLpp: 3600,
      orphan: 510,
      orphanPension: 4200,
      orphanAcc: 2100,
      survivorLaa: 1400,
      annual13: true,
      salary: 90000,
      need: 6000,
      surv: 1260,
      partner: 16200,
      child: 0,
      deathCap: 54000,
      deathYears: 15,
      ai: 2160,
      invalid: 23400,
      accAI: 2160,
      accLaa: 3840,
      avs: 2340,
      pension: 24960,
      sickRate: 80,
      sickMonths: 24,
      accMonths: 18,
      jobDays: 400,
      plans: [
        {
          ...policy,
          label: "Prévoyance liée",
          death: 72000,
          dis: 4800,
          ret: 96000,
        },
        {
          ...policy,
          type: "3b",
          label: "Assurance vie",
          death: 32400,
          dis: 2400,
          ret: 48000,
        },
      ],
    },
    {
      ...defaults,
      name: "Thomas Martin",
      net: 5150,
      family,
      dob: "1991-09-02",
      salaryDays: 30,
      disChild: 390,
      disChildLpp: 3000,
      orphan: 450,
      orphanPension: 3600,
      orphanAcc: 1800,
      survivorLaa: 1100,
      annual13: true,
      salary: 78000,
      need: 5600,
      ai: 1870,
      invalid: 21600,
      accAI: 1870,
      accLaa: 3330,
      avs: 2100,
      pension: 20400,
      deathCap: 96000,
      partner: 13200,
      surv: 1200,
      sickRate: 80,
      sickMonths: 18,
      jobDays: 260,
      plans: [
        { ...policy, label: "Police 3a", death: 96000, dis: 8400, ret: 132000 },
      ],
    },
  ];
}
export const labels = [
  "1er pilier & assurances",
  "2e pilier",
  "3e pilier",
  "Lacune",
];
export function calculate(p: Profile, k: Case) {
  const goal = p[`${k}Goal`] || p.need;
  const rows: {
    group: number;
    name: string;
    value: number;
    capital: number;
  }[] = [];
  function add(group: number, name: string, value: number, capital = 0) {
    if (value > 0) rows.push({ group, name, value, capital });
  }
  let months = 0;
  const periods = {
    dis: 0,
    job: p.jobDays / rules.workDays,
    sick: p.exactDays ? p.exactDays / 30.4375 : p.sickMonths,
    acc: p.exactDays ? p.exactDays / 30.4375 : p.accMonths,
    ret: 12 * p.retYears,
    death: supportMonths(p),
  };
  months = periods[k] ?? 0;
  const cap = (g: number, name: string, value: number) =>
    add(g, name, value / months, value);
  const accident = p.cause === "acc";
  const kids = childCount(p, Date.parse(p.family.date || today()));

  if (k === "death") {
    const avs = (p.stopSurvivor && !kids ? 0 : p.surv) + kids * p.orphan;
    add(0, "AVS survivants et orphelins", avs);
    const total = (p.partner + p.child + kids * p.orphanPension) / 12;
    const limit = lpp(p, total, avs);
    add(1, "Rente de partenaire", Math.min(p.partner / 12, limit));
    add(1, "Rentes d’orphelin", Math.max(0, limit - p.partner / 12));
    cap(1, "Capital décès LPP", p.deathCap);
  } else if (k === "ret") {
    add(0, "AVS vieillesse", p.avs * (p.annual13 ? 13 / 12 : 1));
    if (p.retMode === "pension") add(1, "Rente LPP", p.pension / 12);
    else cap(1, "Capital retraite LPP", p.retCap);
  } else if (k === "dis") {
    const ai = (accident ? p.accAI : p.ai) + kids * p.disChild;
    const insured = Math.min(p.salary, p.laaLimit) / 12;
    const laa = accident
      ? p.deriveLaa
        ? Math.min(0.8 * insured, Math.max(0, 0.9 * insured - ai))
        : p.accLaa
      : 0;
    add(0, "Rente AI, enfants inclus", ai);
    add(0, "Rente LAA coordonnée", laa);
    add(
      1,
      "Invalidité LPP",
      lpp(
        p,
        ((accident ? p.accLpp : p.invalid) + kids * p.disChildLpp) / 12,
        ai + laa,
      ),
    );
  } else {
    const base = k === "sick" ? p.salary : Math.min(p.laaLimit, p.salary);
    add(
      0,
      {
        sick: "Salaire ou indemnités maladie",
        acc: "Indemnités accident",
        job: "Assurance-chômage",
      }[k],
      months > 0
        ? p[`${k}Fixed`]
          ? p[`${k}Pay`]
          : ((base / 12) * p[`${k}Rate`]) / 100
        : 0,
    );
  }
  if (k === "dis" || k === "death" || k === "ret")
    p.plans.forEach((plan) => {
      const name = plan.type + " · " + (plan.label || "Contrat");
      if (k === "dis") add(2, name, plan[accident ? "accDis" : "dis"] / 12);
      else cap(2, name, plan[k]);
    });
  add(0, "Autres prestations", p[`${k}Extra`]);
  const parts = [0, 1, 2].map((i) =>
    rows.reduce((s, r) => s + (r.group === i ? r.value : 0), 0),
  );
  const total = parts.reduce((s, r) => s + r, 0);
  const gap = Math.max(0, goal - total),
    surplus = Math.max(0, total - goal);
  const rate = Math.min(1, total / goal);
  const capital = rows.reduce((s, r) => s + r.capital, 0);
  return { k, goal, total, parts, rows, gap, surplus, rate, capital, months };
}
export function metrics(p: Profile) {
  const all = cases.map(([k]) => calculate(p, k));
  return { all, avg: all.reduce((s, c) => s + c.rate, 0) / all.length };
}
export function sanitize(obj: unknown): Profile[] {
  if (!Array.isArray(obj) || !obj.length || obj.length > 100) throw Error();
  function clean(v: Record<string, unknown>, schema: object): unknown {
    return Object.fromEntries(
      Object.entries(schema).map(([k, d]) => {
        let x = v[k];
        if (k === "family") {
          const family = clean(
            { ...familyDefaults, ...(x as object) },
            familyDefaults,
          ) as typeof familyDefaults;
          if (family.date && !isDate(family.date))
            throw Error("Date d’analyse incorrecte.");
          return [k, family];
        }
        if (k === "children") {
          if (!Array.isArray(x) || x.length > 20)
            throw Error("20 enfants maximum.");
          return [
            k,
            x.map((child) => {
              const c = clean(child, {
                label: "",
                birth: "",
                endAge: 18,
              }) as Child;
              if (
                !isDate(c.birth) ||
                !Number.isInteger(c.endAge) ||
                c.endAge < 18 ||
                c.endAge > 25
              )
                throw Error(
                  "Vérifiez les dates et les âges de fin de rente des enfants.",
                );
              return c;
            }),
          ];
        }
        if ((k === "dob" || k === "deathUntil") && x && !isDate(String(x)))
          throw Error("Date de naissance incorrecte.");
        if (
          typeof x === "number" &&
          (([
            "retAge",
            "remaining",
            "jobHorizon",
            "laaLimit",
            "avsLimit",
          ].includes(k) &&
            x <= 0) ||
            (["deathYears", "retYears", "retAge", "remaining"].includes(k) &&
              x > 100) ||
            (["salaryDays", "delay", "waiting", "exactDays"].includes(k) &&
              x > 36500) ||
            (["capCoord"].includes(k) && x > 100))
        )
          throw Error("Vérifiez les durées et les plafonds.");
        if (
          typeof x === "number" &&
          [
            "jobDays",
            "jobHorizon",
            "waiting",
            "delay",
            "salaryDays",
            "exactDays",
            "retAge",
            "remaining",
          ].includes(k) &&
          !Number.isInteger(x)
        )
          throw Error("Les durées doivent être entières.");
        if (k === "plans") {
          if (!Array.isArray(x) || x.length > 100) throw Error();
          return [k, x.map((z) => clean(z, policy))];
        }
        if (typeof x !== typeof d) throw Error();
        if (
          typeof x === "number" &&
          (!Number.isFinite(x) ||
            x < 0 ||
            x > 1e9 ||
            (k.endsWith("Rate") && x > 100) ||
            (["need", "retYears", "deathYears"].includes(k) && x <= 0))
        )
          throw Error();
        if (
          typeof x === "string" &&
          (x.length > 80 || (k === "name" && !x.trim()))
        )
          throw Error();
        if (
          (k === "cause" && !["sick", "acc"].includes(String(x))) ||
          (k === "type" && !["3a", "3b"].includes(String(x))) ||
          (k === "retMode" && !["pension", "capital"].includes(String(x)))
        )
          throw Error();
        return [k, x];
      }),
    );
  }
  const list = obj.map(
    (p) => clean({ ...extensions, ...p }, defaults) as Profile,
  );
  for (const p of list)
    if (p.deathUntil && supportMonths(p) <= 0)
      throw Error("La fin du soutien doit suivre la date d’analyse.");
  return list;
}
// Hypothesis of continuous loss of income. The user supplies the coordinated annuities.
export function horizon(p: Profile, k: Short, years = 3) {
  const first = calculate(p, k);
  const next =
    k === "job"
      ? { total: 0, goal: first.goal }
      : calculate({ ...p, cause: k }, "dis");
  const periods = Array.from({ length: years * 12 }, (_, m) => {
    const share = Math.max(0, Math.min(1, first.months - m));
    const paid = first.total * share + next.total * (1 - share);
    const gap =
      first.gap * share + Math.max(0, next.goal - next.total) * (1 - share);
    const goal = first.goal * share + next.goal * (1 - share);
    return { paid, gap, goal, rate: 1 - gap / goal };
  });
  return { periods, totalGap: periods.reduce((a, b) => a + b.gap, 0), next };
}

export function isDate(s: string) {
  return (
    /^\d{4}-\d{2}-\d{2}$/.test(s) &&
    Number.isFinite(Date.parse(s)) &&
    new Date(s).toISOString().slice(0, 10) === s &&
    s >= "1900-01-01" &&
    s <= "2200-12-31"
  );
}
export function today() {
  return new Intl.DateTimeFormat("sv-SE", { timeZone: "Europe/Zurich" }).format(
    new Date(),
  );
}

export const afterBirthday = (iso: string, years: number) => {
  const x = new Date(iso);
  return Date.UTC(x.getUTCFullYear() + years, x.getUTCMonth() + 1, 1);
};

export function childCount(p: Profile, t: number) {
  return p.family.children.filter(
    (c) => Date.parse(c.birth) <= t && afterBirthday(c.birth, c.endAge) > t,
  ).length;
}

export function lpp(p: Profile, amount: number, base: number) {
  return p.capCoord
    ? Math.min(amount, Math.max(0, (p.salary * p.capCoord) / 1200 - base))
    : amount;
}
function supportMonths(p: Profile) {
  if (!p.deathUntil) return p.deathYears * 12;
  function serial(date: number) {
    const d = new Date(date),
      y = d.getUTCFullYear(),
      m = d.getUTCMonth();
    return (
      y * 12 +
      m +
      (d.getUTCDate() - 1) / new Date(Date.UTC(y, m + 1, 0)).getUTCDate()
    );
  }
  return (
    serial(Date.parse(p.deathUntil) + 86400000) -
    serial(Date.parse(p.family.date || today()))
  );
}
