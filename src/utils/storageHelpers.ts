function getBrowserStorage(): Storage | null {
  try {
    if (typeof window === 'undefined' || !window.localStorage) {
      return null
    }
    return window.localStorage
  } catch {
    return null
  }
}

export function safeReadArray<T>(key: string, fallback: T[]): T[] {
  const storage = getBrowserStorage()
  if (!storage) return [...fallback]

  try {
    const raw = storage.getItem(key)
    if (!raw) {
      storage.setItem(key, JSON.stringify(fallback))
      return [...fallback]
    }
    const parsed: unknown = JSON.parse(raw)
    if (!Array.isArray(parsed)) {
      return [...fallback]
    }
    const validObjects = parsed.filter(
      (item): item is T => typeof item === 'object' && item !== null
    )
    return validObjects.length === 0 && parsed.length > 0
      ? [...fallback]
      : validObjects
  } catch {
    return [...fallback]
  }
}

export function safeReadObject<T extends object>(key: string, fallback: T): T {
  const storage = getBrowserStorage()
  if (!storage) return { ...fallback }

  try {
    const raw = storage.getItem(key)
    if (!raw) {
      storage.setItem(key, JSON.stringify(fallback))
      return { ...fallback }
    }
    const parsed: unknown = JSON.parse(raw)
    if (typeof parsed !== 'object' || parsed === null || Array.isArray(parsed)) {
      return { ...fallback }
    }
    return { ...fallback, ...(parsed as Partial<T>) }
  } catch {
    return { ...fallback }
  }
}

export function safeWriteJson(key: string, value: unknown): void {
  const storage = getBrowserStorage()
  if (!storage) return
  try {
    storage.setItem(key, JSON.stringify(value))
  } catch {
    // Ignore storage quota or private browsing errors
  }
}
