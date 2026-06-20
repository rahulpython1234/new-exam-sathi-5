import { motion } from 'framer-motion'

export function LoadingScreen() {
  return (
    <div className="min-h-screen bg-canvas flex flex-col items-center justify-center gap-6 select-none">
      {/* Animated flame */}
      <motion.div
        animate={{
          scale: [1, 1.14, 1],
          filter: [
            'drop-shadow(0 0 8px rgba(255,107,53,0.6))',
            'drop-shadow(0 0 28px rgba(255,184,0,0.8))',
            'drop-shadow(0 0 8px rgba(255,107,53,0.6))',
          ],
        }}
        transition={{ duration: 2.2, repeat: Infinity, ease: 'easeInOut' }}
        style={{ fontSize: 72, lineHeight: 1 }}
      >
        🔥
      </motion.div>

      {/* Wordmark */}
      <motion.div
        className="text-center"
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.15, type: 'spring', stiffness: 300, damping: 28 }}
      >
        <h1 className="text-4xl font-black flame-text tracking-tight mb-1">Joti</h1>
        <p className="text-xs font-semibold uppercase tracking-[0.2em]"
          style={{ color: 'rgba(255,255,255,0.35)' }}>
          The Discipline Engine
        </p>
      </motion.div>

      {/* Pulse dots */}
      <div className="flex gap-2 mt-2">
        {[0, 1, 2].map(i => (
          <motion.span
            key={i}
            className="w-1.5 h-1.5 rounded-full"
            style={{ background: '#FF6B35' }}
            animate={{ opacity: [0.25, 1, 0.25] }}
            transition={{ duration: 1.2, repeat: Infinity, delay: i * 0.22, ease: 'easeInOut' }}
          />
        ))}
      </div>
    </div>
  )
}
