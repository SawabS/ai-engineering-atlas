import { createContext, useContext, type ReactNode } from 'react'
import type { AtlasService } from '../services/atlas'

const AtlasCtx = createContext<AtlasService | null>(null)
let current: AtlasService | null = null

export function AtlasProvider({ value, children }: { value: AtlasService; children: ReactNode }) {
  current = value
  return <AtlasCtx.Provider value={value}>{children}</AtlasCtx.Provider>
}

export function useAtlas(): AtlasService {
  const v = useContext(AtlasCtx)
  if (!v) throw new Error('useAtlas outside AtlasProvider')
  return v
}

/** For non-component code (router, keyboard). Set once the data has loaded. */
export function atlasService(): AtlasService {
  if (!current) throw new Error('atlas not loaded')
  return current
}
