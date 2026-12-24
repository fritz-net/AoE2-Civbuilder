<template>
  <div class="button-layout">
    <h2 class="layout-title">Buttons</h2>
    <p class="layout-subtitle">
      Some units share a button in the game. They are placed automatically, on one page if possible.
      <template v-if="!disabled">To change it, select a unit or tech and then the button it should go to.</template>
      Upgraded units keep the button and key of the first unit. The small pictures show them, research buttons are marked with “Upgrade”.
    </p>

    <div class="layout-toolbar">
      <label class="layout-toggle">
        <input v-model="showAll" type="checkbox" />
        Show all buildings<template v-if="hiddenBuildings > 0"> ({{ hiddenBuildings }} more without shared buttons)</template>
      </label>
      <button v-if="!disabled" class="layout-button" :disabled="modelValue.length === 0" @click="update([])">Reset all buttons</button>
      <span class="layout-status" role="status">{{ isLoading ? 'Loading...' : '' }}</span>
    </div>

    <div v-if="error" class="layout-error" role="alert">
      {{ error }}
      <button class="layout-button" @click="load">Try again</button>
    </div>
    <p v-else-if="loaded && visibleBuildings.length === 0" class="layout-empty">No units of this civilization share a button.</p>

    <div class="buildings" :class="{ 'buildings-loading': isLoading }">
      <section v-for="building in visibleBuildings" :key="building.id" class="building" :aria-label="building.name">
        <div class="building-header">
          <h3>{{ building.name }}</h3>
          <button v-if="!disabled && hasEntries(building)" class="layout-button" @click="resetBuilding(building)">Reset</button>
        </div>

        <div v-for="conflict in conflictsOf(building)" :key="conflict[0]!.origin" class="conflict">
          <label>
            Keeps the shared button {{ gridKey(conflict[0]!.origin) }}:
            <select :value="keeperOf(building, conflict)" :disabled="disabled" @change="chooseKeeper(building, conflict, $event)">
              <option :value="-1">Automatic</option>
              <option v-for="(item, index) in conflict" :key="index" :value="index" :disabled="item.key === undefined">{{ nameOf(item) }}</option>
            </select>
          </label>
        </div>

        <button v-if="canTogglePage(building)" class="layout-button page-toggle" :aria-expanded="openPages.has(building.id)" @click="togglePage(building)">
          {{ openPages.has(building.id) ? 'Hide empty page 2' : 'Show page 2 (empty)' }}
        </button>

        <div class="pages">
          <div v-for="page in pagesOf(building)" :key="page" class="page">
            <div v-if="pagesOf(building).length > 1" class="page-title">Page {{ page }}</div>
            <div class="grid">
              <button
                v-for="cell in cellsOf(building, page)"
                :key="cell.button"
                type="button"
                class="cell"
                :class="{
                  'cell-selected': cell.item && isSelected(building, cell.item),
                  'cell-chosen': cell.item && findEntry(modelValue, building, cell.item),
                  'cell-target': isTarget(building, cell),
                  'cell-upgrade': cell.item && isUpgrade(cell.item)
                }"
                :disabled="!isClickable(building, cell)"
                :aria-pressed="cell.item ? isSelected(building, cell.item) : undefined"
                :aria-label="labelOf(cell)"
                :title="titleOf(cell)"
                @click="clickCell(building, cell)"
              >
                <span class="cell-key">{{ gridKey(cell.button) }}</span>
                <template v-if="cell.item">
                  <img :key="`${uniqueUnitImage}-${imageOf(cell.item)}`" :src="imageOf(cell.item)" alt="" @error="useFallbackImage($event, building, cell.item)" />
                  <span v-if="isUpgrade(cell.item)" class="cell-tag">Upgrade</span>
                  <span class="cell-name">{{ nameOf(cell.item) }}</span>
                  <span v-if="laterUnits(cell.item).length > 0" class="cell-later">
                    <img
                      v-for="upgrade in laterUnits(cell.item)"
                      :key="`${uniqueUnitImage}-${upgrade.id}`"
                      :src="unitImage(upgrade.id)"
                      alt=""
                      @error="useFallbackImage($event, building, cell.item)"
                    />
                  </span>
                </template>
                <span v-else-if="cell.note" class="cell-note">{{ cell.note }}</span>
              </button>
            </div>
          </div>
        </div>
      </section>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, ref, shallowRef, watch, onBeforeUnmount } from 'vue'
