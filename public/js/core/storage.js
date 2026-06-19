import { KEYS } from '../utils/constants.js';

let registerMutex = Promise.resolve();

/** In-memory mutex for seat mutations (single-tab safety). */
export function withMutex(fn) {
  const run = registerMutex.then(fn, fn);
  registerMutex = run.catch(() => {});
  return run;
}

export function createId(prefix = 'id') {
  if (typeof crypto !== 'undefined' && crypto.randomUUID) {
    return `${prefix}_${crypto.randomUUID().slice(0, 8)}`;
  }
  return `${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 9)}`;
}

export function nowIso() {
  return new Date().toISOString();
}

function readJson(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw);
  } catch {
    return fallback;
  }
}

function writeJson(key, value) {
  localStorage.setItem(key, JSON.stringify(value));
  window.dispatchEvent(new CustomEvent('eventora:storage', { detail: { key } }));
}

export function getCollection(key) {
  return readJson(key, []);
}

export function setCollection(key, items) {
  writeJson(key, items);
}

export function getItem(key, fallback = null) {
  return readJson(key, fallback);
}

export function setItem(key, value) {
  writeJson(key, value);
}

export function getRecord(key, id) {
  return getCollection(key).find((r) => r.id === id);
}

export function upsertRecord(key, record) {
  const items = getCollection(key);
  const idx = items.findIndex((r) => r.id === record.id);
  if (idx === -1) items.push(record);
  else items[idx] = record;
  setCollection(key, items);
  return record;
}

export function removeRecord(key, id) {
  const items = getCollection(key).filter((r) => r.id !== id);
  setCollection(key, items);
}

export function onStorageChange(callback) {
  const handler = (e) => {
    if (e.key?.startsWith('eventora_') || e.key === null) callback(e);
  };
  const customHandler = () => callback({ type: 'custom' });
  window.addEventListener('storage', handler);
  window.addEventListener('eventora:storage', customHandler);
  window.addEventListener('focus', customHandler);
  return () => {
    window.removeEventListener('storage', handler);
    window.removeEventListener('eventora:storage', customHandler);
    window.removeEventListener('focus', customHandler);
  };
}

export { KEYS };
