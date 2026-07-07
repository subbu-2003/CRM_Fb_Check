// Units where the sub-unit conversion is always fixed at 1000.
// Matches UnitRepository._subUnitMap keys on the backend.
export const METRIC_UNIT_NAMES = new Set([
  "kilogram", "kilograms", "kg",
  "gram", "grams", "g",
  "liter", "litre", "liters", "litres", "l",
  "milliliter", "ml",
  "meter", "metre", "meters", "metres", "m",
  "kilometer", "kilometre", "km",
  "ton", "tonne",
  "gallon",
]);

/**
 * Returns true if the unit is a metric parent whose sub-unit
 * conversion is always 1000 (kg→g, l→ml, m→cm, etc.).
 */
export const isMetricUnit = (unitName = "") =>
  METRIC_UNIT_NAMES.has(unitName.toLowerCase().trim());

// Units where the sub-unit conversion is always fixed at 12.
export const DOZEN_UNIT_NAMES = new Set([
  "dozen", "dozens", "doz", "dz",
]);

/**
 * Returns true if the unit is a dozen-type whose sub-unit
 * conversion is always 12 (dozen → pieces).
 */
export const isDozenUnit = (unitName = "") =>
  DOZEN_UNIT_NAMES.has(unitName.toLowerCase().trim());

/**
 * Given a unitId, finds whether any primary unit in the list
 * has this as its subUnitId — i.e. the selected unit IS a sub-unit.
 */
export const isSubUnitOf = (selectedUnitId, units = []) =>
  units.some(
    (u) => u.subUnitId != null && Number(u.subUnitId) === Number(selectedUnitId)
  );

/**
 * Gets the parent unit for a given sub-unit id.
 */
export const getParentUnit = (selectedUnitId, units = []) =>
  units.find(
    (u) => u.subUnitId != null && Number(u.subUnitId) === Number(selectedUnitId)
  ) || null;

/**
 * Display quantity: if perUnit > 1, divide raw stored qty by perUnit.
 * Sub-units and piece-type units store quantity directly.
 */
export const toDisplayQty = (rawQty, perUnitQuantity) => {
  const perUnit = parseFloat(perUnitQuantity || 0);
  const raw = parseFloat(rawQty || 0);
  if (perUnit > 1) return Math.floor(raw / perUnit);
  return raw;
};