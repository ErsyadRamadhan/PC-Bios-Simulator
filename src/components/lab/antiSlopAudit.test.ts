import { describe, expect, it } from 'vitest';

const labRawModules = import.meta.glob('./*.tsx', {
  query: '?raw',
  import: 'default',
  eager: true,
}) as Record<string, string>;

const uiRawModules = import.meta.glob('../ui/*.tsx', {
  query: '?raw',
  import: 'default',
  eager: true,
}) as Record<string, string>;

function listProductionTsxFiles(): Array<{ name: string; content: string }> {
  const results: Array<{ name: string; content: string }> = [];
  for (const [relPath, content] of [
    ...Object.entries(labRawModules),
    ...Object.entries(uiRawModules),
  ]) {
    if (relPath.endsWith('.test.tsx')) continue;
    const name = relPath.split('/').pop() ?? relPath;
    results.push({ name, content });
  }
  return results;
}

describe('Anti-AI-Slop & WCAG UI Audit Guard (all lab & ui features)', () => {
  const files = listProductionTsxFiles();

  it('scans all production lab & ui components', () => {
    expect(files.length).toBeGreaterThanOrEqual(20);
  });

  it('enforces R-02: zero em dashes (—) in rendered UI copy across all lab & ui components', () => {
    const violations: string[] = [];
    for (const f of files) {
      const lines = f.content.split(/\r?\n/);
      lines.forEach((line, idx) => {
        const trimmed = line.trim();
        if (trimmed.startsWith('//') || trimmed.startsWith('*') || trimmed.startsWith('/*')) {
          return;
        }
        if (line.includes('\u2014')) {
          violations.push(`${f.name}:${idx + 1}: ${trimmed}`);
        }
      });
    }
    expect(violations).toEqual([]);
  });

  it('enforces R-01 & Anti-Slop Matrix: zero AI-default purple/indigo/violet/fuchsia/pink palette utilities', () => {
    const violations: string[] = [];
    const aiPaletteRegex = /\b(?:bg|text|border|from|to|via|ring)-(?:indigo|purple|violet|fuchsia|pink)-\d{2,3}\b/g;
    for (const f of files) {
      const matches = f.content.match(aiPaletteRegex);
      if (matches && matches.length > 0) {
        violations.push(`${f.name}: ${Array.from(new Set(matches)).join(', ')}`);
      }
    }
    expect(violations).toEqual([]);
  });

  it('enforces R-10: zero backdrop-blur glassmorphism bloat across modals and overlays', () => {
    const violations: string[] = [];
    for (const f of files) {
      if (/\bbackdrop-blur\b/.test(f.content)) {
        violations.push(f.name);
      }
    }
    expect(violations).toEqual([]);
  });

  it('enforces R-32: zero bare outline-none without visible focus-visible/focus replacement', () => {
    const violations: string[] = [];
    for (const f of files) {
      const lines = f.content.split(/\r?\n/);
      for (let i = 0; i < lines.length; i += 1) {
        if (!lines[i].includes('outline-none')) continue;
        const windowText = lines.slice(Math.max(0, i - 1), Math.min(lines.length, i + 3)).join(' ');
        if (!/(focus-visible:|focus:border|focus:ring)/.test(windowText)) {
          violations.push(`${f.name}:${i + 1}: ${lines[i].trim()}`);
        }
      }
    }
    expect(violations).toEqual([]);
  });

  it('enforces R-40: every <img> in lab UI declares explicit width and height attributes', () => {
    const violations: string[] = [];
    const imgTagRegex = /<img\b[\s\S]*?\/>/g;
    for (const f of files) {
      const matches = f.content.match(imgTagRegex);
      if (!matches) continue;
      for (const tag of matches) {
        if (!/\bwidth=/.test(tag) || !/\bheight=/.test(tag)) {
          violations.push(`${f.name}: ${tag.replace(/\s+/g, ' ').slice(0, 100)}`);
        }
      }
    }
    expect(violations).toEqual([]);
  });
});