import type { CivConfig } from '~/composables/useCivData'
import {
  GATHER_POINT,
  PAGE_ARROW,
  canChoose,
  fetchButtonLayout,
  findEntry,
  gridKey,
  keepButton,
  layoutRequest,
  moveItem,
  placeLayout,
  type ButtonBuilding,
  type ButtonItem,
  type ButtonLayoutEntry,
  type ButtonUpgrade
} from '~/composables/useButtonLayout'

const CASTLE = 82

interface Cell {
  button: number
  item?: ButtonItem
  note?: string
}

const props = withDefaults(defineProps<{
  modelValue: ButtonLayoutEntry[]
  civ: CivConfig
  active: boolean
  uniqueUnitName: string
  uniqueUnitImage: string
  imagePath: string
  disabled?: boolean
}>(), {
  disabled: false
})

const emit = defineEmits<{
  (e: 'update:modelValue', value: ButtonLayoutEntry[]): void
}>()

// As the server sent them, without the buttons the player has chosen
const baseBuildings = shallowRef<ButtonBuilding[]>([])
const buildings = computed(() => placeLayout(baseBuildings.value, props.modelValue))
const selected = ref<{ building: number; origin: number; id: number; type: string } | null>(null)
const showAll = ref(false)
const openPages = ref(new Set<number>())
const isLoading = ref(false)
const loaded = ref(false)
const error = ref('')
let request: AbortController | null = null
let loadedCiv = ''

async function load() {
  const civ = layoutRequest(props.civ)
  request?.abort()
  if (civ === loadedCiv) {
    isLoading.value = false
    error.value = ''
    return
  }
  const current = new AbortController()
  request = current
  isLoading.value = true
  error.value = ''
  try {
    baseBuildings.value = await fetchButtonLayout(civ, current.signal)
    loadedCiv = civ
    loaded.value = true
  } catch (err) {
    if (current.signal.aborted) return
    console.error('Failed to load the button layout:', err)
    error.value = 'The buttons could not be loaded.'
  }
  if (request === current) isLoading.value = false
}

watch(() => props.modelValue, () => { selected.value = null })

watch(() => props.active, (active) => {
  selected.value = null
  if (active) load()
}, { immediate: true })

onBeforeUnmount(() => request?.abort())

const visibleBuildings = computed(() =>
  buildings.value.filter((building) => showAll.value || building.conflicts.length > 0 || hasEntries(building))
)

const hiddenBuildings = computed(() => buildings.value.length - visibleBuildings.value.length)

function update(layout: ButtonLayoutEntry[]) {
  emit('update:modelValue', layout)
}

function hasEntries(building: ButtonBuilding): boolean {
  return building.items.some((item) => findEntry(props.modelValue, building, item))
}

function resetBuilding(building: ButtonBuilding) {
  update(props.modelValue.filter((entry) => entry.building !== building.id))
}

function isUpgrade(item: ButtonItem): boolean {
  return item.type === 'tech' && item.upgrades.length > 0
}

function nameOf(item: ButtonItem): string {
  if (isUpgrade(item)) return item.upgrades[0]!.name
  return item.unique ? props.uniqueUnitName : item.name
}

/** Units that follow on the same button. A research button already shows the first one. */
function laterUnits(item: ButtonItem): ButtonUpgrade[] {
  return isUpgrade(item) ? item.upgrades.slice(1) : item.upgrades
}

// Shared buttons

function conflictsOf(building: ButtonBuilding): ButtonItem[][] {
  return building.conflicts.map((conflict) => conflict.map((index) => building.items[index]!))
}

function keeperOf(building: ButtonBuilding, conflict: ButtonItem[]): number {
  return conflict.findIndex((item) => findEntry(props.modelValue, building, item)?.button === item.origin)
}

