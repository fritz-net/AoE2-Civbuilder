/**
 * Composable for managing Custom Unique Unit data and validation
 * Based on the ruleset defined in docs/CUSTOM_UU_RULESET.md
 * 
 * IMPORTANT: Keep this file in sync with docs/CUSTOM_UU_RULESET.md
 * Any rule changes should be documented in both locations.
 */

import { ref, computed, type Ref } from 'vue';

export interface ResourceCost {
  food: number;
  wood: number;
  stone: number;
  gold: number;
}

export interface AttackBonus {
  class: number;  // Armor class ID
  amount: number; // Bonus damage amount
}

export interface EliteStats {
  health: number;
  attack: number;
  meleeArmor: number;
  pierceArmor: number;
  range: number;
  speed: number;
}

export interface CustomUUData {
  type: 'custom';
  version?: number; // See upgradeCustomUnit
  unitType: 'infantry' | 'cavalry' | 'archer' | 'siege';
  baseUnit: number;
  name: string;
  health: number;
  attack: number;
  meleeArmor: number;
  pierceArmor: number;
  attackSpeed: number;
  speed: number;
  range: number;
  minRange: number; // Minimum range (1 for ranged units, 0 for melee)
  cost: ResourceCost;
  trainTime: number;
  lineOfSight: number;
  heroMode: boolean;
  attackBonuses: AttackBonus[];
  eliteStats?: EliteStats; // Auto-calculated elite stats
}

export interface ValidationError {
  field: string;
  message: string;
  severity: 'error' | 'warning';
}

export type EditorMode = 'demo' | 'build' | 'draft';

export interface BaseUnitOption {
  id: number;
  name: string;
  type: 'infantry' | 'cavalry' | 'archer' | 'siege';
  isRanged: boolean;
  isMelee: boolean; // Some units like Throwing Axeman, Mameluk are both ranged AND melee
  uuGraphicId: number | null; // Unit ID for the icon of a unique unit, null means use techtreeIconId
  techtreeIconId?: number; // Unit ID for techtree icon
  range?: number; // Override default range for this base unit
  minRange?: number; // Override default min range for this base unit
  note?: string; // What the custom unit keeps or loses of the base unit and the stats don't show

  // TODO use base cost, same base units need to incur cost because of passive effects
}

interface UnitTypeDefaults {
  baseUnit: number;
  health: number;
  attack: number;
  speed: number;
  range: number;
  armor: { melee: number; pierce: number };
  cost: ResourceCost;
  trainTime: number;
}

const UNIT_TYPE_DEFAULTS: Record<string, UnitTypeDefaults> = {
  infantry: {
    baseUnit: 725, // Jaguar Warrior
    health: 60,
    attack: 8,
    speed: 1.0,
    range: 0,
    armor: { melee: 0, pierce: 0 },
    cost: { food: 65, wood: 0, stone: 0, gold: 20 }, // Asymmetrical: more food, less gold
    trainTime: 14
  },
  cavalry: {
    baseUnit: 38, // Knight
    health: 100,
    attack: 10,
    speed: 1.35,
    range: 0,
    armor: { melee: 2, pierce: 1 },
    cost: { food: 60, wood: 0, stone: 0, gold: 85 }, // Asymmetrical: less food, more gold
    trainTime: 22
  },
  archer: {
    baseUnit: 763, // Plumed Archer
    health: 40,
    attack: 6,
    speed: 0.96,
    range: 4,
    armor: { melee: 0, pierce: 0 },
    cost: { food: 0, wood: 55, stone: 0, gold: 20 }, // Asymmetrical: more wood, less gold
    trainTime: 18
  },
  siege: {
    baseUnit: 1258, // Battering Ram
    health: 150,
    attack: 12,
    speed: 0.7,
    range: 0,
    armor: { melee: -3, pierce: 7 },
    cost: { food: 0, wood: 135, stone: 0, gold: 40 }, // Asymmetrical: much more wood, less gold
    trainTime: 36
  }
};

const ARMOR_CLASS_NAMES: Record<number, string> = {
  1: 'Infantry',
  // 2 - Turtle ships
  3: 'Base Pierce',
  4: 'Base Melee',
  5: 'War Elephants',
  8: 'Cavalry',

  11: 'Buildings', // All Buildings (except Port)
  13: 'Stone Buildings', // walls, gates, towers (not castles?)
  //14: 'Predator Animals',
  15: 'Archers',
  // 16 ships and saboteur
  //17: 'Rams & Trebuchet & Siege Towers',
  // 18 Trees
  19: 'Unique Units', // except turtle shit
  20: 'Siege Weapons',
  21: 'Standard Buildings',
  22: 'Walls & Gates',
  23: 'Gunpowder Units',
  //24: 'Hunted Predator Animals',
  25: 'Monks',
  26: 'Castle',
  27: 'Spearman',
  28: 'Cavalry Archers',
  29: 'Eagle Warriors',
  30: 'Camels',
  //31: 'Leitis Attack',
  32: 'Condottiero',
  34: 'Fishing Ships',
  35: 'Mamelukes',
  36: 'Heros'
};

