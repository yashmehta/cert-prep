/* ============================================================
   app.js — shared utilities
   ============================================================ */

const STORAGE_PREFIX = 'fcpwa_';

function storageKey(certSlug) {
  return STORAGE_PREFIX + certSlug;
}

function loadCertProgress(certSlug) {
  try { return JSON.parse(localStorage.getItem(storageKey(certSlug)) || '{}'); } catch(e) { return {}; }
}

function saveCertProgress(certSlug, progress) {
  try { localStorage.setItem(storageKey(certSlug), JSON.stringify(progress)); } catch(e) {}
}

function clearCertProgress(certSlug) {
  localStorage.removeItem(storageKey(certSlug));
}

function getTheme() {
  return localStorage.getItem('fcpwa_theme') || 'light';
}

function setTheme(theme) {
  document.documentElement.setAttribute('data-theme', theme);
  localStorage.setItem('fcpwa_theme', theme);
  const btn = document.getElementById('dark-toggle');
  if (btn) btn.textContent = theme === 'dark' ? '☀️' : '🌙';
}

function initTheme() {
  setTheme(getTheme());
}

function showToast(msg, duration) {
  const t = document.getElementById('toast');
  if (!t) return;
  t.textContent = msg;
  t.classList.add('show');
  setTimeout(function() { t.classList.remove('show'); }, duration || 3000);
}
