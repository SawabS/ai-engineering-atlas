/**
 * Three official themes, each in light and dark. The choice lives on <html data-theme data-mode>, in
 * localStorage ("atlas-theme" for the family, "atlas-mode" for light or dark) and in the favicon.
 * index.html runs the same steps inline before first paint, so there is no flash of the wrong theme;
 * keep the two in step.
 */
export type ThemeId = 'tokyo-night' | 'winter-is-coming' | 'github'
export type Mode = 'light' | 'dark'

export interface ThemeInfo {
  id: ThemeId
  label: string
  /** official icon, per mode (files in public/themes) */
  icon: Record<Mode, string>
  source: string
}

const base = import.meta.env.BASE_URL
export const THEMES: ThemeInfo[] = [
  {
    id: 'tokyo-night',
    label: 'Tokyo Night',
    icon: { light: base + 'themes/tokyo-night.svg', dark: base + 'themes/tokyo-night.svg' },
    source: 'https://github.com/tokyo-night/tokyo-night-vscode-theme',
  },
  {
    id: 'winter-is-coming',
    label: 'Winter is Coming',
    icon: { light: base + 'themes/winter-is-coming-64.png', dark: base + 'themes/winter-is-coming-64.png' },
    source: 'https://github.com/johnpapa/vscode-winteriscoming',
  },
  {
    id: 'github',
    label: 'GitHub',
    // the dark mark on light, the light mark on dark, as GitHub's own favicons do
    icon: { light: base + 'themes/github-light.svg', dark: base + 'themes/github-dark.svg' },
    source: 'https://github.com/primer/github-vscode-theme',
  },
]
export const DEFAULT_THEME: ThemeId = 'tokyo-night'
export const themeInfo = (id: ThemeId) => THEMES.find((t) => t.id === id) ?? THEMES[0]
const isTheme = (v: unknown): v is ThemeId => THEMES.some((t) => t.id === v)
const isMode = (v: unknown): v is Mode => v === 'light' || v === 'dark'

/** What the head script applied, falling back to storage and then the system setting. */
export function readTheme(): { theme: ThemeId; mode: Mode } {
  const d = document.documentElement.dataset
  let theme: unknown = d.theme
  let mode: unknown = d.mode
  try {
    if (!isTheme(theme)) theme = localStorage.getItem('atlas-theme')
    if (!isMode(mode)) mode = localStorage.getItem('atlas-mode')
  } catch {
    /* storage can be blocked */
  }
  // before v3 "atlas-theme" held the mode
  if (isMode(theme)) {
    if (!isMode(mode)) mode = theme
    theme = DEFAULT_THEME
  }
  if (!isMode(mode)) mode = matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'
  return { theme: isTheme(theme) ? theme : DEFAULT_THEME, mode: mode as Mode }
}

/** Put a theme and mode on the page: attributes, storage, favicon and the browser's theme colour. */
export function applyTheme(theme: ThemeId, mode: Mode) {
  const root = document.documentElement
  root.dataset.theme = theme
  root.dataset.mode = mode
  try {
    localStorage.setItem('atlas-theme', theme)
    localStorage.setItem('atlas-mode', mode)
  } catch {
    /* storage can be blocked */
  }
  const href = themeInfo(theme).icon[mode]
  let link = document.querySelector<HTMLLinkElement>('link#favicon')
  if (!link) {
    link = document.createElement('link')
    link.id = 'favicon'
    link.rel = 'icon'
    document.head.append(link)
  }
  link.type = href.endsWith('.svg') ? 'image/svg+xml' : 'image/png'
  link.href = href
  const meta = document.querySelector<HTMLMetaElement>('meta[name=theme-color]')
  if (meta) meta.content = getComputedStyle(root).getPropertyValue('--bg-base').trim()
}
