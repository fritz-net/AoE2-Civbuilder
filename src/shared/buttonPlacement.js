/**
 * Places units and techs on the buttons of a building, so that the builder can show a change right away.
 * These are the rules of ButtonLayout::place in modding/buttonlayout.cpp, a test compares the two.
 * See docs/BUTTON_LAYOUT.md for the rules.
 */
import { CHOOSABLE_BUTTONS } from './buttonLayout.js';

const TOP_ROW = [1, 2, 3, 4];
const MIDDLE_ROW = [6, 7, 8, 9];
const BOTTOM_ROW = [11, 12, 13, 14];
const SECOND_PAGE = CHOOSABLE_BUTTONS.filter((button) => button > 20);
const BUTTON_10 = 10;
const ARROW_BUTTON = 15;

function matches(item, entry) {
  if (item.type === 'tech') return Number.isInteger(entry.tech) && item.keys.includes(entry.tech);
  return entry.unit === 'unique' ? item.key === 'unique' : Number.isInteger(entry.unit) && item.keys.includes(entry.unit);
}

function addPins(building, items, layout) {
  for (const entry of layout) {
    if (entry.building !== building.id || !CHOOSABLE_BUTTONS.includes(entry.button)) continue;
    if (items.some((item) => item.pinned && item.button === entry.button)) continue;
    const item = items.find((other) => !other.pinned && matches(other, entry));
    if (item) {
      item.pinned = true;
      item.button = entry.button;
    }
  }
}

// Returns false if there are not enough buttons
function tryPlace(items, reserved, secondPage) {
  // Button to item, null if it is kept free
  const taken = new Map(reserved.map((button) => [button, null]));
  // A pinned item always wins, also against an ally's unit
  items.forEach((item) => {
    if (item.pinned) taken.set(item.button, item);
    else item.button = 0;
  });

  const put = (item, button) => {
    item.button = button;
    taken.set(button, item);
  };
  const firstFree = (buttons) => buttons.find((button) => !taken.has(button)) ?? 0;
  const canKeep = (item) => !taken.has(item.origin) && !(secondPage && item.origin === ARROW_BUTTON);

  // The unique unit keeps its button first, then the units that were in the game first, which are the common ones
  const units = items
    .filter((item) => item.type === 'unit' && !item.pinned)
    .sort((a, b) => Number(b.key === 'unique') - Number(a.key === 'unique') || a.order - b.order);
  const movingUnits = [];
  units.forEach((unit) => {
    if (canKeep(unit)) put(unit, unit.origin);
    else movingUnits.push(unit);
  });

  // The upgrades of units that have to move are the first ones to give way
  const lineMoves = (tech) => movingUnits.includes(items[tech.line]);
  const techs = items
    .filter((item) => item.type === 'tech' && !item.pinned)
    .sort((a, b) => Number(lineMoves(a)) - Number(lineMoves(b)) || a.order - b.order);
  techs.forEach((tech) => {
    if (canKeep(tech)) put(tech, tech.origin);
  });

  let complete = true;
  movingUnits.forEach((unit) => {
    let button = firstFree(TOP_ROW);
    // Research moves down to make room for units
    for (const row of [MIDDLE_ROW, BOTTOM_ROW]) {
      button = button || firstFree(row);
      if (button) break;
      button = row.findLast((candidate) => taken.get(candidate)?.type === 'tech' && !taken.get(candidate).pinned) ?? 0;
      if (button) {
        taken.get(button).button = 0;
        break;
      }
    }
    if (!button && secondPage) button = firstFree(SECOND_PAGE);
    if (button) {
      put(unit, button);
    } else {
      complete = false;
      unit.button = unit.origin;
    }
  });

  techs.forEach((tech) => {
    if (tech.button) return;
    // Upgrades belong below their unit
    const below = tech.line >= 0 ? items[tech.line].button + 5 : 0;
    const button = firstFree([
      ...[...MIDDLE_ROW, ...BOTTOM_ROW].filter((candidate) => candidate === below),
      ...BOTTOM_ROW,
      ...MIDDLE_ROW,
      BUTTON_10,
      ...TOP_ROW,
      ...(secondPage ? SECOND_PAGE : [ARROW_BUTTON]),
    ]);
    if (button) {
      put(tech, button);
    } else {
      complete = false;
      tech.button = tech.origin;
    }
  });
  return complete;
}

/**
 * Returns the building with the buttons that its items get.
 * `building` is one from POST /button-layout for a civ without chosen buttons, `layout` has the chosen ones.
 */
export function placeButtons(building, layout) {
  const items = building.items.map((item) => ({ ...item, button: item.origin }));
  addPins(building, items, layout);
  const isMoved = items.some((item) => item.pinned && item.button !== item.origin);
  if (building.conflicts.length > 0 || isMoved) {
    const secondPage = items.some((item) => item.pinned && item.button > 20);
    if (!tryPlace(items, building.reserved, secondPage)) tryPlace(items, building.reserved, true);
  }
  return { ...building, items };
}
