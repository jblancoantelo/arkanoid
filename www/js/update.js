// ============================================================
//  ARKANOID NEON · Actualizaciones (web PWA y APK Android)
//  - Web: service worker en espera + version.json publicado.
//  - APK: última release de GitHub y descarga del APK en el navegador.
// ============================================================
import { APP_VERSION, BUILD_TIME } from './version.js';

export const GITHUB_REPO_URL = 'https://github.com/jblancoantelo/arkanoid';
export const RELEASES_PAGE = `${GITHUB_REPO_URL}/releases/latest`;

const RELEASES_API = 'https://api.github.com/repos/jblancoantelo/arkanoid/releases/latest';
const FALLBACK_APK = (version) => `Arkanoid-v${version}.apk`;

const listeners = new Set();
let swRegistration = null;
let applyRequested = false;
let reloading = false;

export const updateState = {
  native: isNativePlatform(),
  checking: false,
  applying: false,
  status: 'idle', // idle | current | update | error | unsupported
  message: '',
  remote: null, // { version, buildTime, apkUrl, pageUrl, notes }
  updateAvailable: false,
};

export function isNativePlatform() {
  try {
    const cap = window.Capacitor;
    return !!(cap && typeof cap.isNativePlatform === 'function' && cap.isNativePlatform());
  } catch {
    return false;
  }
}

export function subscribeUpdates(listener) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

function emit() {
  for (const listener of listeners) listener(updateState);
}

/** Normaliza `v1.2.3` → `1.2.3`. */
export function normalizeVersion(value) {
  return String(value || '').trim().replace(/^v/i, '');
}

/** Compara dos versiones semver simples: -1, 0 o 1. */
export function compareVersions(a, b) {
  const pa = normalizeVersion(a).split(/[.-]/).map((part) => Number.parseInt(part, 10) || 0);
  const pb = normalizeVersion(b).split(/[.-]/).map((part) => Number.parseInt(part, 10) || 0);
  for (let i = 0; i < Math.max(pa.length, pb.length); i += 1) {
    const diff = (pa[i] ?? 0) - (pb[i] ?? 0);
    if (diff !== 0) return diff > 0 ? 1 : -1;
  }
  return 0;
}

export function formatBuildTime(value) {
  if (!value) return '';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return String(value);
  try {
    return date.toLocaleString('es-ES', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  } catch {
    return String(value);
  }
}

export function versionLabel(version = APP_VERSION, buildTime = BUILD_TIME) {
  const clean = normalizeVersion(version);
  const when = formatBuildTime(buildTime);
  return when ? `v${clean} (${when})` : `v${clean}`;
}

function markUpdateAvailable(message) {
  updateState.updateAvailable = true;
  if (message) updateState.message = message;
  emit();
}

function waitForWaitingWorker(reg, timeoutMs) {
  return new Promise((resolve) => {
    if (!reg || reg.waiting) {
      resolve(Boolean(reg && reg.waiting));
      return;
    }
    const deadline = Date.now() + timeoutMs;
    const timer = setInterval(() => {
      if (reg.waiting || Date.now() >= deadline) {
        clearInterval(timer);
        resolve(Boolean(reg.waiting));
      }
    }, 250);
  });
}

/** Lee `version.json` de la red (nunca de caché). */
export async function fetchRemoteVersion() {
  try {
    const url = new URL(`version.json?t=${Date.now()}`, document.baseURI).href;
    const response = await fetch(url, { cache: 'no-store' });
    if (!response.ok) return null;
    const data = await response.json();
    if (typeof data.version !== 'string') return null;
    return {
      version: normalizeVersion(data.version),
      buildTime: typeof data.buildTime === 'string' ? data.buildTime : '',
    };
  } catch {
    return null;
  }
}

async function getRegistration() {
  if (swRegistration) return swRegistration;
  if (!('serviceWorker' in navigator)) return null;
  try {
    swRegistration = (await navigator.serviceWorker.getRegistration()) || null;
  } catch {
    swRegistration = null;
  }
  return swRegistration;
}

/** Registra el service worker (solo web) y avisa cuando hay una compilación en espera. */
export async function initUpdates() {
  updateState.native = isNativePlatform();
  emit();
  if (updateState.native || !('serviceWorker' in navigator) || !/^https?:/.test(location.protocol)) return;

  try {
    const reg = await navigator.serviceWorker.register('./sw.js');
    swRegistration = reg;
    if (reg.waiting) {
      markUpdateAvailable('Hay una compilación nueva lista para instalar.');
    }
    reg.addEventListener('updatefound', () => {
      const worker = reg.installing;
      if (!worker) return;
      worker.addEventListener('statechange', () => {
        if (worker.state === 'installed' && navigator.serviceWorker.controller) {
          markUpdateAvailable('Hay una compilación nueva lista para instalar.');
        }
      });
    });
    navigator.serviceWorker.addEventListener('controllerchange', () => {
      if (!applyRequested || reloading) return;
      reloading = true;
      location.reload();
    });
  } catch {
    // Sin service worker (por ejemplo en file://) la web sigue funcionando.
  }
}

async function checkWebUpdate() {
  const remote = await fetchRemoteVersion();
  const reg = await getRegistration();
  let updateError = null;

  if (reg) {
    try {
      await reg.update();
    } catch (cause) {
      updateError = cause instanceof Error ? cause.message : 'No se pudo consultar el servidor.';
    }
    await waitForWaitingWorker(reg, 8000);
  }

  const waiting = Boolean(reg && reg.waiting);
  const remoteNewer = Boolean(remote && compareVersions(remote.version, APP_VERSION) > 0);

  if (remoteNewer || waiting) {
    updateState.status = 'update';
    updateState.updateAvailable = true;
    if (remote) {
      updateState.remote = {
        version: remote.version,
        buildTime: remote.buildTime,
        apkUrl: `${GITHUB_REPO_URL}/releases/download/v${remote.version}/${FALLBACK_APK(remote.version)}`,
        pageUrl: RELEASES_PAGE,
        notes: '',
      };
      updateState.message = `Nueva versión disponible: v${remote.version}. Pulsa «Descargar actualización» para instalarla y recargar.`;
    } else {
      updateState.message = 'Hay una compilación nueva lista para instalar. Pulsa «Descargar actualización» para recargarla.';
    }
    return;
  }

  if (!reg && !remote) {
    updateState.status = 'unsupported';
    updateState.message = 'Este navegador no tiene el service worker activo; no se puede comprobar la versión.';
    return;
  }
  if (updateError && !remote) {
    updateState.status = 'error';
    updateState.message = `No se pudo comprobar la actualización: ${updateError}`;
    return;
  }

  updateState.status = 'current';
  updateState.updateAvailable = false;
  updateState.message = `Tienes la última versión (${versionLabel(APP_VERSION, BUILD_TIME)}).`;
}

async function fetchLatestRelease() {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 10000);
  try {
    const response = await fetch(RELEASES_API, {
      cache: 'no-store',
      headers: { Accept: 'application/vnd.github+json' },
      signal: controller.signal,
    });
    if (!response.ok) {
      throw new Error(`GitHub respondió ${response.status}`);
    }
    return await response.json();
  } catch (cause) {
    if (cause && cause.name === 'AbortError') throw new Error('tiempo de espera agotado');
    throw cause;
  } finally {
    clearTimeout(timer);
  }
}

