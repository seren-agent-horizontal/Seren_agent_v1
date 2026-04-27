// Seren Commercial Build Marker: vendored and modified for the Seren commercial agent platform.
import { useEffect, useState } from 'react'
import {
  type SerenAILimits,
  currentLimits,
  statusListeners,
} from './serenAiLimits.js'

export function useSerenAiLimits(): SerenAILimits {
  const [limits, setLimits] = useState<SerenAILimits>({ ...currentLimits })

  useEffect(() => {
    const listener = (newLimits: SerenAILimits) => {
      setLimits({ ...newLimits })
    }
    statusListeners.add(listener)

    return () => {
      statusListeners.delete(listener)
    }
  }, [])

  return limits
}

