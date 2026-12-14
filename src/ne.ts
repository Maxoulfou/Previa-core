// Ordinary taxable income. Source and validity period are explicit because
// Neuchâtel publishes a distinct income schedule starting in 2027.
export const neSource =
  "https://www.ne.ch/themes/impots/coefficients-et-baremes";
export const communes: Record<string, number> = {
  Boudry: 68,
  "Brot-Plamboz": 75,
  Cornaux: 74,
  Cortaillod: 66,
  Cressier: 77,
  "La Brévine": 75,
  "La Chaux-de-Fonds": 75,
  "La Chaux-du-Milieu": 75,
  "La Côte-aux-Fées": 75,
  "La Grande Béroche": 63,
  "La Sagne": 75,
  Laténa: 68,
  "Le Cerneux-Péquignot": 72,
  "Le Landeron": 66,
  "Le Locle": 69,
  "Les Planchettes": 77,
  "Les Ponts-de-Martel": 75,
  "Les Verrières": 79,
  Lignières: 67,
  Milvignes: 63,
  Neuchâtel: 65,
  Rochefort: 67,
  "Val-de-Ruz": 66,
  "Val-de-Travers": 76,
};
const bands = [
  [7700, 0],
  [10300, 1.98],
  [15500, 3.96],
  [20600, 7.92],
  [30900, 11.484],
  [41200, 11.781],
  [51500, 12.177],
  [61800, 12.672],
  [72100, 13.167],
  [82400, 13.662],
  [92700, 14.058],
  [103000, 14.355],
  [113300, 14.652],
  [123600, 14.949],
  [133900, 15.246],
  [144200, 15.345],
  [154500, 15.444],
  [164800, 15.543],
  [175100, 15.741],
  [185400, 15.939],
  [195700, 16.038],
  [206000, 16.038],
  [309000, 13.365],
  [412000, 13.6125],
];
export function neTax(income: number, town: string, split: boolean) {
  if (!Object.hasOwn(communes, town) || !Number.isFinite(income) || income < 0)
    throw Error("Base NE invalide");
  const factor = split ? 0.52 : 1;
  const base = income * factor;
  let simple = 0,
    low = 0;
  for (const [end, rate] of bands) {
    simple += (Math.max(0, Math.min(base, end) - low) * rate) / 100;
    low = end;
  }
  if (base > 412000) simple = base * 0.1386;
  const canton = Math.round((simple * 124) / factor) / 100,
    local = Math.round((simple * communes[town]) / factor) / 100;
  return { canton, local, total: Math.round(100 * (canton + local)) / 100 };
}
