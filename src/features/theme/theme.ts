export type ThemeMode = 'light' | 'dark' | 'system'
export type ResolvedTheme = 'light' | 'dark'

const STORAGE_KEY = 'color-scheme'
const DARK_MEDIA_QUERY = '(prefers-color-scheme: dark)'

function getMetaTag(): HTMLMetaElement | null {
  return document.querySelector<HTMLMetaElement>('meta[name="color-scheme"]')
}

export function getSystemTheme(): ResolvedTheme {
  return window.matchMedia(DARK_MEDIA_QUERY).matches ? 'dark' : 'light'
}

export function getStoredTheme(): ResolvedTheme | null {
  try {
    const value = window.localStorage.getItem(STORAGE_KEY)
    return value === 'light' || value === 'dark' ? value : null
  } catch {
    return null
  }
}

export function getThemeMode(): ThemeMode {
  return getStoredTheme() ?? 'system'
}

export function getResolvedTheme(): ResolvedTheme {
  return getStoredTheme() ?? getSystemTheme()
}

function syncMeta(stored: ResolvedTheme | null): void {
  const meta = getMetaTag()
  if (meta) {
    meta.content = stored ?? 'light dark'
  }
}

function notifyThemeListeners(): void {
  window.dispatchEvent(new Event('theme-change'))
}

/**
 * Two-state toggle following modern web guidance:
 * switches to the opposite of the currently rendered scheme, and removes
 * the stored override when returning to the system preference.
 */
export function toggleTheme(): ResolvedTheme {
  const currentRendered = getResolvedTheme()
  const target: ResolvedTheme = currentRendered === 'dark' ? 'light' : 'dark'
  const system = getSystemTheme()

  if (target === system) {
    try {
      window.localStorage.removeItem(STORAGE_KEY)
    } catch {
      // Ignore storage errors (e.g., restricted storage)
    }
    syncMeta(null)
  } else {
    try {
      window.localStorage.setItem(STORAGE_KEY, target)
    } catch {
      // Ignore storage errors
    }
    syncMeta(target)
  }

  notifyThemeListeners()
  return target
}

/**
 * Explicit theme setter for terminal `theme` command.
 */
export function setThemeMode(mode: ThemeMode): ThemeMode {
  if (mode === 'system') {
    try {
      window.localStorage.removeItem(STORAGE_KEY)
    } catch {
      // Ignore storage errors
    }
    syncMeta(null)
  } else {
    try {
      window.localStorage.setItem(STORAGE_KEY, mode)
    } catch {
      // Ignore storage errors
    }
    syncMeta(mode)
  }

  notifyThemeListeners()
  return mode
}

export function subscribeThemeChange(callback: () => void): () => void {
  const media = window.matchMedia(DARK_MEDIA_QUERY)

  const handleStorage = (event: StorageEvent) => {
    if (event.key === STORAGE_KEY || event.key === null) {
      syncMeta(getStoredTheme())
      callback()
    }
  }

  const handleMedia = () => {
    callback()
  }

  const handleLocal = () => {
    callback()
  }

  window.addEventListener('storage', handleStorage)
  window.addEventListener('theme-change', handleLocal)
  media.addEventListener('change', handleMedia)

  return () => {
    window.removeEventListener('storage', handleStorage)
    window.removeEventListener('theme-change', handleLocal)
    media.removeEventListener('change', handleMedia)
  }
}
