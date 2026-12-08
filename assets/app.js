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

function loadWrongHistory(certSlug) {
  try { return JSON.parse(localStorage.getItem(STORAGE_PREFIX + 'wronghist_' + certSlug) || '{}'); } catch(e) { return {}; }
}

function saveWrongHistory(certSlug, history) {
  try { localStorage.setItem(STORAGE_PREFIX + 'wronghist_' + certSlug, JSON.stringify(history)); } catch(e) {}
}

function clearWrongHistory(certSlug) {
  localStorage.removeItem(STORAGE_PREFIX + 'wronghist_' + certSlug);
}

function getTheme() {
  return localStorage.getItem('fcpwa_theme') || 'light';
}

function setTheme(theme) {
  document.documentElement.setAttribute('data-theme', theme);
  localStorage.setItem('fcpwa_theme', theme);
  // icon swap handled per-page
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
