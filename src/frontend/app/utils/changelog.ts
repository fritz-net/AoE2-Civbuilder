export interface ReleaseNote {
  title: string
  html: string
}

// Internal sections to ignore
const IGNORED_SECTIONS = ['Reverts', 'Performance Improvements', 'Code Refactoring', 'Documentation', 'Styles', 'Tests', 'Build System', 'Continuous Integration', 'Chores']

const BULLET_PATTERN = /^[-*] /

/** Compares semantic versions: 1 if v1 is newer, -1 if it is older, 0 if they are the same */
export function compareVersion(v1: string, v2: string): number {
  const parts1 = v1.split('.').map(p => parseInt(p, 10))
  const parts2 = v2.split('.').map(p => parseInt(p, 10))

  for (let i = 0; i < Math.max(parts1.length, parts2.length); i++) {
    const p1 = parts1[i] || 0
    const p2 = parts2[i] || 0

    if (p1 > p2) return 1
    if (p1 < p2) return -1
  }

  return 0
}

/** Converts links, bold text and code of one markdown line to HTML */
export function renderInlineMarkdown(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/\[([^\]]+)\]\((https?:[^)]+)\)/g, '<a href="$2" target="_blank" rel="noopener noreferrer" class="changelog-link">$1</a>')
    .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
    .replace(/`([^`]+)`/g, '<code>$1</code>')
}

const renderBullet = (line: string) => `<div class="changelog-item">• ${renderInlineMarkdown(line.substring(2).trim())}</div>`

/** Reads release-notes.md: `## 1.16.0: Title`, followed by paragraphs and bullet points */
export function parseReleaseNotes(markdown: string): Map<string, ReleaseNote> {
  const notes = new Map<string, ReleaseNote>()
  let note: ReleaseNote | undefined

  for (const rawLine of markdown.split('\n')) {
    const line = rawLine.trim()
    const heading = line.match(/^## (\d+\.\d+\.\d+): (.+)/)

    if (heading) {
      note = { title: renderInlineMarkdown(heading[2]!), html: '' }
      notes.set(heading[1]!, note)
    } else if (note && line !== '') {
      note.html += BULLET_PATTERN.test(line) ? renderBullet(line) : `<p>${renderInlineMarkdown(line)}</p>`
    }
  }

  return notes
}

/** Converts CHANGELOG.md to HTML and puts the release notes above the changes of their version */
export function parseChangelogMarkdown(markdown: string, notes: Map<string, ReleaseNote> = new Map()): string {
  // Matches ## [version](link) (YYYY-MM-DD), ## [version] (YYYY-MM-DD) and ## version (YYYY-MM-DD)
  const VERSION_PATTERN = /^## \[?(\d[^\]\s]*)\]?(?:\([^)]+\))? \((\d{4}-\d{2}-\d{2})\)/
  const VERSION_PATTERN_UNRELEASED = /^## \[Unreleased\]/i
  const SECTION_PATTERN = /^### (.+)/

  let html = ''
  let inList = false
  let skipSection = false
  let inUnreleased = false

  for (const rawLine of markdown.split('\n')) {
    const line = rawLine.trim()

    if (VERSION_PATTERN_UNRELEASED.test(line)) {
      inUnreleased = true
      continue
    }

    const versionMatch = line.match(VERSION_PATTERN)

    if (versionMatch) {
      inUnreleased = false
      skipSection = false
      if (inList) {
        html += '<br>'
        inList = false
      }
      const version = versionMatch[1]!
      const date = versionMatch[2]!
      const note = notes.get(version)

      // Versions up to 0.1.0 have no GitHub release
      const versionHtml = compareVersion(version, '0.1.0') > 0
        ? `<a href="https://github.com/fritz-net/AoE2-Civbuilder/releases/tag/v${version}" target="_blank" rel="noopener noreferrer" class="version-link">v${version}</a>`
        : `<span class="version-number">v${version}</span>`
      const titleHtml = note ? ` - <span class="version-title">${note.title}</span>` : ''

      html += `<div class="version-header"><span class="version-date">${date}</span> - ${versionHtml}${titleHtml}</div>`
      if (note?.html) {
        html += `<div class="version-description">${note.html}</div>`
      }
      continue
    }

    if (inUnreleased) {
      continue
    }

    const sectionMatch = line.match(SECTION_PATTERN)
    if (sectionMatch) {
      const section = sectionMatch[1]!
      skipSection = IGNORED_SECTIONS.some(s => section.toLowerCase().includes(s.toLowerCase()))

      if (!skipSection) {
        if (inList) {
          html += '<br>'
          inList = false
        }
        html += `<div class="section-header">${section}</div>`
      }
      continue
    }

    if (!skipSection && BULLET_PATTERN.test(line)) {
      html += renderBullet(line)
      inList = true
    }
  }

  return html
}
