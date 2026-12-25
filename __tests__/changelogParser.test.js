/**
 * Tests for changelog parser functions
 */

const fs = require('fs');
const path = require('path');
const {
  compareVersion,
  parseChangelogMarkdown: parseChangelogMarkdownVue,
  parseReleaseNotes,
} = require('../src/frontend/app/utils/changelog.ts');

describe('Changelog Parser', () => {
  // Legacy UI parser (from public/js/client.js)
  function parseChangelogMarkdownLegacy(markdown) {
    // Matches both: ## [version](link) (YYYY-MM-DD) and ## [version] (YYYY-MM-DD)
    const VERSION_PATTERN = /^## \[([^\]]+)\](?:\([^)]+\))? \((\d{4}-\d{2}-\d{2})\)/;
    const VERSION_PATTERN_UNRELEASED = /^## \[Unreleased\]/i;
    const SECTION_PATTERN = /^### /;
    const BULLET_PATTERN = /^[-*] /; // Match both - and * for bullets
    const SKIP_PATTERNS = [
      /^# Changelog/,
      /^All notable changes/,
      /^The format is based on/
    ];
    
    const lines = markdown.split('\n');
    let html = '';
    let inList = false;
    let inUnreleased = false;
    
    for (let i = 0; i < lines.length; i++) {
      const line = lines[i].trim();
      
      if (line === '') {
        continue;
      }
      
      if (SKIP_PATTERNS.some(pattern => pattern.test(line))) {
        continue;
      }
      
      if (VERSION_PATTERN_UNRELEASED.test(line)) {
        inUnreleased = true;
        continue;
      }
      
      const versionMatch = line.match(VERSION_PATTERN);
      
      if (versionMatch) {
        inUnreleased = false;
        if (inList) {
          html += '<br>';
          inList = false;
        }
        const version = versionMatch[1];
        const date = versionMatch[2];
        
        const shouldLink = compareVersion(version, '0.1.0') > 0;
        
        if (shouldLink) {
          html += `<b>${date} - <a href="https://github.com/fritz-net/AoE2-Civbuilder/releases/tag/v${version}" target="_blank" rel="noopener noreferrer">v${version}</a></b><br>`;
        } else {
          html += `<b>${date} - v${version}</b><br>`;
        }
        continue;
      }
      
      if (inUnreleased) {
        continue;
      }
      
      if (SECTION_PATTERN.test(line)) {
        continue;
      }
      
      if (BULLET_PATTERN.test(line)) {
        let content = line.substring(2).trim();
        // Replace markdown links with HTML links
        content = content.replace(/\[([^\]]+)\]\(([^)]+)\)/g, '<a href="$2" target="_blank" rel="noopener noreferrer">$1</a>');
        html += `&emsp;&emsp;• ${content}<br>`;
        inList = true;
        continue;
      }
    }
    
    return html;
  }

  describe('compareVersion', () => {
    test('compares versions correctly', () => {
      expect(compareVersion('1.3.0', '0.1.0')).toBe(1);
      expect(compareVersion('0.1.0', '1.3.0')).toBe(-1);
      expect(compareVersion('1.2.1', '1.2.1')).toBe(0);
      expect(compareVersion('1.2.0', '1.2.1')).toBe(-1);
    });
  });

  describe('Legacy UI Parser', () => {
    test('parses new release-please format', () => {
      const markdown = `## [1.3.0](https://github.com/fritz-net/AoE2-Civbuilder/compare/v1.2.1...v1.3.0) (2025-11-26)

### Features

- new UI feature ([#88](https://github.com/fritz-net/AoE2-Civbuilder/issues/88)) ([86278a8](https://github.com/fritz-net/AoE2-Civbuilder/commit/86278a8))`;
      
      const result = parseChangelogMarkdownLegacy(markdown);
      
      expect(result).toContain('2025-11-26');
      expect(result).toContain('v1.3.0');
      expect(result).toContain('new UI feature');
    });

    test('parses old format', () => {
      const markdown = `## [0.1.0] (2025-05-02)

### Added
- Updated website with 3K DLC content`;
      
      const result = parseChangelogMarkdownLegacy(markdown);
      
      expect(result).toContain('2025-05-02');
      expect(result).toContain('v0.1.0');
      expect(result).toContain('Updated website with 3K DLC content');
    });

    test('skips Unreleased versions', () => {
      const markdown = `## [Unreleased]

### Added
- Something new

## [1.0.0] (2024-01-01)

### Added
- Released feature`;
      
      const result = parseChangelogMarkdownLegacy(markdown);
      
      expect(result).not.toContain('Unreleased');
      expect(result).not.toContain('Something new');
      expect(result).toContain('v1.0.0');
      expect(result).toContain('Released feature');
    });
  });

  describe('Vue UI Parser', () => {
    test('parses new release-please format', () => {
      const markdown = `## [1.3.0](https://github.com/fritz-net/AoE2-Civbuilder/compare/v1.2.1...v1.3.0) (2025-11-26)

### Features

* new UI feature ([#88](https://github.com/fritz-net/AoE2-Civbuilder/issues/88))`;
      
      const result = parseChangelogMarkdownVue(markdown);
      
      expect(result).toContain('2025-11-26');
      expect(result).toContain('v1.3.0');
      expect(result).toContain('new UI feature');
      expect(result).toContain('version-header');
    });

    test('parses old format', () => {
      const markdown = `## [0.1.0] (2025-05-02)

### Added
- Updated website with 3K DLC content`;
      
      const result = parseChangelogMarkdownVue(markdown);
      
      expect(result).toContain('2025-05-02');
      expect(result).toContain('v0.1.0');
      expect(result).toContain('Updated website with 3K DLC content');
    });

    test('skips Unreleased versions', () => {
      const markdown = `## [Unreleased]

### Added
- Something new

## [1.0.0] (2024-01-01)

### Added
- Released feature`;
      
      const result = parseChangelogMarkdownVue(markdown);
      
      expect(result).not.toContain('Unreleased');
      expect(result).not.toContain('Something new');
      expect(result).toContain('v1.0.0');
      expect(result).toContain('Released feature');
    });

    test('parses a version without brackets, like the first release', () => {
      const result = parseChangelogMarkdownVue('## 1.0.0 (2025-11-24)\n\n### Features\n\n* first');

      expect(result).toContain('v1.0.0');
      expect(result).toContain('2025-11-24');
    });

    test('shows bold scopes and code, and escapes HTML', () => {
      const result = parseChangelogMarkdownVue('## [1.3.0] (2025-11-26)\n\n### Features\n\n* **modding:** run `a.sh` with <b> ([#1](https://example.com/1))');

      expect(result).toContain('<strong>modding:</strong> run <code>a.sh</code> with &lt;b&gt;');
      expect(result).toContain('href="https://example.com/1"');
      expect(result).not.toContain('**');
    });
  });

  describe('Release notes', () => {
    test('puts title and description above the changes of the version', () => {
      const notes = parseReleaseNotes('# Release notes\n\nintro\n\n## 1.3.0: New DLC\n\nWith **six** civs.\n\n- one\n\n## 1.4.0: Not released');
      const result = parseChangelogMarkdownVue('## [1.3.0] (2025-11-26)\n\n### Features\n\n* a change\n\n## [1.2.0] (2025-11-25)', notes);

      expect(result).toContain('<span class="version-title">New DLC</span>');
      expect(result).toContain('<p>With <strong>six</strong> civs.</p>');
      expect(result.indexOf('• one')).toBeLessThan(result.indexOf('• a change'));
      expect(result.match(/version-title/g)).toHaveLength(1);
      expect(result).not.toContain('intro');
      expect(result).not.toContain('Not released');
    });

    test('every entry in release-notes.md has a version, a title and a text', () => {
      const markdown = fs.readFileSync(path.join(__dirname, '../public/release-notes.md'), 'utf8');
      const notes = parseReleaseNotes(markdown);

      expect(notes.size).toBe(markdown.match(/^## /gm).length);
      expect([...notes].filter(([, note]) => !note.html)).toEqual([]);
    });
  });
});
