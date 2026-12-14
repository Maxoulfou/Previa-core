import { defaults, calculate, policy } from "./model";
import { money } from "./project";
const form = document.querySelector("form")!,
  out = document.querySelector("output")!;
function refresh() {
  const [need, ai, invalid, dis] = Array.from(
    document.querySelectorAll("input"),
    (i) => i.valueAsNumber,
  );
  const c = calculate(
    { ...defaults, need, ai, invalid, plans: [{ ...policy, dis }] },
    "dis",
  );
  out.textContent = form.checkValidity()
    ? money(c.total) +
      " par mois · " +
      (c.gap ? money(c.gap) + " à combler" : "Budget couvert")
    : "Vérifiez vos montants.";
}
form.oninput = refresh;
refresh();
