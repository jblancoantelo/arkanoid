// ============================================================
//  Novedades, historial y actualizaciones (web PWA y APK)
//  - Muestra la versión instalada y las notas de CHANGELOG.md.
//  - Permite consultar y aplicar actualizaciones desde el panel.
// ============================================================
import { CHANGELOG_ENTRIES } from './changelog-data.js';
import { APP_VERSION, BUILD_TIME } from './version.js';
import {
  updateState, initUpdates, subscribeUpdates, checkForUpdate, applyUpdate, formatBuildTime,
} from './update.js';

function escapeHtml(value) {
  return String(value ?? '').replace(/[&<>"']/g, (ch) => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
  }[ch]));
}

function inlineMarkdown(text) {
  const escaped = escapeHtml(text);
  return escaped.replace(/(\*\*[^*]+\*\*|`[^`]+`|\[[^\]]+\]\(https?:\/\/[^)\s]+\))/g, (match) => {
    if (match.startsWith('**')) return `<strong>${match.slice(2, -2)}</strong>`;
    if (match.startsWith('`')) return `<code>${match.slice(1, -1)}</code>`;
    const link = /^\[([^\]]+)\]\((https?:\/\/[^)\s]+)\)$/.exec(match);
    return link ? `<a href="${link[2]}" target="_blank" rel="noopener noreferrer">${link[1]}</a>` : match;
  });
}

function renderChangelogTable(rows) {
  if (!rows.length) return '';
  const [head, ...body] = rows;
  const thead = `<thead><tr>${head.map((cell) => `<th>${inlineMarkdown(cell)}</th>`).join('')}</tr></thead>`;
  const tbody = `<tbody>${body.map((row) => `<tr>${row.map((cell) => `<td>${inlineMarkdown(cell)}</td>`).join('')}</tr>`).join('')}</tbody>`;
  return `<table class="cl-table">${thead}${tbody}</table>`;
}

function formatChangelogDate(date) {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(date));
  return match ? `${match[3]}/${match[2]}/${match[1]}` : String(date);
}

function renderChangelogEntry(entry, current = false) {
  const parts = [];
  parts.push(`<div class="cl-head">
    <span class="cl-badge${current ? ' current' : ''}">${entry.version ? `v${escapeHtml(entry.version)}` : escapeHtml(entry.date)}</span>
    <span class="cl-date">${formatChangelogDate(entry.date)}</span>
    ${entry.title ? `<span class="cl-title">${inlineMarkdown(entry.title)}</span>` : ''}
  </div>`);
  if (entry.rows && entry.rows.length) parts.push(renderChangelogTable(entry.rows));
  if (entry.paragraphs && entry.paragraphs.length) {
    parts.push(entry.paragraphs.map((p) => `<p class="cl-p">${inlineMarkdown(p)}</p>`).join(''));
  }
  if (entry.items && entry.items.length) {
    parts.push(`<ul class="cl-list">${entry.items.map((item) => `<li>${inlineMarkdown(item)}</li>`).join('')}</ul>`);
  }
  for (const group of entry.groups || []) {
    parts.push('<div class="cl-group">');
    parts.push(`<div class="cl-group-title">${escapeHtml(group.title)}</div>`);
    if (group.paragraphs.length) {
      parts.push(group.paragraphs.map((p) => `<p class="cl-p">${inlineMarkdown(p)}</p>`).join(''));
    }
    if (group.rows.length) parts.push(renderChangelogTable(group.rows));
    if (group.items.length) {
      parts.push(`<ul class="cl-list">${group.items.map((item) => `<li>${inlineMarkdown(item)}</li>`).join('')}</ul>`);
    }
    parts.push('</div>');
  }
  return `<article class="cl-entry">${parts.join('')}</article>`;
}

function currentVersionEntry() {
  const matches = CHANGELOG_ENTRIES.filter((entry) => entry.version === APP_VERSION);
  return matches[0] || CHANGELOG_ENTRIES[0] || null;
}

function byId(id) {
  return document.getElementById(id);
}

function buildUpdatesPanel() {
  const versionEl = byId('upd-version');
  if (versionEl) versionEl.textContent = `v${APP_VERSION}`;
  const buildEl = byId('upd-build');
  if (buildEl) {
    buildEl.textContent = BUILD_TIME ? `Compilación: ${formatBuildTime(BUILD_TIME)}` : '';
  }
  const current = currentVersionEntry();
  const currentEl = byId('upd-current');
  if (currentEl) {
    currentEl.innerHTML = current
      ? renderChangelogEntry(current, true)
      : '<p class="cl-p">No hay notas disponibles para esta versión.</p>';
  }
  const historyEl = byId('upd-history-list');
  if (historyEl) {
    historyEl.innerHTML = CHANGELOG_ENTRIES.length
      ? CHANGELOG_ENTRIES.map((entry) => renderChangelogEntry(entry, entry.version === APP_VERSION)).join('')
      : '<p class="cl-p">Todavía no hay historial de versiones.</p>';
  }
}

function renderUpdateState(state = updateState) {
  const checkBtn = byId('btn-check-update');
  const applyBtn = byId('btn-apply-update');
  const statusEl = byId('upd-status');
  const dot = byId('menu-update-dot');
  if (checkBtn) {
    checkBtn.disabled = !!state.checking;
    checkBtn.textContent = state.checking ? 'BUSCANDO…' : 'BUSCAR ACTUALIZACIÓN';
  }
  if (applyBtn) {
    applyBtn.hidden = !state.updateAvailable;
    applyBtn.textContent = state.native ? 'DESCARGAR APK' : 'DESCARGAR ACTUALIZACIÓN';
    applyBtn.disabled = !!state.applying;
  }
  if (statusEl) {
    statusEl.className = `upd-status${state.status ? ' is-' + state.status : ''}`;
    statusEl.textContent = state.message || 'Pulsa «Buscar actualización» para consultar si hay una versión nueva.';
  }
  if (dot) dot.hidden = !state.updateAvailable;
}

const BLOCKED_KEYS = new Set([
  'Escape', 'KeyP', 'Space', 'ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown',
  'KeyA', 'KeyD', 'KeyW', 'KeyS', 'KeyX', 'KeyC', 'ShiftLeft',
]);

function initNewsUI() {
  const modal = byId('news-modal');
  if (!modal) return;

  buildUpdatesPanel();
  renderUpdateState();
  subscribeUpdates(renderUpdateState);

  const open = () => {
    buildUpdatesPanel();
    modal.hidden = false;
    const closeBtn = byId('btn-news-close');
    if (closeBtn) closeBtn.focus();
  };
  const close = () => {
    modal.hidden = true;
  };

  const btnOpen = byId('btn-news');
  if (btnOpen) btnOpen.addEventListener('click', open);

  const btnClose = byId('btn-news-close');
  if (btnClose) btnClose.addEventListener('click', close);

  modal.addEventListener('click', (event) => {
    if (event.target === modal) close();
  });

  window.addEventListener('keydown', (event) => {
    if (modal.hidden) return;
    if (event.key === 'Escape') {
      event.preventDefault();
      event.stopImmediatePropagation();
      close();
      return;
    }
    // Evita que los atajos del juego actúen mientras el panel está abierto.
    if (BLOCKED_KEYS.has(event.code)) event.stopImmediatePropagation();
  }, true);

  const checkBtn = byId('btn-check-update');
  if (checkBtn) checkBtn.addEventListener('click', () => checkForUpdate());
  const applyBtn = byId('btn-apply-update');
  if (applyBtn) applyBtn.addEventListener('click', () => applyUpdate());
}

initNewsUI();
initUpdates();
