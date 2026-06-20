/**
 * useConfetti — fires a confetti burst on XP level-up events.
 *
 * Uses canvas-confetti (loaded via CDN-style dynamic import).
 * Also triggers haptics via the Vibration API where available.
 *
 * Usage:
 *   const { celebrate } = useConfetti()
 *   celebrate()  // call when a level-up is detected
 */

import { useCallback } from 'react'

export function useConfetti() {
  const celebrate = useCallback(async () => {
    // Haptics (Android / iOS PWA)
    if ('vibrate' in navigator) {
      navigator.vibrate([100, 50, 100, 50, 200])
    }

    // Confetti burst (canvas-confetti loaded dynamically)
    try {
      const { default: confetti } = await import('canvas-confetti')
      const count  = 200
      const origin = { y: 0.6 }

      confetti({ particleCount: count, spread: 60, origin: { x: 0.35, ...origin },
        colors: ['#FF6B35', '#FFB800', '#8B5CF6', '#10B981'] })
      confetti({ particleCount: count, spread: 60, origin: { x: 0.65, ...origin },
        colors: ['#FF6B35', '#FFB800', '#8B5CF6', '#10B981'] })
    } catch {
      // canvas-confetti unavailable — silently skip
    }
  }, [])

  return { celebrate }
}
