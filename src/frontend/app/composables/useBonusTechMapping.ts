/**
 * What the bonuses do in the tech tree: the units, buildings and techs that they give, need and replace.
 * The tree, the points and the locked nodes all read this table. A bonus that gives a unit only needs an entry here.
 * __tests__/bonusTechMapping.test.js compares it with the tech tree of the mod.
 */

import {
  type LaneRows,
  // Buildings
  ARCHERY_RANGE, BARRACKS, CARAVANSERAI, CITY_WALL, DOCK, DONJON, FARM, FEITORIA, FOLWARK, FORTIFIED_CHURCH, FORTIFIED_WALL, GATE, KREPOST, LUMBER_CAMP, MARKET, MILL,
  MINING_CAMP, MONASTERY, MULE_CART, PASTURE, SETTLEMENT, SIEGE_WORKSHOP, STABLE, STONE_WALL,
  // Units
  BATTLE_ELEPHANT, BOLAS_RIDER, BOMBARD_CANNON, CAMEL_RIDER, CAMEL_SCOUT, CANOE, CARAVEL, CAVALIER, CHAMPION, CONDOTTIERO, DRAGON_SHIP,
  ELITE_BATTLE_ELEPHANT, ELITE_BOLAS_RIDER, ELITE_CARAVEL, ELITE_GENITOUR, ELITE_IBIRAPEMA_WARRIOR, ELITE_LONGBOAT, ELITE_SHRIVAMSHA_RIDER,
  ELITE_SKIRMISHER, ELITE_STEPPE_LANCER, ELITE_TEMPLE_GUARD, ELITE_TURTLE_SHIP, FAST_FIRE_SHIP, FIRE_GALLEY, FIRE_SHIP, FLAMING_CAMEL, FLEMISH_MILITIA,
  GENITOUR, GRENADIER, HEAVY_CAMEL_RIDER, HEAVY_SCORPION, HOUFNICE, HUSSAR, IBIRAPEMA_WARRIOR, IMPERIAL_CAMEL_RIDER, IMPERIAL_PALADIN,
  IMPERIAL_SCORPION, IMPERIAL_SKIRMISHER, JIAN_SWORDSMAN, KNIGHT, LEGIONARY, LIGHT_CAVALRY, LONGBOAT, LONG_SWORDSMAN, MAN_AT_ARMS, MISSIONARY,
  MOUNTED_TREBUCHET, PALADIN, ROYAL_BATTLE_ELEPHANT, ROYAL_LANCER, SAVAR, SCORPION, SCOUT_CAVALRY, SHRIVAMSHA_RIDER, SKIRMISHER, SLINGER,
  STEPPE_LANCER, TEMPLE_GUARD, THIRISADAI, TURTLE_SHIP, TWO_HANDED_SWORDSMAN, WAR_CHARIOT, WARRIOR_PRIEST, WINGED_HUSSAR, XIANBEI_RAIDER,
  // Techs
  CHEMISTRY, CROP_ROTATION, DOMESTICATION, FORTIFIED_WALL_TECH, HEAVY_PLOW, HEAVY_WARSHIPS, HORSE_COLLAR, PASTORALISM, TRANSHUMANCE,
} from './useTechtreeData'

export type BonusType = 'civ' | 'uu' | 'castle' | 'imp' | 'team'
export type BonusLane = 'archery' | 'barracks' | 'stable' | 'siege' | 'dock' | 'monastery' | 'house' | 'wall'
/** ID of a node in the tree, such as unit_38 */
export type CaretId = `unit_${number}` | `building_${number}` | `tech_${number}`

export interface BonusNode {
  id: CaretId
  /** Where to add the node. Nodes without it are always in the tree, or have their own lane in getDefaultTree() */
  lane?: BonusLane
  row?: keyof LaneRows
  /** Node that this one is connected to */
  parent?: CaretId
}

export interface BonusTechMapping {
  /** The IDs of every bonus type start at 0 */
  bonusType: BonusType
  bonusId: number
  /** Free and always on while the bonus is picked */
  gives: BonusNode[]
  /** Can be picked for points while the bonus is picked, getDefaultTree() adds them */
  offers?: CaretId[]
  /** On while the bonus is picked, because the bonus does nothing without them. Free in drafts, they cost points in the builder */
  needs?: CaretId[]
  /** Hidden while the bonus is picked. The first given node takes over their connections */
  replaces?: CaretId[]
  /** Exception to `replaces`: these nodes stay if this other bonus of the same type is picked too */
  keepsWith?: { bonusId: number; ids: CaretId[] }
  /** Points for techs that only cost something else in drafts */
  draftCosts?: Record<CaretId, number>
}