function chooseKeeper(building: ButtonBuilding, conflict: ButtonItem[], event: Event) {
  const index = Number((event.target as HTMLSelectElement).value)
  update(keepButton(props.modelValue, building, conflict, conflict[index]))
}

// Grid

function isSelected(building: ButtonBuilding, item: ButtonItem): boolean {
  const current = selected.value
  return current !== null && current.building === building.id && current.origin === item.origin && current.id === item.id && current.type === item.type
}

function usesSecondPage(building: ButtonBuilding): boolean {
  return building.items.some((item) => item.button > 20)
}

function pagesOf(building: ButtonBuilding): number[] {
  return usesSecondPage(building) || openPages.value.has(building.id) || selected.value?.building === building.id ? [1, 2] : [1]
}

function canTogglePage(building: ButtonBuilding): boolean {
  return !usesSecondPage(building) && !props.disabled
}

function togglePage(building: ButtonBuilding) {
  if (!openPages.value.delete(building.id)) openPages.value.add(building.id)
}

function cellsOf(building: ButtonBuilding, page: number): Cell[] {
  return Array.from({ length: 15 }, (_, index) => {
    const button = (page - 1) * 20 + index + 1
    const item = building.items.find((other) => other.button === button)
    let note: string | undefined
    if (button === GATHER_POINT) note = 'Gather point'
    if (button % 20 === PAGE_ARROW && usesSecondPage(building)) note = page === 1 ? 'Page 2' : 'Page 1'
    return { button, item, note }
  })
}

function labelOf(cell: Cell): string {
  const page = cell.button > 20 ? ', page 2' : ''
  const name = cell.item ? `${isUpgrade(cell.item) ? 'Upgrade to ' : ''}${nameOf(cell.item)}` : cell.note || 'Free'
  return `${name} (${gridKey(cell.button)}${page})`
}

function titleOf(cell: Cell): string {
  const later = cell.item ? laterUnits(cell.item).map(({ name }) => name) : []
  return [labelOf(cell), ...(later.length > 0 ? [`Later on the same button: ${later.join(', ')}`] : [])].join('\n')
}

function isTarget(building: ButtonBuilding, cell: Cell): boolean {
  return selected.value?.building === building.id && canChoose(cell.button) && !(cell.item && isSelected(building, cell.item))
}

function isClickable(building: ButtonBuilding, cell: Cell): boolean {
  if (props.disabled) return false
  return isTarget(building, cell) || cell.item?.key !== undefined
}

function clickCell(building: ButtonBuilding, cell: Cell) {
  if (cell.item && isSelected(building, cell.item)) {
    selected.value = null
  } else if (isTarget(building, cell)) {
    const item = building.items.find((other) => isSelected(building, other))!
    update(moveItem(props.modelValue, building, item, cell.button))
  } else if (cell.item) {
    selected.value = { building: building.id, origin: cell.item.origin, id: cell.item.id, type: cell.item.type }
  }
}

function unitImage(id: number): string {
  return `${props.imagePath}/Units/${id}.jpg`
}

function imageOf(item: ButtonItem): string {
  if (item.type === 'unit') return unitImage(item.id)
  return isUpgrade(item) ? unitImage(item.upgrades[0]!.id) : `${props.imagePath}/Techs/${item.id}.jpg`
}

// Created units and most unique techs have no image of their own
function fallbackImage(building: ButtonBuilding, item: ButtonItem): string {
  const hasUniqueUnit = building.items.some((other) => other.unique)
  if (item.unique || (isUpgrade(item) && hasUniqueUnit)) return props.uniqueUnitImage
  if (item.type === 'tech' && building.id === CASTLE && (item.origin === 7 || item.origin === 8)) {
    return `${props.imagePath}/Techs/unique_tech_${item.origin - 6}.jpg`
  }
  return ''
}

function useFallbackImage(event: Event, building: ButtonBuilding, item: ButtonItem) {
  const image = event.target as HTMLImageElement
  const fallback = fallbackImage(building, item)
  if (fallback && image.getAttribute('src') !== fallback) {
    image.src = fallback
  } else {
    image.style.visibility = 'hidden'
  }
}
</script>

