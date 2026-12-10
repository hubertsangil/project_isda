#!/usr/bin/env node
/**
 * Linaw design-system checker ("slop pre-flight", DESIGN_SYSTEM.md §10).
 *
 * Usage: node check-design.js <dir-or-file> [...more]
 * Scans .ts/.tsx files outside src/theme/ and reports values that bypass the
 * tokens. A line containing "design-exception:" is skipped (write the reason).
 * Exit code 1 when anything is found.
 */
const fs = require('fs');
const path = require('path');

// v1.0 ramp (src/theme/typography.ts): label/caption 13 · footnote 14 · subhead 15 ·
// callout 16 · body/headline 18 · title3 20 · title2 22 · title1 28 · largeTitle 34 · display 40.
const TYPE_SIZES = new Set([13, 14, 15, 16, 18, 20, 22, 28, 34, 40]);
// v1.0 shape lock (src/theme/layout.ts radius.*): chip 8 · thumb/segment 12 ·
// control 16 · card 24 · hero 32 · full 999.
const RADII = new Set([8, 12, 16, 24, 32, 999]);

// Labels that break "one label per intent". Matched only inside string/JSX text.
const BANNED_LABELS = [
  [/^\s*Submit\s*$/i, 'Use "Save and score" (assessment) or name the thing saved'],
  [/^\s*Save\s*$/i, 'Use "Save and score" (assessment) or name the thing saved ("Save notes")'],
  [/^\s*Edit\s*$/i, 'Name what is edited'],
  [/^\s*Get started\s*$/i, 'Use "Start assessment"'],
  [/^\s*(Help|Tips)\s*$/i, 'Use "Photo tips" (GPS sheet may say "Tips")'],
  [/^\s*Retry\s*$/i, 'Use "Try again" (failed save or load) or "Retake photo"'],
];

const RULES = [
  {
    id: 'raw-hex',
    re: /['"`]#[0-9a-fA-F]{3,8}['"`]/,
    msg: 'Raw hex colour; use theme.colors.* or suitability colours',
  },
  {
    id: 'raw-rgba',
    re: /['"`]rgba?\(/,
    msg: 'Raw rgba colour; use a token (materials, elevation) from src/theme',
  },
  {
    id: 'touchable',
    re: /\bTouchable(Opacity|Highlight|WithoutFeedback)\b/,
    msg: 'Use Pressable (or a kit component), not Touchable*',
  },
  {
    id: 'font-family',
    re: /fontFamily\s*:/,
    msg: 'fontFamily is set once in typography.ts; use <Text variant>',
  },
  {
    id: 'letter-spacing',
    re: /letterSpacing\s*:/,
    msg: 'Tracking comes with the Text variant; do not set letterSpacing',
  },
  {
    id: 'gradient',
    re: /LinearGradient|linear-gradient|RadialGradient/,
    msg: 'Gradients belong only in illustrations (§11)',
  },
];

function walk(target, out) {
  const stat = fs.statSync(target);
  if (stat.isDirectory()) {
    const base = path.basename(target);
    if (base === 'node_modules' || base === 'theme' || base.startsWith('.')) return;
    for (const f of fs.readdirSync(target)) walk(path.join(target, f), out);
  } else if (/\.(tsx?|jsx?)$/.test(target) && !/\.test\./.test(target)) {
    out.push(target);
  }
}

function check(file) {
  const findings = [];
  const lines = fs.readFileSync(file, 'utf8').split(/\r?\n/);
  lines.forEach((line, i) => {
    if (line.includes('design-exception:')) return;
    const at = `${file}:${i + 1}`;
    for (const r of RULES) if (r.re.test(line)) findings.push(`${at}  [${r.id}] ${r.msg}`);

    const fs_ = line.match(/fontSize\s*:\s*(\d+(?:\.\d+)?)/);
    if (fs_ && !TYPE_SIZES.has(Number(fs_[1])))
      findings.push(`${at}  [type-ramp] fontSize ${fs_[1]} is off the ramp; use <Text variant>`);
    else if (fs_) findings.push(`${at}  [type-literal] fontSize literal; use <Text variant> or typography.*`);

    const rad = line.match(/border(?:\w*)Radius\s*:\s*(\d+(?:\.\d+)?)/);
    if (rad && !RADII.has(Number(rad[1])))
      findings.push(`${at}  [radius] borderRadius ${rad[1]} is off the scale (8/12/16/24/32/full)`);
    else if (rad) findings.push(`${at}  [radius-literal] use radius.* instead of a literal`);

    // Nudging a step by a few points (space[4] + 2) leaves the 4-pt grid; doubling a gutter is fine.
    for (const m of line.matchAll(/\b(?:space|inset)(?:\.\w+|\[\d+\])\s*[+-]\s*(\d+)\b/g))
      if (Number(m[1]) % 4) findings.push(`${at}  [grid] ${m[0]} is off the 4-pt grid; use a space.* step`);

    for (const m of line.matchAll(/(?:height|minHeight|width|minWidth)\s*:\s*(\d+)/g)) {
      const v = Number(m[1]);
      if (v > 0 && v < 44 && /Pressable|button|Button|hit|touch/i.test(lines.slice(Math.max(0, i - 6), i + 1).join('\n')))
        findings.push(`${at}  [touch] ${m[0]} near a pressable; interactive targets must be >= 44 (use hitSlop)`);
    }

    const texts = [...line.matchAll(/>([^<>{}]+)</g), ...line.matchAll(/label=\{?['"]([^'"]+)['"]/g)].map(m => m[1]);
    for (const t of texts)
      for (const [re, fix] of BANNED_LABELS) if (re.test(t)) findings.push(`${at}  [label] "${t.trim()}": ${fix}`);

    if (/[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}]/u.test(line) && !/^\s*(\/\/|\*)/.test(line))
      findings.push(`${at}  [emoji] Emoji/dingbat in code; use <Icon>`);
  });
  return findings;
}

const targets = process.argv.slice(2);
if (!targets.length) {
  console.error('usage: node check-design.js <dir-or-file> [...]');
  process.exit(2);
}
const files = [];
for (const t of targets) walk(t, files);
const all = files.flatMap(check);
if (all.length) {
  console.log(all.join('\n'));
  console.log(`\n${all.length} design-system finding(s) in ${files.length} file(s).`);
  process.exit(1);
}
console.log(`Design check passed: ${files.length} file(s), 0 findings.`);
