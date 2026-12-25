/**
 * Buttons of units and techs in the buildings of a civ.
 * See docs/BUTTON_LAYOUT.md for the rules and the format.
 */
import type { CivConfig } from './useCivData'
import { CHOOSABLE_BUTTONS, isSameButtonItem } from '~/../../shared/buttonLayout'
import { placeButtons } from '~/../../shared/buttonPlacement'

/** A button the player has chosen for a unit or a tech */
export interface ButtonLayoutEntry {
  building: number
  unit?: number | 'unique'
  tech?: number
  button: number
}

/** A unit that takes the place of an earlier one in its line */
export interface ButtonUpgrade {
  id: number
  name: string
}

export interface ButtonItem {
  type: 'unit' | 'tech'
  id: number
  /** ID to save in a civ. Units and techs that are created for the mod have none. */
  key?: number | 'unique'
  name: string
  /** The button in the game's data */
  origin: number
  button: number
  pinned: boolean
  /** The unique unit of the civ, or its copy in another building */
  unique: boolean
  /** Units: what they turn into on the same button. Techs: the units they upgrade to, one after the other. */
  upgrades: ButtonUpgrade[]
  /** Techs: index of the unit they upgrade, -1 for other research */
  line: number
  /** All IDs that an entry can have for this item, and the lowest one in the mod */
  keys: number[]
  order: number
}

export interface ButtonBuilding {
  id: number
  name: string
  items: ButtonItem[]
  /** Indexes of units that share a button in the game's data */
  conflicts: number[][]
  /** Buttons that are kept free for units of an ally */
  reserved: number[]
}

export const PAGE_ARROW = 15
export const GATHER_POINT = 5

/** Keys of the game's default grid layout, both pages use the same ones */
const GRID_KEYS = 'QWERTASDFGZXCVB'

export function gridKey(button: number): string {
  return GRID_KEYS[(button - 1) % 20] ?? ''
}

export function canChoose(button: number): boolean {
  return CHOOSABLE_BUTTONS.includes(button)
}

/** Everything of a civ that changes what is in its buildings. The flag is not needed and can be large. */
export function layoutRequest(civ: CivConfig): string {
  return JSON.stringify({ civ: { ...civ, customFlagData: '', button_layout: [] } })
}

/**
 * Asks the server what is in the buildings, without the buttons the player has chosen.
 * This takes seconds, so it is only done when the civ has changed. placeLayout does the rest.
 */
export async function fetchButtonLayout(body: string, signal?: AbortSignal): Promise<ButtonBuilding[]> {
  const response = await fetch('/button-layout', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body,
    signal
  })
  if (!response.ok) {
    throw new Error(`Button layout failed: ${response.statusText}`)
  }
  return response.json()
}

export function placeLayout(buildings: ButtonBuilding[], layout: ButtonLayoutEntry[]): ButtonBuilding[] {
  return buildings.map((building) => placeButtons(building, layout) as ButtonBuilding)
}

function toEntry(building: ButtonBuilding, item: ButtonItem, button: number): ButtonLayoutEntry {
  return item.type === 'unit'
    ? { building: building.id, unit: item.key, button }
    : { building: building.id, tech: item.key as number, button }
}

export function findEntry(layout: ButtonLayoutEntry[], building: ButtonBuilding, item: ButtonItem): ButtonLayoutEntry | undefined {
  return item.key === undefined ? undefined : layout.find((entry) => isSameButtonItem(entry, toEntry(building, item, 0)))
}

export function resetItem(layout: ButtonLayoutEntry[], building: ButtonBuilding, item: ButtonItem): ButtonLayoutEntry[] {
  const entry = findEntry(layout, building, item)
  return layout.filter((other) => other !== entry)
}

/** Puts an item on a button. If the player has put another item there, the two swap. */
export function moveItem(layout: ButtonLayoutEntry[], building: ButtonBuilding, item: ButtonItem, button: number): ButtonLayoutEntry[] {
  const occupant = building.items.find((other) => other !== item && findEntry(layout, building, other)?.button === button)
  const result = resetItem(layout, building, item)
    // Also drops entries of units that the civ no longer has
    .filter((entry) => !(entry.building === building.id && entry.button === button))
  result.push(toEntry(building, item, button))
  if (occupant && canChoose(item.button)) {
    result.push(toEntry(building, occupant, item.button))
  }
  return result
}

/** Lets one unit keep a shared button, or none to decide automatically */
export function keepButton(layout: ButtonLayoutEntry[], building: ButtonBuilding, conflict: ButtonItem[], keeper?: ButtonItem): ButtonLayoutEntry[] {
  const result = conflict.reduce(
    (current, item) => (findEntry(current, building, item)?.button === item.origin ? resetItem(current, building, item) : current),
    layout
  )
  return keeper ? moveItem(result, building, keeper, keeper.origin) : result
}