const u = (id: number): CaretId => `unit_${id}`
const b = (id: number): CaretId => `building_${id}`
const t = (id: number): CaretId => `tech_${id}`

/** A unit that is trained in the building, and its elite upgrade */
function line(building: number, lane: BonusLane, unit: number, elite?: number, row: keyof LaneRows = 'castle_1'): BonusNode[] {
  const nodes: BonusNode[] = [{ id: u(unit), lane, row, parent: b(building) }]
  if (elite !== undefined) nodes.push({ id: u(elite), lane, row: 'imperial_1', parent: u(unit) })
  return nodes
}

/** An upgrade of a unit that is already in the tree */
function upgrade(lane: BonusLane, row: keyof LaneRows, from: number, to: number): BonusNode[] {
  return [{ id: u(to), lane, row, parent: u(from) }]
}

export const BONUS_TECH_MAPPINGS: BonusTechMapping[] = [
  // Archery Range
  { bonusType: 'civ', bonusId: 61, gives: line(ARCHERY_RANGE, 'archery', SLINGER) },
  { bonusType: 'civ', bonusId: 355, gives: line(ARCHERY_RANGE, 'archery', GRENADIER) },
  { bonusType: 'civ', bonusId: 348, gives: line(ARCHERY_RANGE, 'archery', XIANBEI_RAIDER) },
  { bonusType: 'civ', bonusId: 380, gives: line(ARCHERY_RANGE, 'archery', BOLAS_RIDER, ELITE_BOLAS_RIDER) },
  { bonusType: 'team', bonusId: 1, gives: line(ARCHERY_RANGE, 'archery', GENITOUR, ELITE_GENITOUR) },
  {
    bonusType: 'team',
    bonusId: 35,
    gives: upgrade('archery', 'imperial_1', ELITE_SKIRMISHER, IMPERIAL_SKIRMISHER),
    needs: [u(SKIRMISHER), u(ELITE_SKIRMISHER)],
  },

  // Barracks
  { bonusType: 'civ', bonusId: 400, gives: line(BARRACKS, 'barracks', FLEMISH_MILITIA, undefined, 'feudal_1') },
  { bonusType: 'civ', bonusId: 343, gives: line(BARRACKS, 'barracks', JIAN_SWORDSMAN) },
  { bonusType: 'civ', bonusId: 382, gives: line(BARRACKS, 'barracks', IBIRAPEMA_WARRIOR, ELITE_IBIRAPEMA_WARRIOR) },
  { bonusType: 'civ', bonusId: 381, gives: line(BARRACKS, 'barracks', TEMPLE_GUARD, ELITE_TEMPLE_GUARD) },
  { bonusType: 'team', bonusId: 16, gives: line(BARRACKS, 'barracks', CONDOTTIERO, undefined, 'imperial_1') },
  {
    bonusType: 'civ',
    bonusId: 307,
    gives: upgrade('barracks', 'imperial_1', LONG_SWORDSMAN, LEGIONARY),
    needs: [u(MAN_AT_ARMS), u(LONG_SWORDSMAN)],
    replaces: [u(TWO_HANDED_SWORDSMAN), u(CHAMPION)],
  },

  // Stable
  { bonusType: 'civ', bonusId: 299, gives: line(STABLE, 'stable', SHRIVAMSHA_RIDER, ELITE_SHRIVAMSHA_RIDER) },
  {
    bonusType: 'civ',
    bonusId: 300,
    // The Camel Scout becomes the Camel Rider in the Castle Age
    gives: [...line(STABLE, 'stable', CAMEL_SCOUT, undefined, 'feudal_2'), { id: u(CAMEL_RIDER), parent: u(CAMEL_SCOUT) }],
  },
  {
    bonusType: 'civ',
    bonusId: 53,
    gives: upgrade('stable', 'imperial_2', HEAVY_CAMEL_RIDER, IMPERIAL_CAMEL_RIDER),
    needs: [u(CAMEL_RIDER), u(HEAVY_CAMEL_RIDER)],
  },
  {
    bonusType: 'civ',
    bonusId: 309,
    gives: upgrade('stable', 'imperial_2', ELITE_BATTLE_ELEPHANT, ROYAL_BATTLE_ELEPHANT),
    needs: [u(BATTLE_ELEPHANT), u(ELITE_BATTLE_ELEPHANT)],
  },
  {
    bonusType: 'civ',
    bonusId: 310,
    gives: upgrade('stable', 'imperial_2', ELITE_STEPPE_LANCER, ROYAL_LANCER),
    needs: [u(STEPPE_LANCER), u(ELITE_STEPPE_LANCER)],
  },
  {
    bonusType: 'civ',
    bonusId: 282,
    gives: upgrade('stable', 'imperial_1', LIGHT_CAVALRY, WINGED_HUSSAR),
    needs: [u(SCOUT_CAVALRY), u(LIGHT_CAVALRY)],
    replaces: [u(HUSSAR)],
  },
  {
    bonusType: 'civ',
    bonusId: 314,
    gives: upgrade('stable', 'imperial_2', CAVALIER, SAVAR),
    needs: [u(KNIGHT), u(CAVALIER)],
    replaces: [u(PALADIN)],
  },
  {
    bonusType: 'civ',
    bonusId: 363,
    gives: upgrade('stable', 'imperial_3', PALADIN, IMPERIAL_PALADIN),
    needs: [u(KNIGHT), u(CAVALIER), u(PALADIN)],
  },

  // Siege Workshop
  { bonusType: 'civ', bonusId: 337, gives: line(SIEGE_WORKSHOP, 'siege', WAR_CHARIOT, undefined, 'castle_2') },
  { bonusType: 'civ', bonusId: 361, gives: line(SIEGE_WORKSHOP, 'siege', MOUNTED_TREBUCHET, undefined, 'imperial_2') },
  { bonusType: 'civ', bonusId: 322, gives: line(SIEGE_WORKSHOP, 'siege', FLAMING_CAMEL, undefined, 'imperial_2') },
  {
    bonusType: 'civ',
    bonusId: 286,
    gives: upgrade('siege', 'imperial_2', BOMBARD_CANNON, HOUFNICE),
    needs: [t(CHEMISTRY), u(BOMBARD_CANNON)],
  },
  {
    bonusType: 'civ',
    bonusId: 308,
    gives: upgrade('siege', 'imperial_2', HEAVY_SCORPION, IMPERIAL_SCORPION),
    needs: [u(SCORPION), u(HEAVY_SCORPION)],
  },

  // Dock
  { bonusType: 'civ', bonusId: 51, gives: line(DOCK, 'dock', LONGBOAT, ELITE_LONGBOAT) },
  { bonusType: 'civ', bonusId: 50, gives: line(DOCK, 'dock', TURTLE_SHIP, ELITE_TURTLE_SHIP) },
  { bonusType: 'civ', bonusId: 69, gives: line(DOCK, 'dock', CARAVEL, ELITE_CARAVEL) },
  { bonusType: 'team', bonusId: 73, gives: line(DOCK, 'dock', CANOE, undefined, 'feudal_1') },
  { bonusType: 'civ', bonusId: 298, gives: line(DOCK, 'dock', THIRISADAI, undefined, 'imperial_2') },
  {
    bonusType: 'civ',
    bonusId: 362,
    gives: upgrade('dock', 'imperial_1', FIRE_SHIP, DRAGON_SHIP),
    needs: [u(FIRE_GALLEY), u(FIRE_SHIP), t(HEAVY_WARSHIPS)],
    replaces: [u(FAST_FIRE_SHIP)],
  },

  // Monastery
  { bonusType: 'civ', bonusId: 193, gives: line(MONASTERY, 'monastery', WARRIOR_PRIEST, undefined, 'castle_2') },
  { bonusType: 'civ', bonusId: 43, gives: line(MONASTERY, 'monastery', MISSIONARY, undefined, 'castle_2') },
  { bonusType: 'civ', bonusId: 316, gives: [{ id: b(FORTIFIED_CHURCH), lane: 'monastery', row: 'castle_1' }], replaces: [b(MONASTERY)] },

  // Buildings
  { bonusType: 'civ', bonusId: 68, gives: [{ id: b(FEITORIA), lane: 'house', row: 'imperial_2', parent: b(MARKET) }] },
  { bonusType: 'civ', bonusId: 287, gives: [{ id: b(CARAVANSERAI), lane: 'house', row: 'imperial_1', parent: b(MARKET) }] },
  {
    bonusType: 'civ',
    bonusId: 239,
    gives: [{ id: b(CITY_WALL), lane: 'wall', row: 'imperial_1', parent: b(FORTIFIED_WALL) }],
    needs: [b(STONE_WALL), b(GATE), b(FORTIFIED_WALL), t(FORTIFIED_WALL_TECH)],
  },
  { bonusType: 'civ', bonusId: 93, gives: [{ id: b(KREPOST) }] },
  { bonusType: 'civ', bonusId: 109, gives: [{ id: b(DONJON) }] },

  // Economy. If two bonuses replace the same building, the first one here takes over its connections
  { bonusType: 'civ', bonusId: 280, gives: [{ id: b(FOLWARK) }], replaces: [b(MILL)] },
  // All bonuses for Settlements make them available, 379 does nothing else
  ...[367, 371, 374, 379].map(
    (bonusId): BonusTechMapping => ({
      bonusType: 'civ',
      bonusId,
      gives: [{ id: b(SETTLEMENT) }],
      replaces: [b(MILL), b(LUMBER_CAMP), b(MINING_CAMP)],
      // Livestock produces no food in a Settlement, so civs that garrison it keep the Mill
      keepsWith: { bonusId: 295, ids: [b(MILL)] },
    })
  ),
  { bonusType: 'civ', bonusId: 317, gives: [{ id: b(MULE_CART) }], replaces: [b(LUMBER_CAMP), b(MINING_CAMP)] },
  {
    // The Pasture techs have to be picked like the Farm techs
    bonusType: 'civ',
    bonusId: 356,
    gives: [{ id: b(PASTURE) }],
    offers: [t(DOMESTICATION), t(PASTORALISM), t(TRANSHUMANCE)],
    replaces: [b(FARM), t(HORSE_COLLAR), t(HEAVY_PLOW), t(CROP_ROTATION)],
    // Cheaper than the Horse Collar to make up for the picked bonus
    draftCosts: { [t(DOMESTICATION)]: 4 },
  },
]