// Base unit options for each type. The IDs are the unit IDs in empires2_x2_p1.dat, __tests__/customUnitBaseUnits.test.js
// checks them. uuGraphicId and techtreeIconId are file names in public/aoe2techtree/img/Units.
const BASE_UNIT_OPTIONS: Record<string, BaseUnitOption[]> = {
  infantry: [
    // simple units
    { id: 1699, name: 'Flemish Militia', type: 'infantry', isRanged: false, isMelee: true, uuGraphicId: null, techtreeIconId: 1699 },
    { id: 1697, name: 'Flemish Militia Female', type: 'infantry', isRanged: false, isMelee: true, uuGraphicId: null, techtreeIconId: 1699 }, // we need to use the male icon since the female one is missing

    { id: 74, name: 'Militia Line', type: 'infantry', isRanged: false, isMelee: true, uuGraphicId: null, techtreeIconId: 74 },
    { id: 75, name: 'Man-at-Arms', type: 'infantry', isRanged: false, isMelee: true, uuGraphicId: null, techtreeIconId: 75 },
    { id: 77, name: 'Longswordman', type: 'infantry', isRanged: false, isMelee: true, uuGraphicId: null, techtreeIconId: 77 },
    { id: 473, name: 'Two-Handed Swordsman', type: 'infantry', isRanged: false, isMelee: true, uuGraphicId: null, techtreeIconId: 473 },
    { id: 567, name: 'Champion', type: 'infantry', isRanged: false, isMelee: true, uuGraphicId: null, techtreeIconId: 567 },
    
    { id: 93, name: 'Spearman Line', type: 'infantry', isRanged: false, isMelee: true, uuGraphicId: null, techtreeIconId: 93 },
    { id: 358, name: 'Pikeman', type: 'infantry', isRanged: false, isMelee: true, uuGraphicId: null, techtreeIconId: 358 },
    { id: 359, name: 'Halberdier', type: 'infantry', isRanged: false, isMelee: true, uuGraphicId: null, techtreeIconId: 359 },

    { id: 751, name: 'Eagle Scout', type: 'infantry', isRanged: false, isMelee: true, uuGraphicId: null, techtreeIconId: 751, note: 'Resists conversion.' },
    { id: 753, name: 'Eagle Warrior', type: 'infantry', isRanged: false, isMelee: true, uuGraphicId: null, techtreeIconId: 753, note: 'Resists conversion.' },
    { id: 752, name: 'Elite Eagle Warrior', type: 'infantry', isRanged: false, isMelee: true, uuGraphicId: null, techtreeIconId: 752, note: 'Resists conversion.' },

    // uu based units
    { id: 725, name: 'Jaguar Warrior', type: 'infantry', isRanged: false, isMelee: true, uuGraphicId: 725, note: 'Gains attack when it defeats military units.' }, // elite is 725 in web techtree; 1067=Itzcoat
    { id: 232, name: 'Woad Raider', type: 'infantry', isRanged: false, isMelee: true, uuGraphicId: 534 }, // elite=534
    { id: 41, name: 'Huskarl', type: 'infantry', isRanged: false, isMelee: true, uuGraphicId: 41 }, // elite=555
    { id: 291, name: 'Samurai', type: 'infantry', isRanged: false, isMelee: true, uuGraphicId: 291, note: 'The charged attack of the Samurai is not kept.' }, // elite=560
    { id: 1735, name: 'Urumi Swordsman', type: 'infantry', isRanged: false, isMelee: true, uuGraphicId: 1735, note: 'The charged area attack of the Urumi Swordsman is not kept.' }, // elite=1737
    { id: 1016, name: 'Shotel Warrior', type: 'infantry', isRanged: false, isMelee: true, uuGraphicId: 1016 }, // elite=1018
    { id: 1747, name: 'Ghulam', type: 'infantry', isRanged: false, isMelee: true, uuGraphicId: 1747, note: 'Damages units behind its target.' }, // elite=1749
    { id: 1920, name: 'Liao Dao', type: 'infantry', isRanged: false, isMelee: true, uuGraphicId: 1920, note: 'Wounds enemies, which deals damage over time.' }, // elite=1922
    { id: 1123, name: 'Karambit', type: 'infantry', isRanged: false, isMelee: true, uuGraphicId: 1123, note: 'Takes half a population space.' }, // elite=1125
    { id: 1701, name: 'Obuch', type: 'infantry', isRanged: false, isMelee: true, uuGraphicId: 1701, note: 'Tears the armor of the units it fights.' }, // elite=1703
    { id: 1959, name: 'White Feather Guard', type: 'infantry', isRanged: false, isMelee: true, uuGraphicId: 1959, note: 'Slows down the units it attacks.' }, // elite=1961
    { id: 1658, name: 'Serjeant', type: 'infantry', isRanged: false, isMelee: true, uuGraphicId: 1658, note: 'Can construct Donjons if the civilization has them.' }, // elite=1659
    { id: 25, name: 'Teutonic Knight', type: 'infantry', isRanged: false, isMelee: true, uuGraphicId: 25, note: 'Resists conversion.' }, // elite = 554
    { id: 692, name: 'Berserk', type: 'infantry', isRanged: false, isMelee: true, uuGraphicId: 692 }, // elite=694

    // ranged melee uu based units
    // TODO add allowed maxRange properties and adopt rule to directly use those in validation
    { id: 281, name: 'Throwing Axeman', type: 'infantry', isRanged: true, isMelee: true, range: 3, minRange: 0, uuGraphicId: 281 }, // Hybrid ranged+melee; elite=531
    { id: 1013, name: 'Gbeto', type: 'infantry', isRanged: true, isMelee: true, range: 5, minRange: 0, uuGraphicId: 1013 }, // Hybrid ranged+melee; elite=1015
    { id: 879, name: 'Kamayuk', type: 'infantry', isRanged: true, isMelee: true, range: 1, minRange: 0, uuGraphicId: 879 }, // Hybrid ranged+melee (1 range); elit=881

    // cheat, campaign and scenario based units
    // 1145 ninja
    // swiss pikeman
    // flamethrower
  ],
  cavalry: [
    { id: 40, name: 'Cataphract', type: 'cavalry', isRanged: false, isMelee: true, uuGraphicId: 40, note: 'Takes 12 less bonus damage from attacks against cavalry.' },
    { id: 876, name: 'Boyar', type: 'cavalry', isRanged: false, isMelee: true, uuGraphicId: 876 },
    { id: 239, name: 'War Elephant', type: 'cavalry', isRanged: false, isMelee: true, uuGraphicId: 239, note: 'Damages units around its target. Resists conversion.' },
    { id: 1132, name: 'Battle Elephant', type: 'cavalry', isRanged: false, isMelee: true, uuGraphicId: 1132, note: 'Damages units around its target. Resists conversion.' },
    { id: 282, name: 'Mameluke', type: 'cavalry', isRanged: true, isMelee: true, range: 3, minRange: 0, uuGraphicId: 282 }, // Hybrid ranged+melee
    { id: 1370, name: 'Steppe Lancer', type: 'cavalry', isRanged: true, isMelee: true, range: 1, minRange: 0, uuGraphicId: 1370 }, // Hybrid ranged+melee (1 range, 0 min range)
    { id: 38, name: 'Knight Line', type: 'cavalry', isRanged: false, isMelee: true, uuGraphicId: null, techtreeIconId: 38 },
    { id: 329, name: 'Camel Line', type: 'cavalry', isRanged: false, isMelee: true, uuGraphicId: null, techtreeIconId: 329 },
    { id: 546, name: 'Light Cavalry', type: 'cavalry', isRanged: false, isMelee: true, uuGraphicId: null, techtreeIconId: 546, note: 'Resists conversion.' },
    { id: 441, name: 'Hussar', type: 'cavalry', isRanged: false, isMelee: true, uuGraphicId: null, techtreeIconId: 441, note: 'Resists conversion.' },

    // 1723 crusader knight
    // 1570 xolotl Warrior

  ],
  archer: [
    { id: 8, name: 'Longbowman', type: 'archer', isRanged: true, isMelee: false, uuGraphicId: 8 },
    { id: 763, name: 'Plumed Archer', type: 'archer', isRanged: true, isMelee: false, uuGraphicId: 763 },
    { id: 73, name: 'Chu Ko Nu', type: 'archer', isRanged: true, isMelee: false, uuGraphicId: 73, note: 'Fires several arrows per attack.' },
    { id: 11, name: 'Mangudai', type: 'archer', isRanged: true, isMelee: false, uuGraphicId: 11 },
    { id: 1010, name: 'Genitour', type: 'archer', isRanged: true, isMelee: false, uuGraphicId: 1010 },
    { id: 4, name: 'Archer Line', type: 'archer', isRanged: true, isMelee: false, uuGraphicId: null, techtreeIconId: 4 },
    { id: 24, name: 'Crossbowman', type: 'archer', isRanged: true, isMelee: false, uuGraphicId: null, techtreeIconId: 24 },
    { id: 39, name: 'Cavalry Archer', type: 'archer', isRanged: true, isMelee: false, uuGraphicId: null, techtreeIconId: 39 },

    // 1800=Composite Bowman
  ],
  siege: [
    { id: 827, name: 'War Wagon', type: 'siege', isRanged: true, isMelee: false, range: 6, minRange: 1, uuGraphicId: 827 },
    { id: 280, name: 'Mangonel Line', type: 'siege', isRanged: true, isMelee: false, range: 7, minRange: 3, uuGraphicId: null, techtreeIconId: 280, note: 'Fires several projectiles with area damage.' },
    { id: 279, name: 'Scorpion', type: 'siege', isRanged: true, isMelee: false, range: 5, minRange: 1, uuGraphicId: null, techtreeIconId: 279 },
    { id: 36, name: 'Bombard Cannon', type: 'siege', isRanged: true, isMelee: false, range: 12, minRange: 5, uuGraphicId: null, techtreeIconId: 36, note: 'Damages units around its target.' },
    { id: 1258, name: 'Battering Ram', type: 'siege', isRanged: false, isMelee: true, range: 0, minRange: 0, uuGraphicId: null, techtreeIconId: 1258 },
  ]
};

