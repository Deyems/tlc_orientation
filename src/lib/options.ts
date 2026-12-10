/**
 * Outreach-day units a participant can choose to serve in.
 * Edit this list freely; the value is stored as text. The admin app reads
 * whatever values are in the database, so no change is needed there.
 */
export const UNITS = [
  { value: "Welfare", description: "Food, water and gifts" },
  { value: "Children", description: "Kids' activities and care" },
  { value: "Medical", description: "Health checks and first aid" },
  { value: "Prayer", description: "Intercession and ministry" },
  { value: "Counselling", description: "One-on-one conversations" },
] as const;

export type Unit = (typeof UNITS)[number]["value"];
export const UNIT_VALUES = UNITS.map((u) => u.value) as [Unit, ...Unit[]];
