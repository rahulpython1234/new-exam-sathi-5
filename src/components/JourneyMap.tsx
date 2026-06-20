/**
 * JourneyMap — horizontal scrollable path of nodes.
 *
 * Renders up to MAX_VISIBLE_NODES nodes in a horizontal strip.
 * Earned nodes (index < nodesEarned) are lit amber.
 * The current node animates with a glow pulse.
 * The pace marker node shows a dimmed cyan ring.
 * Exam day (final node) is styled as the "boss" 🎯.
 *
 * All indexes are 0-based; totalNodes is 1-based count.
 */

import { useRef, useEffect } from 'react'
import { motion } from 'framer-motion'

const MAX_VISIBLE_NODES = 40

interface JourneyMapProps {
  totalNodes:  number
  nodesEarned: number
  paceMarker:  number
}

export function JourneyMap({ totalNodes, nodesEarned, paceMarker }: JourneyMapProps) {
  const scrollRef = useRef<HTMLDivElement>(null)
  const count = Math.min(totalNodes, MAX_VISIBLE_NODES)

  // Auto-scroll so current node is centered
  useEffect(() => {
    if (!scrollRef.current) return
    const el = scrollRef.current
    const nodeW = 40
    const gap   = 8
    const targetX = nodesEarned * (nodeW + gap) - el.clientWidth / 2 + nodeW / 2
    el.scrollTo({ left: Math.max(0, targetX), behavior: 'smooth' })
  }, [nodesEarned])

  return (
    <div
      ref={scrollRef}
      className="overflow-x-auto scrollbar-hide pb-2"
      style={{ WebkitOverflowScrolling: 'touch' }}
    >
      <div className="flex items-center gap-2 w-max px-4 py-1">
        {Array.from({ length: count }, (_, i) => {
          const earned   = i < nodesEarned
          const current  = i === nodesEarned
          const isPace   = i === paceMarker
          const isBoss   = i === count - 1

          return (
            <div key={i} className="flex items-center gap-2">
              {/* Connecting line */}
              {i > 0 && (
                <div
                  className="h-0.5 w-2 flex-shrink-0"
                  style={{
                    background: earned
                      ? 'linear-gradient(90deg, #FF6B35, #FFB800)'
                      : 'rgba(255,255,255,0.08)',
                  }}
                />
              )}

              {/* Node */}
              <motion.div
                className="relative flex-shrink-0 rounded-full flex items-center justify-center"
                style={{
                  width:  isBoss ? 48 : current ? 40 : 32,
                  height: isBoss ? 48 : current ? 40 : 32,
                  background: earned
                    ? 'linear-gradient(135deg, #FF6B35, #FFB800)'
                    : current
                      ? 'rgba(255,107,53,0.2)'
                      : 'rgba(255,255,255,0.05)',
                  border: current
                    ? '2px solid #FF6B35'
                    : isPace && !earned
                      ? '1.5px solid rgba(56,189,248,0.5)'
                      : isBoss && !earned
                        ? '1.5px solid rgba(139,92,246,0.5)'
                        : earned
                          ? 'none'
                          : '1.5px solid rgba(255,255,255,0.08)',
                  boxShadow: earned
                    ? '0 0 8px rgba(255,107,53,0.4)'
                    : current
                      ? '0 0 16px rgba(255,107,53,0.6)'
                      : 'none',
                  fontSize: isBoss ? 20 : current ? 14 : 11,
                  fontWeight: 700,
                  color: earned ? '#fff' : current ? '#FF6B35' : 'rgba(255,255,255,0.3)',
                }}
                animate={current ? {
                  boxShadow: [
                    '0 0 8px rgba(255,107,53,0.4)',
                    '0 0 24px rgba(255,107,53,0.8)',
                    '0 0 8px rgba(255,107,53,0.4)',
                  ],
                } : {}}
                transition={{ duration: 2, repeat: Infinity }}
              >
                {isBoss ? '🎯' : earned ? '✓' : current ? '●' : i + 1}
              </motion.div>
            </div>
          )
        })}
      </div>

      {/* Legend */}
      <div className="flex items-center gap-4 px-4 mt-2">
        <div className="flex items-center gap-1.5">
          <div className="w-3 h-3 rounded-full" style={{ background: 'linear-gradient(135deg,#FF6B35,#FFB800)' }} />
          <span className="text-[10px]" style={{ color: 'rgba(255,255,255,0.35)' }}>Cleared</span>
        </div>
        <div className="flex items-center gap-1.5">
          <div className="w-3 h-3 rounded-full" style={{ border: '1.5px solid rgba(56,189,248,0.5)' }} />
          <span className="text-[10px]" style={{ color: 'rgba(255,255,255,0.35)' }}>Pace mark</span>
        </div>
        <div className="flex items-center gap-1.5">
          <div className="w-3 h-3 rounded-full" style={{ border: '1.5px solid #FF6B35' }} />
          <span className="text-[10px]" style={{ color: 'rgba(255,255,255,0.35)' }}>You</span>
        </div>
      </div>
    </div>
  )
}