// Units saved before CUSTOM_UU_VERSION 2 have IDs that belong to other units, e.g. to Itzcoatl instead of the Jaguar Warrior
const CUSTOM_UU_VERSION = 2;
const OLD_BASE_UNITS: Record<string, Record<number, number>> = {
  infantry: { 1067: 725 },
  cavalry: { 1281: 40, 1269: 876, 1755: 239, 1663: 282, 1794: 1370, 1721: 38, 207: 329 },
  archer: { 873: 8, 850: 763, 1225: 73, 1231: 11, 1036: 1010, 5: 4, 943: 39 },
  siege: { 1699: 827, 706: 1258 }
};

export const MAX_LINE_OF_SIGHT = 15;

const FIELD_NAMES: Record<string, string> = {
  baseUnit: 'Base unit ID',
  health: 'Health',
  attack: 'Attack',
  meleeArmor: 'Melee armor',
  pierceArmor: 'Pierce armor',
  attackSpeed: 'Attack speed',
  speed: 'Speed',
  range: 'Range',
  minRange: 'Minimum range',
  lineOfSight: 'Line of sight',
  trainTime: 'Train time',
  food: 'Food cost',
  wood: 'Wood cost',
  stone: 'Stone cost',
  gold: 'Gold cost'
};

/** Units don't attack what they can't see. Elite archers and siege units get +1 range. */
export function getDefaultLineOfSight(range: number): number {
  return Math.min(Math.max(5, range + 2), MAX_LINE_OF_SIGHT);
}

