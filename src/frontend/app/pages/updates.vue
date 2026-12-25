<template>
  <div class="updates-page">
    <h1 class="page-title">Update Log</h1>
    
    <div class="content-wrapper">
      <div class="changelog-content" v-if="changelogHtml">
        <div v-html="changelogHtml"></div>
      </div>
      <div v-else-if="loading" class="loading">
        Loading changelog...
      </div>
      <div v-else class="error">
        Failed to load changelog. Please try again later.
      </div>
      
      <div class="back-button-wrapper">
        <NuxtLink to="/" class="back-button">Back to Home</NuxtLink>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted } from 'vue'
import { parseChangelogMarkdown, parseReleaseNotes, type ReleaseNote } from '~/utils/changelog'

const changelogHtml = ref('')
const loading = ref(true)
const error = ref(false)

// The changelog is still useful without the descriptions, so a failure here is only logged
async function loadReleaseNotes(): Promise<Map<string, ReleaseNote>> {
  try {
    const response = await fetch('/v2/release-notes.md')
    if (!response.ok) {
      throw new Error(`Status ${response.status}`)
    }
    return parseReleaseNotes(await response.text())
  } catch (err) {
    console.error('Error loading release notes:', err)
    return new Map()
  }
}

onMounted(async () => {
  try {
    // CHANGELOG.md is served at /v2/CHANGELOG.md for the Vue UI
    // This works regardless of the server's route configuration (env vars)
    const changelogUrl = '/v2/CHANGELOG.md'
    const [response, releaseNotes] = await Promise.all([fetch(changelogUrl), loadReleaseNotes()])
    if (!response.ok) {
      throw new Error('Failed to load changelog')
    }
    const markdownText = await response.text()
    changelogHtml.value = parseChangelogMarkdown(markdownText, releaseNotes)
    loading.value = false
  } catch (err) {
    console.error('Error loading changelog:', err)
    error.value = true
    loading.value = false
  }
})
</script>

<style scoped>
.updates-page {
  padding: 2rem;
  padding-bottom: 4rem;
  max-width: 1200px;
  margin: 0 auto;
  min-height: 100vh;
}

.page-title {
  font-size: clamp(2rem, 5vw, 3rem);
  color: hsl(52, 100%, 50%);
  text-align: center;
  margin-bottom: 2rem;
  text-shadow: 3px 3px 5px black;
  font-family: 'Cinzel', serif;
}

.content-wrapper {
  background: rgba(0, 0, 0, 0.8);
  border: 3px solid hsl(52, 100%, 50%);
  border-radius: 8px;
  padding: 2rem;
}

.changelog-content {
  color: #ffffff;
  font-size: 1.1rem;
  line-height: 1.6;
}

.changelog-content :deep(.version-header) {
  color: hsl(52, 100%, 50%);
  font-size: 1.3rem;
  font-weight: bold;
  margin-top: 2rem;
  margin-bottom: 0.5rem;
  padding-bottom: 0.5rem;
  border-bottom: 1px solid hsl(52, 100%, 50%, 0.3);
}

.changelog-content :deep(.version-header:first-child) {
  margin-top: 0;
}

.changelog-content :deep(.version-date) {
  color: hsl(52, 100%, 60%);
}

.changelog-content :deep(.version-link),
.changelog-content :deep(.version-number) {
  color: hsl(52, 100%, 50%);
}

.changelog-content :deep(.version-link) {
  text-decoration: none;
  transition: color 0.2s ease;
}

.changelog-content :deep(.version-link:hover) {
  color: hsl(52, 100%, 70%);
  text-decoration: underline;
}

.changelog-content :deep(.version-title) {
  color: #ffffff;
}

.changelog-content :deep(.version-description) {
  margin: 0.75rem 0 1rem;
  padding: 0.75rem 1rem;
  background: hsla(52, 100%, 50%, 0.08);
  border-left: 3px solid hsl(52, 100%, 50%);
}

.changelog-content :deep(.version-description p) {
  margin: 0 0 0.5rem;
}

.changelog-content :deep(.version-description p:last-child) {
  margin-bottom: 0;
}

.changelog-content :deep(.version-description .changelog-item) {
  margin-left: 0.5rem;
}

.changelog-content :deep(.section-header) {
  color: hsl(52, 100%, 70%);
  font-size: 1.1rem;
  font-weight: bold;
  margin-top: 1rem;
  margin-bottom: 0.5rem;
  padding-left: 0.5rem;
}

.changelog-content :deep(.changelog-item) {
  margin-left: 1.5rem;
  margin-bottom: 0.3rem;
}

.changelog-content :deep(.changelog-link) {
  color: hsl(52, 100%, 60%);
  text-decoration: none;
  transition: color 0.2s ease;
}

.changelog-content :deep(.changelog-link:hover) {
  color: hsl(52, 100%, 70%);
  text-decoration: underline;
}

.loading,
.error {
  color: #ffffff;
  font-size: 1.2rem;
  text-align: center;
  padding: 2rem;
}

.error {
  color: #ff6b6b;
}

.back-button-wrapper {
  margin-top: 2rem;
  text-align: center;
}

.back-button {
  padding: 1rem 2rem;
  background: linear-gradient(to bottom, rgba(139, 69, 19, 0.85), rgba(101, 67, 33, 0.85));
  color: hsl(52, 100%, 50%);
  border: 3px solid hsl(52, 100%, 50%);
  border-radius: 6px;
  font-size: 1.1rem;
  font-family: 'Cinzel', serif;
  text-decoration: none;
  display: inline-block;
  transition: all 0.3s ease;
}

.back-button:hover {
  background: linear-gradient(to bottom, rgba(160, 82, 45, 0.95), rgba(139, 69, 19, 0.95));
  transform: translateY(-2px);
  box-shadow: 0 4px 8px rgba(0, 0, 0, 0.6);
}

@media (max-width: 768px) {
  .updates-page {
    padding: 1rem;
    padding-bottom: 3rem;
  }
  
  .page-title {
    font-size: 2rem;
  }
  
  .changelog-content {
    font-size: 1rem;
  }
}
</style>
