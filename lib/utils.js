'use client'
export const nowISO = () => new Date().toISOString();
export const uid = (p) => `${p}-${Math.random().toString(36).slice(2,8)}-${Date.now().toString(36)}`;
export const clone = (o) => JSON.parse(JSON.stringify(o));

export function saveJSON(key, data){ if (typeof window!=='undefined') localStorage.setItem(key, JSON.stringify(data)) }
export function loadJSON(key, fallback){
  if (typeof window==='undefined') return fallback;
  try { const v = localStorage.getItem(key); return v ? JSON.parse(v) : fallback } catch { return fallback }
}