export function getTotalCost(cost: ResourceCost): number {
  return Object.values(cost).reduce((total, amount) => total + Number(amount), 0); // Emptied inputs are ''
}

export function isCustomUnit(value: unknown): value is CustomUUData {
  return typeof value === 'object' && value !== null && (value as CustomUUData).type === 'custom';
}

/** Copy of a loaded unit, with the base unit that was meant when it was saved and without negative pierce armor */
export function upgradeCustomUnit(unit: CustomUUData): CustomUUData {
  const copy: CustomUUData = JSON.parse(JSON.stringify(unit));
  if ((copy.version ?? 1) < CUSTOM_UU_VERSION) {
    copy.baseUnit = OLD_BASE_UNITS[copy.unitType]?.[copy.baseUnit] ?? copy.baseUnit;
    copy.version = CUSTOM_UU_VERSION;
  }
  copy.pierceArmor = Math.max(copy.pierceArmor, 0);
  return copy;
}

export function useCustomUU(initialMode: EditorMode = 'demo') {
  const customUnit: Ref<CustomUUData | null> = ref(null);
  const isCustomMode = ref(false);
  const validationErrors: Ref<ValidationError[]> = ref([]);
  const editorMode: Ref<EditorMode> = ref(initialMode);
  const maxPoints: Ref<number | null> = ref(null); // null = unlimited

  const createCustomUnit = (unitType: 'infantry' | 'cavalry' | 'archer' | 'siege'): CustomUUData => {
    const defaults = UNIT_TYPE_DEFAULTS[unitType];
    const isRangedType = defaults.range > 0;
    
    // Siege units get +10 attack vs buildings for free (see CUSTOM_UU_RULESET.md)
    const bonuses: AttackBonus[] = [];
    if (unitType === 'siege') {
      bonuses.push({ class: 11, amount: 10 }); // +10 vs Buildings
    }
    
    return {
      type: 'custom',
      version: CUSTOM_UU_VERSION,
      unitType,
      baseUnit: defaults.baseUnit,
      name: `Custom ${unitType.charAt(0).toUpperCase() + unitType.slice(1)}`,
      health: defaults.health,
      attack: defaults.attack,
      meleeArmor: defaults.armor.melee,
      pierceArmor: defaults.armor.pierce,
      attackSpeed: 2.0,
      speed: defaults.speed,
      range: defaults.range,
      minRange: isRangedType ? 1 : 0, // Start with 1 min range for ranged units, 0 for melee
      cost: { ...defaults.cost },
      trainTime: defaults.trainTime,
      lineOfSight: getDefaultLineOfSight(defaults.range),
      heroMode: false,
      attackBonuses: bonuses
    };
  };

  const validateUnit = (unit: CustomUUData): ValidationError[] => {
    const errors: ValidationError[] = [];

    // An emptied input is '' instead of a number. The DAT only has room for whole numbers in the second group.
    const { attackSpeed, speed, minRange, health, attack, meleeArmor, pierceArmor, range, lineOfSight, trainTime, baseUnit: baseUnitID, cost } = unit;
    const numbers: Record<string, unknown> = { attackSpeed, speed };
    const wholeNumbers: Record<string, unknown> = { baseUnit: baseUnitID, health, attack, meleeArmor, pierceArmor, range, minRange, lineOfSight, trainTime, ...cost };
    unit.attackBonuses.forEach((bonus, index) => { wholeNumbers[`attackBonus${index + 1}`] = bonus.amount; });
    for (const [field, value] of Object.entries({ ...numbers, ...wholeNumbers })) {
      const isWhole = field in wholeNumbers;
      if (isWhole ? !Number.isInteger(value) : !Number.isFinite(value)) {
        errors.push({
          field,
          message: `${FIELD_NAMES[field] ?? `Attack bonus ${field.slice('attackBonus'.length)}`} must be a ${isWhole ? 'whole ' : ''}number`,
          severity: 'error'
        });
      }
    }

    // Name validation
    if (unit.name.trim().length === 0 || unit.name.length > 30) {
      errors.push({
        field: 'name',
        message: 'Name must be 1-30 characters',
        severity: 'error'
      });
    }

    // Health validation (max increased to 400)
    if (unit.health < 15 || unit.health > 400) {
      errors.push({
        field: 'health',
        message: 'Health must be between 15 and 400',
        severity: 'error'
      });
    }

    // Attack validation (min changed to 1)
    if (unit.attack < 1 || unit.attack > 35) {
      errors.push({
        field: 'attack',
        message: 'Attack must be between 1 and 35',
        severity: 'error'
      });
    }

    // Armor validation
    if (unit.meleeArmor < -3 || unit.meleeArmor > 10) {
      errors.push({
        field: 'meleeArmor',
        message: 'Melee armor must be between -3 and 10',
        severity: 'error'
      });
    }

    // The game counts negative pierce armor as 10000
    if (unit.pierceArmor < 0 || unit.pierceArmor > 10) {
      errors.push({
        field: 'pierceArmor',
        message: 'Pierce armor must be between 0 and 10',
        severity: 'error'
      });
    }

    // Speed validation
    if (unit.speed < 0.5 || unit.speed > 1.65) {
      errors.push({
        field: 'speed',
        message: 'Speed must be between 0.5 and 1.65',
        severity: 'error'
      });
    }

    // Attack speed validation
    if (unit.attackSpeed < 0.8 || unit.attackSpeed > 6) {
      errors.push({
        field: 'attackSpeed',
        message: 'Attack speed must be between 0.8 and 6 seconds',
        severity: 'error'
      });
    }

    // Line of sight validation
    if (unit.lineOfSight < 3 || unit.lineOfSight > MAX_LINE_OF_SIGHT) {
      errors.push({
        field: 'lineOfSight',
        message: `Line of sight must be between 3 and ${MAX_LINE_OF_SIGHT}`,
        severity: 'error'
      });
    } else if (unit.lineOfSight < unit.range) {
      errors.push({
        field: 'lineOfSight',
        message: 'Line of sight is lower than the range, the unit only attacks what it sees',
        severity: 'warning'
      });
    }

    // Range validation
    if (unit.range < 0 || unit.range > 12) {
      errors.push({
        field: 'range',
        message: 'Range must be between 0 and 12',
        severity: 'error'
      });
    }

    // Min range validation
    if (unit.minRange < 0 || unit.minRange > unit.range) {
      errors.push({
        field: 'minRange',
        message: `Minimum range must be between 0 and ${unit.range}`,
        severity: 'error'
      });
    }

    // Min range should be 0 for melee-only units
    if (unit.range === 0 && unit.minRange !== 0) {
      errors.push({
        field: 'minRange',
        message: 'Minimum range must be 0 for melee units (range = 0)',
        severity: 'error'
      });
    }

    // Units that shoot can't be turned into melee units, the attack type comes from the base unit
    if (unit.range === 0 && getBaseUnitOption(unit.baseUnit)?.isRanged) {
      errors.push({
        field: 'range',
        message: 'Range must be at least 1 for this base unit',
        severity: 'error'
      });
    }

    // Type-specific range validation (see CUSTOM_UU_RULESET.md)
    // Honor base unit ranges: if unit started from hybrid base unit (Throwing Axeman, Gbeto, Mameluke),
    // allow up to +2 range from base unit starting range
    const baseUnit = getBaseUnitOption(unit.baseUnit);
    const baseUnitRange = baseUnit?.range ?? 0;
    
    // Hybrid units (Throwing Axeman, Gbeto, Mameluke) can have +2 range beyond their base at 30 pts/range
    const isHybridUnit = baseUnit && baseUnit.isRanged && baseUnit.isMelee;
    const maxAllowedRange = isHybridUnit ? baseUnitRange + 2 : (unit.unitType === 'infantry' ? 5 : 5);
    
    // Infantry: generally melee (range 0) or 1 for Kamayuk
    // Throwing Axeman (base 3) and Gbeto (base 5) can have up to +2 range
    if (unit.unitType === 'infantry' && unit.range > maxAllowedRange) {
      if (isHybridUnit) {
        errors.push({
          field: 'range',
          message: `${baseUnit.name} can have up to range ${maxAllowedRange} (base ${baseUnitRange} + 2)`,
          severity: 'error'
        });
      } else {
        errors.push({
          field: 'range',
          message: 'Infantry can have range 0-5 (typical: 0=melee, 1=Kamayuk, 3=Throwing Axeman, 5=Gbeto)',
          severity: 'error'
        });
      }
    }
    
    // Cavalry: range 0 (melee), 1 for Steppe Lancer, or 3-5 for Mameluke
    // Mameluke (base 3) can have up to range 5 (base 3 + 2)
    if (unit.unitType === 'cavalry') {
      if (unit.range > maxAllowedRange) {
        if (isHybridUnit) {
          errors.push({
            field: 'range',
            message: `${baseUnit.name} can have up to range ${maxAllowedRange} (base ${baseUnitRange} + 2)`,
            severity: 'error'
          });
        } else {
          errors.push({
            field: 'range',
            message: 'Cavalry can have range 0-1 or 3-5 (typical: 0=melee, 1=Steppe Lancer, 3=Mameluke). Range 2 not allowed.',
            severity: 'error'
          });
        }
      }
      
      // Cavalry with range 2 is not allowed UNLESS it's a hybrid unit with base range >= 1
      if (unit.range === 2 && !(isHybridUnit && baseUnitRange >= 1)) {
        errors.push({
          field: 'range',
          message: 'Cavalry cannot have range 2 (gap between unit types). Use 0-1 or 3-5.',
          severity: 'error'
        });
      }
    }

    // Cost validation
    if (Object.values(unit.cost).some(amount => amount < 0)) {
      errors.push({
        field: 'cost',
        message: 'Costs can\'t be negative',
        severity: 'error'
      });
    }

    const totalCost = getTotalCost(unit.cost);
    if (totalCost < 30) {
      errors.push({
        field: 'cost',
        message: 'Total cost must be at least 30 resources',
        severity: 'error'
      });
    }

    const resources = Object.values(unit.cost).filter(amount => amount > 0).length;
    if (resources > 2) {
      errors.push({
        field: 'cost',
        message: 'A unit can cost at most two different resources',
        severity: 'error'
      });
    }

    // Train time validation
    if (unit.trainTime < 6 || unit.trainTime > 90) {
      errors.push({
        field: 'trainTime',
        message: 'Train time must be between 6 and 90 seconds',
        severity: 'error'
      });
    }

    if (maxPoints.value !== null && calculatePowerBudget(unit) > maxPoints.value) {
      errors.push({
        field: 'budget',
        message: `Unit uses ${calculatePowerBudget(unit)} of ${maxPoints.value} points`,
        severity: 'warning'
      });
    }

    // Balance warnings
    if (unit.health > 120 && unit.speed > 1.3) {
      errors.push({
        field: 'balance',
        message: 'High HP with high speed may be overpowered',
        severity: 'warning'
      });
    }

    if (unit.attack > 15 && unit.health > 100) {
      errors.push({
        field: 'balance',
        message: 'High attack with high HP may be overpowered',
        severity: 'warning'
      });
    }

    // Attack bonus validation
    const maxBonuses = unit.unitType === 'archer' || unit.unitType === 'siege' ? 4 : 3;
    if (unit.attackBonuses.length > maxBonuses) {
      errors.push({
        field: 'attackBonuses',
        message: `Maximum ${maxBonuses} attack bonuses allowed for ${unit.unitType}`,
        severity: 'error'
      });
    }
    if (unit.attackBonuses.some(({ amount }) => amount < 1 || amount > 30)) {
      errors.push({
        field: 'attackBonuses',
        message: 'Attack bonuses must be between 1 and 30',
        severity: 'error'
      });
    }

    return errors;
  };

  const calculatePowerBudget = (unit: CustomUUData): number => {
    const basePoints: Record<string, number> = {
      infantry: 50,
      cavalry: 35, // Reduced from 65 to give cavalry +30 budget bonus (like hero mode: lower base = more budget)
      archer: 45,
      siege: 70
    };

    let points = basePoints[unit.unitType] || 50;
    
    // Hero mode gives bonus points (allows more powerful unit)
    if (unit.heroMode) {
      points -= 30; // Hero mode gives 30 points to use
    }

    // Health contribution
    const defaults = UNIT_TYPE_DEFAULTS[unit.unitType];
    const healthDiff = unit.health - defaults.health;
    points += (healthDiff / 10) * 2;

    // Attack contribution
    const attackDiff = unit.attack - defaults.attack;
    points += attackDiff * 3;

    // Armor contribution
    points += (unit.meleeArmor - defaults.armor.melee) * 4;
    points += (unit.pierceArmor - defaults.armor.pierce) * 4;

    // Speed contribution
    const speedDiff = unit.speed - defaults.speed;
    points += (speedDiff / 0.1) * 5;

    // Attack speed contribution (lower is better, more expensive)
    const attackSpeedBonus = (2.0 - unit.attackSpeed) / 0.2;
    points += attackSpeedBonus * 6; // Increased from 3 to 6 to make it more expensive

    // Range contribution - now included in calculations
    // IMPORTANT: Make range very expensive for melee units (infantry, cavalry)
    // This prevents cheap melee units from becoming ranged easily
    // SPECIAL CASE: Hybrid units (Throwing Axeman, Gbeto, Mameluke) can increase range
    // beyond their base at 30 points per range (instead of standard 14 points)
    const baseUnit = getBaseUnitOption(unit.baseUnit);
    const baseUnitRange = baseUnit?.range ?? defaults.range;
    const isHybridUnit = baseUnit && baseUnit.isRanged && baseUnit.isMelee;
    
    const rangeDiff = unit.range - defaults.range;
    const rangeDiffFromBase = unit.range - baseUnitRange;
    let rangePoints = 0;
    
    if (rangeDiff > 0) {
      if (isHybridUnit && rangeDiffFromBase > 0) {
        // Hybrid units: charge 30 points per range beyond their base unit range
        // e.g., Throwing Axeman base 3 -> 4 = 30 pts, 5 = 60 pts
        rangePoints = rangeDiffFromBase * 30;
      } else {
        // Standard calculation: 6 base + 8 penalty for melee types
        rangePoints = rangeDiff * 6;
        
        // Extra cost for melee unit types gaining range (standard units like Militia -> ranged)
        if (unit.unitType === 'infantry' || unit.unitType === 'cavalry') {
          rangePoints += rangeDiff * 8; // Additional 8 points per range for melee types (total 14)
        }
      }
    }
    points += rangePoints;
    
    // Min range contribution - lowering min range costs points (allows closer attacks)
    // Start: ranged units have min range 1, melee have 0
    // Lowering min range from default makes unit stronger
    const defaultMinRange = defaults.range > 0 ? 1 : 0;
    const minRangeDiff = defaultMinRange - unit.minRange; // Positive = lower min range = costs points
    points += minRangeDiff * 4; // 4 points per 1 min range reduction
    
    // Train time contribution - now included in calculations
    // Lower train time = better = costs points
    const trainTimeDiff = defaults.trainTime - unit.trainTime;
    points += (trainTimeDiff / 5) * 2;

    // Attack bonuses
    unit.attackBonuses.forEach(bonus => {
      points += (bonus.amount / 5) * 8;
    });

    return Math.round(points);
  };

  const calculateRecommendedCost = (unit: CustomUUData): ResourceCost => {
    const points = calculatePowerBudget(unit);
    
    // Calculate base total from points
    let totalCost = Math.round(points * 1.2);
    
    // Hero units should be significantly more expensive (see CUSTOM_UU_RULESET.md)
    // Multipliers ensure that max-point heroes reach appropriate cost levels (400-600 range)
    if (unit.heroMode) {
      // Cavalry heroes get an extra multiplier to reach ~500-600 cost at max points
      switch (unit.unitType) {
        case 'infantry':
          totalCost = Math.round(totalCost * 2.4);
          break;
        case 'cavalry':
          totalCost = Math.round(totalCost * 3.0);
          break;
        case 'archer':
          totalCost = Math.round(totalCost * 2.5);
          break;
        case 'siege':
          totalCost = Math.round(totalCost * 4.0);
          break;
      }
    } else {
      switch (unit.unitType) {
        case 'infantry':
          totalCost = Math.round(totalCost * 1.2);
          break;
        case 'cavalry':
          totalCost = Math.round(totalCost * 1.5);
          break;
        case 'archer':
          totalCost = Math.round(totalCost * 1.25);
          break;
        case 'siege':
          totalCost = Math.round(totalCost * 2.0);
          break;
      }
    }

    // Asymmetric cost distribution based on unit type
    // Different types have different primary/secondary resource ratios
    const distributions: Record<string, { primary: number; secondary: number; resource: 'food' | 'wood' }> = {
      infantry: { primary: 0.75, secondary: 0.25, resource: 'food' }, // More food, less gold
      cavalry: { primary: 0.40, secondary: 0.60, resource: 'food' },  // Less food, more gold (expensive)
      archer: { primary: 0.70, secondary: 0.30, resource: 'wood' },   // More wood, less gold
      siege: { primary: 0.75, secondary: 0.25, resource: 'wood' }     // Much more wood, less gold
    };

    const dist = distributions[unit.unitType];
    let primaryCost = Math.round(totalCost * dist.primary);
    let secondaryCost = Math.round(totalCost * dist.secondary);

    // Hero mode cost penalty: minimum 300 for each of the 2 selected resources
    if (unit.heroMode) {
      primaryCost = Math.max(primaryCost, 300);
      secondaryCost = Math.max(secondaryCost, 300);
    }

    if (dist.resource === 'wood') {
      return { food: 0, wood: primaryCost, stone: 0, gold: secondaryCost };
    } else if (dist.resource === 'food') {
      return { food: primaryCost, wood: 0, stone: 0, gold: secondaryCost };
    } else {
      throw new Error('Invalid resource distribution');
    }
  };

  const exportToTechtree = (unit: CustomUUData | number): any => {
    if (typeof unit === 'number') {
      return unit;
    }
    return unit;
  };

  const getArmorClassName = (classId: number): string => {
    return ARMOR_CLASS_NAMES[classId] || `Class ${classId}`;
  };

  const getBaseUnitOptions = (unitType: string): BaseUnitOption[] => {
    return BASE_UNIT_OPTIONS[unitType] || [];
  };

  const getBaseUnitOption = (baseUnitId: number): BaseUnitOption | undefined => {
    // Search through all unit types to find the base unit option
    for (const unitType in BASE_UNIT_OPTIONS) {
      const found = BASE_UNIT_OPTIONS[unitType].find(opt => opt.id === baseUnitId);
      if (found) return found;
    }
    return undefined;
  };

  // Accept either a BaseUnitOption or a numeric id (tests sometimes pass a number)
  const getUnitIconUrl = (option: BaseUnitOption | number): string => {
    let id: number | undefined;
    if (typeof option === 'number') {
      id = option;
    } else {
      if (option.uuGraphicId !== null && option.uuGraphicId !== undefined) {
        id = option.uuGraphicId as number;
      } else if (option.techtreeIconId !== undefined) {
        id = option.techtreeIconId;
      }
    }

    // Serve images from the techtree assets (public/aoe2techtree/img/Units)
    if (id !== undefined && id !== null) {
      return `/aoe2techtree/img/Units/${id}.jpg`;
    }

    // Fallback to a generic unit icon available in the techtree assets
    return `/aoe2techtree/img/Units/unique_unit.jpg`;
  };

  const calculateEliteStats = (unit: CustomUUData): EliteStats => {
    // Elite units get predictable improvements based on unit type
    // Has to match getEliteStats in modding/civbuilder.cpp
    const improvements: Record<string, Partial<EliteStats>> = {
      infantry: {
        health: Math.round(unit.health * 1.15), // +15% HP
        attack: unit.attack + 2,
        meleeArmor: unit.meleeArmor + 1,
        pierceArmor: unit.pierceArmor,
        range: unit.range,
        speed: unit.speed
      },
      cavalry: {
        health: Math.round(unit.health * 1.20), // +20% HP
        attack: unit.attack + 2,
        meleeArmor: unit.meleeArmor + 1,
        pierceArmor: unit.pierceArmor + 1,
        range: unit.range,
        speed: unit.speed
      },
      archer: {
        health: Math.round(unit.health * 1.10), // +10% HP
        attack: unit.attack + 1,
        meleeArmor: unit.meleeArmor,
        pierceArmor: unit.pierceArmor + 1,
        range: unit.range + 1, // +1 range for archers
        speed: unit.speed
      },
      siege: {
        health: Math.round(unit.health * 1.25), // +25% HP
        attack: unit.attack + 3,
        meleeArmor: unit.meleeArmor,
        pierceArmor: unit.pierceArmor + 1,
        range: unit.unitType === 'siege' && unit.range > 0 ? unit.range + 1 : unit.range,
        speed: unit.speed
      }
    };

    return improvements[unit.unitType] as EliteStats;
  };

  const setMode = (mode: EditorMode) => {
    editorMode.value = mode;
    
    // Set max points based on mode
    switch (mode) {
      case 'draft':
        maxPoints.value = 100; // Strict limit for drafts
        break;
      case 'build':
        maxPoints.value = 150; // More flexible for build mode
        break;
      case 'demo':
      default:
        maxPoints.value = null; // No limit in demo
        break;
    }
  };

  // Normal max values for each stat (HP updated to 400)
  const STAT_MAX_VALUES: Record<string, number> = {
    health: 400, // Updated from 250
    attack: 35,
    meleeArmor: 10,
    pierceArmor: 10,
    speed: 1.65,
    range: 12
  };

  const getMaxStatValue = (stat: string, unitType: string, maxPointsLimit: number | null = null, unit: CustomUnit | null = null): number => {
    // Use passed unit or fall back to composable's customUnit
    const currentUnit = unit || customUnit.value;
    const pointLimit = maxPointsLimit !== null ? maxPointsLimit : maxPoints.value;
    
    // If no max points set, return normal max
    if (!pointLimit || !currentUnit) {
      return STAT_MAX_VALUES[stat] || 100;
    }

    // Calculate remaining points
    const currentPoints = calculatePowerBudget(currentUnit);
    const pointsLeft = pointLimit - currentPoints;

    // If we're over budget, return current value
    if (pointsLeft < 0) {
      return (currentUnit as any)[stat] || 0;
    }

    // Calculate how much we can add to this stat
    // Point costs per single unit of stat
    const pointCosts: Record<string, number> = {
      health: 0.2, // 0.2 points per 1 HP (2 points per 10 HP)
      attack: 3,   // 3 points per 1 attack
      meleeArmor: 4, // 4 points per 1 armor
      pierceArmor: 4, // 4 points per 1 armor
      speed: 50,   // 50 points per 1.0 speed (5 points per 0.1 speed)
      range: 6     // 6 points per 1 range
    };

    const cost = pointCosts[stat] || 1;
    const currentValue = (currentUnit as any)[stat] || 0;
    
    // Calculate max increase: for speed use division, for others use floor division
    const maxIncrease = stat === 'speed' 
      ? pointsLeft / cost 
      : Math.floor(pointsLeft / cost);
    
    const absoluteMax = STAT_MAX_VALUES[stat] || 100;
    const calculatedMax = currentValue + maxIncrease;

    return Math.min(calculatedMax, absoluteMax);
  };

  setMode(initialMode);

  const isValid = computed(() => {
    if (!customUnit.value) return false;
    const errors = validateUnit(customUnit.value);
    const hasErrors = errors.some(e => e.severity === 'error');
    return !hasErrors;
  });

  const hasWarnings = computed(() => {
    if (!customUnit.value) return false;
    const errors = validateUnit(customUnit.value);
    return errors.some(e => e.severity === 'warning');
  });

  return {
    customUnit,
    isCustomMode,
    validationErrors,
    editorMode,
    maxPoints,
    createCustomUnit,
    validateUnit,
    calculatePowerBudget,
    calculateRecommendedCost,
    calculateEliteStats,
    exportToTechtree,
    getArmorClassName,
    getBaseUnitOptions,
    getBaseUnitOption,
    getUnitIconUrl,
    setMode,
    getMaxStatValue,
    isValid,
    hasWarnings,
    ARMOR_CLASS_NAMES,
    BASE_UNIT_OPTIONS
  };
}
