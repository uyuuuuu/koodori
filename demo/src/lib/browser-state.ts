'use client';
import { useCallback, useMemo, useSyncExternalStore } from 'react';
import { exhibitions } from '../data/exhibitions';
import { readFilters, writeFilters, type Filters } from './filters';

function createSignal() {
  const listeners = new Set<() => void>();
  return {
    emit: () => listeners.forEach(listener => listener()),
    subscribe: (event: string) => (listener: () => void) => {
      listeners.add(listener);
      window.addEventListener(event, listener);
      return () => { listeners.delete(listener); window.removeEventListener(event, listener); };
    },
  };
}

/* The URL holds the filters and the open exhibition. */
const url = createSignal();
const subscribeUrl = url.subscribe('popstate');

export function useFilters() {
  const search = useSyncExternalStore(subscribeUrl, () => location.search, () => '');
  const filters = useMemo(() => readFilters(new URLSearchParams(search)), [search]);
  const change = useCallback((next: Partial<Filters>, { push = false } = {}) => {
    const params = writeFilters({ ...readFilters(new URLSearchParams(location.search)), ...next }).toString();
    const address = `${location.pathname}${params ? `?${params}` : ''}`;
    if (push) history.pushState(null, '', address); else history.replaceState(null, '', address);
    url.emit();
  }, []);
  return [filters, change] as const;
}

/* localStorage holds what belongs to this device. Memory takes over where storage is blocked. */
const store = createSignal();
const subscribeStore = store.subscribe('storage');
const memory = new Map<string, string>();

function useStored(key: string, initial: string) {
  const value = useSyncExternalStore(subscribeStore, () => {
    try { return localStorage.getItem(key) ?? memory.get(key) ?? initial; } catch { return memory.get(key) ?? initial; }
  }, () => initial);
  const write = useCallback((next: string) => {
    memory.set(key, next);
    try { localStorage.setItem(key, next); } catch { /* memory still has it */ }
    store.emit();
  }, [key]);
  return [value, write] as const;
}
function parseList(value: string): string[] {
  try { const list = JSON.parse(value); return Array.isArray(list) ? list.filter(item => typeof item === 'string') : []; } catch { return []; }
}

export function useSaved() {
  const [value, write] = useStored('yorimichi-exhibitions-saved', '[]');
  // Exhibitions that no longer exist must not be counted.
  const saved = useMemo(() => new Set(parseList(value).filter(id => exhibitions.some(item => item.id === id))), [value]);
  const setSaved = useCallback((id: string, on: boolean) => {
    const next = new Set(saved);
    if (on) next.add(id); else next.delete(id);
    write(JSON.stringify([...next]));
  }, [saved, write]);
  return [saved, setSaved] as const;
}

export function useNotices() {
  const [value, write] = useStored('yorimichi-notices', '["ending"]');
  const notices = useMemo(() => new Set(parseList(value)), [value]);
  const toggle = useCallback((id: string) => {
    const next = new Set(notices);
    if (!next.delete(id)) next.add(id);
    write(JSON.stringify([...next]));
  }, [notices, write]);
  return [notices, toggle] as const;
}