async function checkNativeUpdate() {
  try {
    const data = await fetchLatestRelease();
    const version = normalizeVersion(data.tag_name);
    if (!/^\d+\.\d+\.\d+/.test(version)) {
      throw new Error('la última release no tiene una versión válida');
    }
    const assets = Array.isArray(data.assets) ? data.assets : [];
    const apk = assets.find((asset) => /\.apk$/i.test(asset.name || ''));
    const apkUrl =
      (apk && apk.browser_download_url) ||
      `${GITHUB_REPO_URL}/releases/download/v${version}/${FALLBACK_APK(version)}`;
    const remote = {
      version,
      buildTime: data.published_at || '',
      apkUrl,
      pageUrl: data.html_url || RELEASES_PAGE,
      notes: typeof data.body === 'string' ? data.body : '',
    };
    updateState.remote = remote;

    if (compareVersions(version, APP_VERSION) > 0) {
      updateState.status = 'update';
      updateState.updateAvailable = true;
      updateState.message = `Nueva versión disponible: v${version}. Pulsa «Descargar APK» para abrir la descarga en el navegador e instalarla.`;
    } else {
      updateState.status = 'current';
      updateState.updateAvailable = false;
      updateState.message = `Tienes la última versión (${versionLabel(APP_VERSION, BUILD_TIME)}).`;
    }
  } catch (cause) {
    updateState.status = 'error';
    const detail = cause instanceof Error ? cause.message : 'error de red';
    updateState.message = `No se pudo comprobar la actualización: ${detail}`;
  }
}

/** Comprueba si hay una versión nueva publicada. */
export async function checkForUpdate() {
  if (updateState.checking) return updateState;
  updateState.checking = true;
  updateState.native = isNativePlatform();
  emit();
  try {
    if (updateState.native) await checkNativeUpdate();
    else await checkWebUpdate();
  } finally {
    updateState.checking = false;
    emit();
  }
  return updateState;
}

/** Descarga e instala la actualización (recarga en web, abre el APK en Android). */
export async function applyUpdate() {
  if (updateState.applying) return;
  updateState.native = isNativePlatform();

  if (updateState.native) {
    const url = (updateState.remote && updateState.remote.apkUrl) || RELEASES_PAGE;
    try {
      const browser = window.Capacitor && window.Capacitor.Plugins && window.Capacitor.Plugins.Browser;
      if (browser && typeof browser.open === 'function') {
        await browser.open({ url });
        return;
      }
      const opened = window.open(url, '_blank');
      if (!opened) location.href = url;
    } catch {
      const opened = window.open(url, '_blank');
      if (!opened) location.href = url;
    }
    return;
  }

  updateState.applying = true;
  applyRequested = true;
  emit();

  const reg = await getRegistration();
  if (reg) {
    try {
      await reg.update();
    } catch {
      // Sin red se intenta activar lo que ya esté en espera.
    }
    await waitForWaitingWorker(reg, 8000);
  }

  if (reg && reg.waiting) {
    reg.waiting.postMessage({ type: 'SKIP_WAITING' });
    // Si el navegador no dispara controllerchange, recargamos igualmente.
    setTimeout(() => {
      if (!reloading) {
        reloading = true;
        location.reload();
      }
    }, 6000);
    return;
  }

  updateState.applying = false;
  if (updateState.status === 'update') {
    updateState.status = 'error';
    updateState.message = 'No se pudo descargar la actualización. Comprueba la conexión e inténtalo de nuevo.';
  }
  emit();
}
