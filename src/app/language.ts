/**
 * The language of the app: Dutch or English. The English text is the key of
 * its translation in `nl.ts`, so a text without one does not compile.
 *
 * `t` is a plain function, for use anywhere. `ToggleColorMode` in App.tsx
 * subscribes with `useLanguage` and renders the whole app again on a change,
 * so don't keep a translated text in state, a memo or a module constant.
 */
import { useSyncExternalStore } from 'react';
import nl from './nl';

export type Language = 'nl' | 'en';
export type Text = keyof typeof nl;
type Values = Record<string, string | number>;

/** Shared with the test version, unlike the games. */
const STORAGE_KEY = 'language';
const listeners = new Set<() => void>();

function initialLanguage(): Language {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved === 'nl' || saved === 'en') return saved;
  } catch {
    /* no storage: follow the device */
  }
  return /^nl\b/i.test(navigator.language) ? 'nl' : 'en';
}

let current = initialLanguage();
document.documentElement.lang = current;

export const getLanguage = (): Language => current;

export function setLanguage(language: Language): void {
  current = language;
  document.documentElement.lang = language;
  try {
    localStorage.setItem(STORAGE_KEY, language);
  } catch {
    /* no storage: the choice lasts until a reload */
  }
  listeners.forEach((listener) => listener());
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export const useLanguage = (): Language => useSyncExternalStore(subscribe, getLanguage);

/** `text` in the given language, with each {name} replaced by its value. */
export function translate(language: Language, text: Text, values: Values = {}): string {
  const template: string = language === 'nl' ? nl[text] : text;
  return template.replace(/\{(\w+)\}/g, (whole, name) => String(values[name] ?? whole));
}

export const t = (text: Text, values?: Values): string => translate(current, text, values);
