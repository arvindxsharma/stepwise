import { useEffect } from 'react';
import type { ClientSettings, ThemeName } from '../../data/types';

interface Options {
  mode: 'user' | 'studio';
  theme: ThemeName;
  textSize?: ClientSettings['textSize'];
  reduceMotion?: boolean;
}

/** Applies mode, theme, text size and motion to <html>, where the CSS tokens read them. */
export function useDocumentTheme({ mode, theme, textSize = 'L', reduceMotion = false }: Options) {
  useEffect(() => {
    const el = document.documentElement;
    el.dataset.mode = mode;
    el.dataset.theme = theme;
    el.dataset.text = textSize;
    if (reduceMotion) el.dataset.motion = 'reduce';
    else delete el.dataset.motion;
    const meta = document.querySelector('meta[name="theme-color"]');
    meta?.setAttribute('content', theme === 'dark' ? '#12161C' : theme === 'contrast' ? '#000000' : '#FBF8F3');
  }, [mode, theme, textSize, reduceMotion]);
}