/** Nodes that are only in the tree with a bonus */
export const bonusOnlyNodes = new Set<string>([
  ...BONUS_TECH_MAPPINGS.flatMap(({ gives, offers = [] }) => [...gives.map(({ id }) => id), ...offers]).filter((id) => id !== u(CAMEL_RIDER)),
])

export type SelectedBonuses = Partial<Record<BonusType, (number | [number, number])[]>>

export interface BonusEffects {
  gives: BonusNode[]
  /** IDs of the given nodes */
  given: Set<string>
  offered: Set<string>
  needed: Set<string>
  /** Replaced node -> the node that takes over its connections */
  replaced: Map<string, string>
  draftCosts: Map<string, number>
}

/** Combined effect of all picked bonuses on the tech tree */
export function getBonusEffects(selected: SelectedBonuses = {}): BonusEffects {
  const isSelected = ({ bonusType, bonusId }: Pick<BonusTechMapping, 'bonusType' | 'bonusId'>) =>
    (selected[bonusType] ?? []).some((entry) => (Array.isArray(entry) ? entry[0] : entry) === bonusId)
  const mappings = BONUS_TECH_MAPPINGS.filter(isSelected)

  const effects: BonusEffects = { gives: [], given: new Set(), offered: new Set(), needed: new Set(), replaced: new Map(), draftCosts: new Map() }
  for (const { bonusType, gives, replaces = [], keepsWith } of mappings) {
    const kept = keepsWith && isSelected({ bonusType, bonusId: keepsWith.bonusId }) ? keepsWith.ids : []
    for (const id of replaces) {
      if (kept.includes(id)) continue
      if (!effects.replaced.has(id)) effects.replaced.set(id, gives[0]!.id)
    }
  }
  for (const { gives, offers = [], needs = [], draftCosts = {} } of mappings) {
    // Civs with the Savar have no Paladin that could become an Imperial Paladin
    if (needs.some((id) => effects.replaced.has(id))) continue
    for (const node of gives) {
      if (effects.given.has(node.id)) continue
      effects.given.add(node.id)
      effects.gives.push(node)
    }
    offers.forEach((id) => effects.offered.add(id))
    needs.forEach((id) => effects.needed.add(id))
    Object.entries(draftCosts).forEach(([id, cost]) => effects.draftCosts.set(id, cost))
  }
  return effects
}
