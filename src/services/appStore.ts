import { create } from 'zustand';
import type { ThemeName } from '../data/types';

export interface Toast {
  id: number;
  message: string;
  actionLabel?: string;
  onAction?: () => void;
}

interface AppState {
  studioUnlocked: boolean;
  studioTheme: ThemeName;
  toasts: Toast[];
  /** Polite screen-reader announcement (e.g. "Moved to position 2 of 5"). */
  announcement: string;
  unlockStudio: () => void;
  lockStudio: () => void;
  setStudioTheme: (t: ThemeName) => void;
  toast: (t: Omit<Toast, 'id'>, ms?: number) => void;
  dismissToast: (id: number) => void;
  announce: (message: string) => void;
}

let nextToast = 1;
const STUDIO_THEME_KEY = 'stepwise.studioTheme';
const initialTheme = (): ThemeName => {
  const saved = typeof localStorage !== 'undefined' ? localStorage.getItem(STUDIO_THEME_KEY) : null;
  if (saved === 'light' || saved === 'dark' || saved === 'contrast') return saved;
  if (typeof matchMedia !== 'undefined') {
    if (matchMedia('(prefers-contrast: more)').matches) return 'contrast';
    if (matchMedia('(prefers-color-scheme: dark)').matches) return 'dark';
  }
  return 'light';
};

export const useApp = create<AppState>((set, get) => ({
  studioUnlocked: typeof sessionStorage !== 'undefined' && sessionStorage.getItem('stepwise.unlocked') === '1',
  studioTheme: initialTheme(),
  toasts: [],
  announcement: '',
  unlockStudio: () => {
    sessionStorage.setItem('stepwise.unlocked', '1');
    set({ studioUnlocked: true });
  },
  lockStudio: () => {
    sessionStorage.removeItem('stepwise.unlocked');
    set({ studioUnlocked: false });
  },
  setStudioTheme: (studioTheme) => {
    localStorage.setItem(STUDIO_THEME_KEY, studioTheme);
    set({ studioTheme });
  },
  toast: (t, ms = 6000) => {
    const id = nextToast++;
    set({ toasts: [...get().toasts, { ...t, id }] });
    setTimeout(() => get().dismissToast(id), ms);
  },
  dismissToast: (id) => set({ toasts: get().toasts.filter((t) => t.id !== id) }),
  announce: (message) => {
    // Clear first so repeating the same message is still announced.
    set({ announcement: '' });
    setTimeout(() => set({ announcement: message }), 50);
  },
}));