<style scoped>
.button-layout {
  background: rgba(139, 69, 19, 0.75);
  border: 2px solid hsl(52, 100%, 50%);
  border-radius: 8px;
  padding: 2rem;
  color: hsl(52, 100%, 50%);
}

.layout-title {
  font-size: 1.5rem;
  text-align: center;
  margin-bottom: 0.5rem;
}

.layout-subtitle,
.layout-empty {
  text-align: center;
  margin-bottom: 1.5rem;
}

.layout-toolbar {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 1rem;
  margin-bottom: 1rem;
}

.layout-toggle {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  cursor: pointer;
}

.layout-button {
  padding: 0.4rem 0.8rem;
  background: rgba(0, 0, 0, 0.5);
  border: 1px solid hsl(52, 100%, 50%);
  border-radius: 4px;
  color: inherit;
  cursor: pointer;
}

.layout-button:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}

.layout-error {
  display: flex;
  align-items: center;
  gap: 1rem;
  padding: 0.75rem 1rem;
  margin-bottom: 1rem;
  background: rgba(120, 0, 0, 0.6);
  border-radius: 4px;
}

.buildings {
  display: flex;
  flex-wrap: wrap;
  align-items: flex-start;
  gap: 1.5rem;
}

.buildings-loading {
  opacity: 0.6;
}

.building {
  max-width: 100%;
  padding: 1rem;
  background: rgba(0, 0, 0, 0.35);
  border-radius: 6px;
}

.building-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  min-height: 2rem;
  margin-bottom: 0.5rem;
}

.conflict {
  margin-bottom: 0.5rem;
  font-size: 0.9rem;
}

.conflict select {
  padding: 0.25rem;
  background: #2a1a10;
  border: 1px solid hsl(52, 100%, 50%);
  border-radius: 4px;
  color: inherit;
}

.pages {
  display: flex;
  flex-wrap: wrap;
  gap: 1rem;
}

.page {
  max-width: 100%;
}

.page-title {
  margin-bottom: 0.25rem;
  font-size: 0.85rem;
}

.grid {
  display: grid;
  grid-template-columns: repeat(5, minmax(0, 76px));
  gap: 4px;
}

.cell {
  position: relative;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 2px;
  height: 106px;
  padding: 4px 2px;
  overflow: hidden;
  background: rgba(0, 0, 0, 0.5);
  border: 2px solid hsla(52, 100%, 50%, 0.25);
  border-radius: 4px;
  color: #f3e6c8;
}

.cell:enabled {
  cursor: pointer;
}

.cell:enabled:hover,
.cell-target {
  border-color: hsla(52, 100%, 50%, 0.7);
}

.cell-chosen {
  border-color: #6fcf6f;
}

.cell-selected {
  border-color: #fff;
  background: rgba(139, 69, 19, 0.9);
}

.cell img {
  width: 36px;
  height: 36px;
}

.cell-upgrade {
  border-style: dashed;
}

.cell-tag {
  position: absolute;
  top: 28px;
  padding: 0 4px;
  background: hsl(52, 100%, 50%);
  border-radius: 3px;
  color: #2a1a10;
  font-family: sans-serif;
  font-size: 0.55rem;
  line-height: 12px;
}

.cell .cell-later {
  display: flex;
  width: 100%;
  justify-content: center;
  gap: 1px;
  margin-top: auto;
}

.cell .cell-later img {
  flex: 0 1 22px;
  min-width: 0;
  height: auto;
  aspect-ratio: 1;
}

.page-toggle {
  margin-bottom: 0.5rem;
  font-size: 0.8rem;
}

.cell-key {
  position: absolute;
  top: 2px;
  left: 4px;
  font-size: 0.7rem;
  text-shadow: 0 0 3px #000, 0 0 3px #000;
}

.cell-name,
.cell-note {
  font-family: sans-serif;
  font-size: 0.65rem;
  line-height: 1.1;
  text-align: center;
  overflow-wrap: anywhere;
}

.cell-note {
  margin: auto;
  opacity: 0.7;
}

@media (max-width: 768px) {
  .button-layout {
    padding: 1rem;
  }

  .cell-name {
    font-size: 0.55rem;
  }
}
</style>
