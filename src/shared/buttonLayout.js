/**
 * Buttons that a player can choose for units and techs.
 * See docs/BUTTON_LAYOUT.md for the format.
 */

// The fifth column is left out: gather point, automatic research and the page arrow
export const CHOOSABLE_BUTTONS = [1, 2, 3, 4, 6, 7, 8, 9, 11, 12, 13, 14, 21, 22, 23, 24, 26, 27, 28, 29, 31, 32, 33, 34];

// Same unit or tech in the same building
export function isSameButtonItem(a, b) {
  return a.building === b.building && a.unit === b.unit && a.tech === b.tech;
}

// Drops everything that is not a valid entry, civ files can come from anywhere
export function sanitizeButtonLayout(layout) {
  if (!Array.isArray(layout)) return [];
  const result = [];
  for (const entry of layout) {
    if (!entry || !Number.isInteger(entry.building) || !CHOOSABLE_BUTTONS.includes(entry.button)) continue;
    const isUnit = Number.isInteger(entry.unit) || entry.unit === 'unique';
    if (isUnit === Number.isInteger(entry.tech)) continue;
    const item = isUnit
      ? { building: entry.building, unit: entry.unit, button: entry.button }
      : { building: entry.building, tech: entry.tech, button: entry.button };
    if (!result.some((other) => isSameButtonItem(other, item))) result.push(item);
  }
  return result;
}

// Returns the first entry whose button is already used by another one
export function findSharedButton(layout) {
  return layout.find((entry, index) =>
    layout.slice(0, index).some((other) => other.building === entry.building && other.button === entry.button)
  );
}

// For backwards compatibility with Node.js require()
if (typeof module !== 'undefined' && module.exports) {
  module.exports = { CHOOSABLE_BUTTONS, isSameButtonItem, sanitizeButtonLayout, findSharedButton };
}
