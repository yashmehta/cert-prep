#!/usr/bin/env node
/**
 * extract.js — Parse raw HTML pages into questions.json per cert
 * Usage: node scripts/extract.js
 *
 * For each data/<cert>/raw/*.html:
 *   - Extracts questions, options, correct answers, explanations
 *   - Writes data/<cert>/questions.json
 *   - Auto-updates data/index.json
 */

const fs   = require('fs');
const path = require('path');

const DATA_DIR  = path.join(__dirname, '..', 'data');
const INDEX_FILE = path.join(DATA_DIR, 'index.json');

// ---- Helpers ----------------------------------------------------------------

function slugToTitle(slug) {
  return slug.split('-').map(w => w.charAt(0).toUpperCase() + w.slice(1)).join(' ');
}

function stripHtml(str) {
  return str.replace(/<[^>]+>/g, '').replace(/&amp;/g, '&').replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>').replace(/&nbsp;/g, ' ').replace(/&#(\d+);/g, (_, c) => String.fromCharCode(c))
    .trim();
}

// Extract the correct answer letters from onclick="displayAsEs(this,'C,')"
function parseCorrect(onclickAttr) {
  // onclickAttr is the content inside displayAsEs(this, ...) — e.g. 'C,' or 'A,C,'
  const m = onclickAttr.match(/['"]([A-Z,]+)['"]/);
  if (!m) return [];
  return m[1].split(',').map(s => s.trim()).filter(Boolean);
}

// Extract all section.toggle blocks from one HTML file
function extractSections(html) {
  const sections = [];
  const sectionRe = /<section class="toggle[^"]*"[\s\S]*?<\/section>/g;
  let match;
  while ((match = sectionRe.exec(html)) !== null) {
    sections.push(match[0]);
  }
  return sections;
}

function parseSection(sec) {
  // ID
  const md5Match = sec.match(/data-md5="([a-f0-9]+)"/);
  const id = md5Match ? md5Match[1] : null;

  // Question text
  const qMatch = sec.match(/<div class="qa-question">([\s\S]*?)<\/div>/);
  const question = qMatch ? stripHtml(qMatch[1]) : '';

  // Options — radio = single, checkbox = multiple
  const type = sec.includes('type="checkbox"') ? 'multiple' : 'single';

  const options = [];
  const optRe = /<label class="(?:radio|checkbox)">\s*<input[^>]*class="option_([A-Z])"[^>]*>\s*<strong>[A-Z]\.<\/strong>([\s\S]*?)<\/label>/g;
  let optMatch;
  while ((optMatch = optRe.exec(sec)) !== null) {
    options.push({ key: optMatch[1], text: stripHtml(optMatch[2]) });
  }

  // Correct answer
  const onclickMatch = sec.match(/onclick="displayAsEs\(this,([^)]+)\)"/);
  const correct = onclickMatch ? parseCorrect(onclickMatch[1]) : [];

  // Explanation
  const expMatch = sec.match(/<div class="qa_explanation">([\s\S]*?)<\/div>/);
  const explanation = expMatch ? stripHtml(expMatch[1].replace(/<br\s*\/?>/gi, '\n')) : '';

  return { id, type, question, options, correct, explanation };
}

// ---- Main -------------------------------------------------------------------

function processCert(certDir, certSlug) {
  const rawDir = path.join(certDir, 'raw');
  if (!fs.existsSync(rawDir)) return null;

  const htmlFiles = fs.readdirSync(rawDir)
    .filter(f => f.match(/\.html$/i))
    .sort((a, b) => a.localeCompare(b, undefined, { numeric: true }));

  if (!htmlFiles.length) {
    console.log(`  [skip] ${certSlug} — no HTML files in raw/`);
    return null;
  }

  const questions = [];
  const seen = new Set();

  htmlFiles.forEach(file => {
    const html = fs.readFileSync(path.join(rawDir, file), 'utf8');
    const sections = extractSections(html);
    sections.forEach(sec => {
      const q = parseSection(sec);
      if (!q.id || seen.has(q.id)) return; // skip duplicates
      if (!q.question || !q.options.length || !q.correct.length) return;
      seen.add(q.id);
      questions.push(q);
    });
  });

  // Read optional meta.json for custom display name / description
  const metaFile = path.join(certDir, 'meta.json');
  const meta = fs.existsSync(metaFile) ? JSON.parse(fs.readFileSync(metaFile, 'utf8')) : {};

  const studyGuideFile = path.join(certDir, 'study-guide.html');
  const hasStudyGuide = fs.existsSync(studyGuideFile);

  const output = {
    slug: certSlug,
    name: meta.name || slugToTitle(certSlug),
    description: meta.description || '',
    total: questions.length,
    studyGuide: hasStudyGuide,
    extractedAt: new Date().toISOString(),
    questions
  };

  const outFile = path.join(certDir, 'questions.json');
  fs.writeFileSync(outFile, JSON.stringify(output, null, 2));
  console.log(`  [ok] ${certSlug} — ${questions.length} questions → ${path.relative(process.cwd(), outFile)}${hasStudyGuide ? ' [study guide]' : ''}`);

  return { slug: certSlug, name: output.name, description: output.description, total: questions.length, studyGuide: hasStudyGuide };
}

function run() {
  console.log('extract.js — scanning data/ ...\n');

  if (!fs.existsSync(DATA_DIR)) {
    console.error('data/ directory not found. Run from the project root.');
    process.exit(1);
  }

  const certEntries = [];

  fs.readdirSync(DATA_DIR).forEach(entry => {
    const certDir = path.join(DATA_DIR, entry);
    if (!fs.statSync(certDir).isDirectory()) return;
    if (entry === '.' || entry === '..') return;

    const result = processCert(certDir, entry);
    if (result) certEntries.push(result);
  });

  // Auto-update data/index.json
  const existing = fs.existsSync(INDEX_FILE)
    ? JSON.parse(fs.readFileSync(INDEX_FILE, 'utf8'))
    : { certs: [] };

  // Merge: preserve any hand-written fields (like icon color), update totals
  const existingMap = {};
  (existing.certs || []).forEach(c => { existingMap[c.slug] = c; });

  const merged = certEntries.map(c => Object.assign({}, existingMap[c.slug] || {}, c));
  const indexOut = { updatedAt: new Date().toISOString(), certs: merged };
  fs.writeFileSync(INDEX_FILE, JSON.stringify(indexOut, null, 2));

  console.log(`\n[done] data/index.json updated — ${merged.length} cert(s)`);
}

run();
