<template>
  <div class="architecture-selector">
    <h2 class="section-title">Architecture</h2>
    
    <div class="selector-content">
      <button class="nav-btn" @click="previous">&lt;</button>
      
      <div class="architecture-display">
        <img 
          :src="architectureImageSrc" 
          :alt="currentArchitectureName"
          class="architecture-image clickable"
          @error="handleImageError"
          @click="showOverlay = true"
          title="Click to view all architectures"
        />
        <select 
          v-model="selectedArchitecture" 
          @change="handleDropdownChange"
          class="architecture-dropdown"
          :disabled="disabled"
        >
          <option 
            v-for="(architecture, index) in architectures" 
            :key="index" 
            :value="index + 1"
          >
            {{ architecture }}
          </option>
        </select>
      </div>
      
      <button class="nav-btn" @click="next">&gt;</button>
    </div>
    
    <ImageGridOverlay
      :show="showOverlay"
      title="Select Architecture"
      :items="architectures"
      :selected-index="props.modelValue - 1"
      :image-path-template="`${baseURL}img/architectures/tc_{index}.png`"
      :index-offset="1"
      @close="showOverlay = false"
      @select="handleOverlaySelect"
    />
  </div>
</template>

<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { architectures } from '~/composables/useCivData'
import ImageGridOverlay from './ImageGridOverlay.vue'

const props = withDefaults(defineProps<{
  modelValue: number
  disabled?: boolean
}>(), {
  disabled: false
})

const emit = defineEmits<{
  (e: 'update:modelValue', value: number): void
}>()

const config = useRuntimeConfig()
const baseURL = config.app.baseURL || '/v2/'

const selectedArchitecture = ref(props.modelValue)
const showOverlay = ref(false)

// Watch for external changes to modelValue
watch(() => props.modelValue, (newVal) => {
  selectedArchitecture.value = newVal
})

// Architecture values are 1-indexed (1-11)
const currentArchitectureName = computed(() => architectures[props.modelValue - 1] || architectures[0])

const architectureImageSrc = computed(() => `${baseURL}img/architectures/tc_${props.modelValue}.png`)

function handleImageError(e: Event) {
  const img = e.target as HTMLImageElement
  img.style.display = 'none'
}

function handleDropdownChange() {
  emit('update:modelValue', selectedArchitecture.value)
}

function handleOverlaySelect(index: number) {
  // Architecture is 1-indexed, so add 1 to the 0-based index
  emit('update:modelValue', index + 1)
}

function next() {
  if (props.disabled) return
  // Architecture is 1-indexed, cycles through all
  const newValue = ((props.modelValue % architectures.length) + 1)
  emit('update:modelValue', newValue)
}

function previous() {
  if (props.disabled) return
  // Architecture is 1-indexed, cycles through all
  const newValue = ((props.modelValue - 2 + architectures.length) % architectures.length) + 1
  emit('update:modelValue', newValue)
}

</script>

<style scoped>
.architecture-selector {
  background: rgba(139, 69, 19, 0.75);
  border: 2px solid hsl(52, 100%, 50%);
  padding: 1rem;
  border-radius: 8px;
}

.section-title {
  color: hsl(52, 100%, 50%);
  font-size: 1.2rem;
  margin-bottom: 0.75rem;
  text-align: center;
}

.selector-content {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 1rem;
}

.nav-btn {
  width: 40px;
  height: 40px;
  background: linear-gradient(to bottom, rgba(139, 69, 19, 0.9), rgba(101, 67, 33, 0.9));
  color: hsl(52, 100%, 50%);
  border: 2px solid hsl(52, 100%, 50%);
  border-radius: 4px;
  cursor: pointer;
  font-size: 1.2rem;
  display: flex;
  align-items: center;
  justify-content: center;
  transition: all 0.2s ease;
  flex-shrink: 0;
}

.nav-btn:hover {
  background: linear-gradient(to bottom, rgba(160, 82, 45, 0.95), rgba(139, 69, 19, 0.95));
  transform: translateY(-2px);
}

.architecture-display {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 0.5rem;
  min-width: 180px;
}

.architecture-image {
  max-width: 171px;
  max-height: 127px;
  object-fit: contain;
  border: 2px solid hsl(52, 100%, 50%);
  border-radius: 4px;
  transition: all 0.2s ease;
}

.architecture-image.clickable {
  cursor: pointer;
}

.architecture-image.clickable:hover {
  border-color: hsl(52, 100%, 60%);
  box-shadow: 0 0 12px rgba(255, 204, 0, 0.5);
  transform: scale(1.05);
}

.architecture-dropdown {
  width: 100%;
  padding: 0.5rem;
  background: rgba(0, 0, 0, 0.4);
  border: 2px solid hsl(52, 100%, 50%);
  border-radius: 4px;
  color: hsl(52, 100%, 50%);
  font-size: 0.9rem;
  cursor: pointer;
  text-align: center;
  transition: all 0.2s ease;
}

.architecture-dropdown:hover:not(:disabled) {
  border-color: hsl(52, 100%, 60%);
  box-shadow: 0 0 8px rgba(255, 204, 0, 0.4);
}

.architecture-dropdown:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}

.architecture-dropdown option {
  background: rgba(139, 69, 19, 0.95);
  color: hsl(52, 100%, 50%);
}
</style>
