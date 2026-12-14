import { createContext, useContext } from 'react';
import type { LiturgicalColor } from './season';

// bg·fg·sub는 상단 머리 영역, 나머지는 본문(panel) 위에서 쓴다
const SEASONS = {
  violet: { label: '자색', deep: '#4E3470', panel: '#FAF7FC', tint: '#EFE8F5', light: '#C3A8E6', dim: '#2A2038' },
  rose: { label: '장미색', deep: '#8E3B57', panel: '#FFF8F9', tint: '#F7E7EB', light: '#E29AB2', dim: '#3A2029' },
  green: { label: '녹색', deep: '#2A5D40', panel: '#F7FAF6', tint: '#E5EFE6', light: '#93C9A5', dim: '#1C3023' },
  red: { label: '홍색', deep: '#8C2B2B', panel: '#FFF8F6', tint: '#F8E6E2', light: '#EE9C93', dim: '#3B1F1C' },
  white: { label: '백색', deep: '#6E521A', panel: '#FFFCF4', tint: '#F5EDDA', light: '#E3C878', dim: '#33290F' },
};

export function paletteOf(key: LiturgicalColor, dark: boolean) {
  const c = SEASONS[key];
  return dark
    ? {
        label: c.label, bg: '#000000', fg: '#EDEAE3', sub: '#9A948C',
        panel: '#000000', ink: '#EDEAE3', soft: '#9A948C', accent: c.light, tint: '#151214', line: '#2C282A',
        button: c.dim, buttonText: c.light, done: '#6B6366', now: c.light, rest: '#2A2628',
      }
    : {
        label: c.label, bg: c.deep, fg: '#FFFFFF', sub: '#F1E6EA',
        panel: c.panel, ink: '#241C22', soft: '#655963', accent: c.deep, tint: c.tint, line: '#E3DAE0',
        button: c.deep, buttonText: '#FFFFFF', done: '#FFF4E4', now: '#FFD58A', rest: 'rgba(255,255,255,0.28)',
      };
}

export type Palette = ReturnType<typeof paletteOf>;
export const ThemeContext = createContext<Palette>(paletteOf('green', false));
export const useTheme = () => useContext(ThemeContext);
