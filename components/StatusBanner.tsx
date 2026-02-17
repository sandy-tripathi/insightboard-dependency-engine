'use client'

import { motion } from 'framer-motion'

interface StatusBannerProps {
  status: 'pending' | 'processing' | 'failed'
  error?: string | null
}

export default function StatusBanner({ status, error }: StatusBannerProps) {
  const getStatusConfig = () => {
    switch (status) {
      case 'pending':
        return {
          bg: 'bg-yellow-500',
          text: 'QUEUED FOR PROCESSING...',
          icon: '⏳',
        }
      case 'processing':
        return {
          bg: 'bg-cyan-500',
          text: 'AI ANALYZING TRANSCRIPT...',
          icon: '🤖',
        }
      case 'failed':
        return {
          bg: 'bg-red-500',
          text: error || 'PROCESSING FAILED',
          icon: '❌',
        }
    }
  }

  const config = getStatusConfig()

  return (
    <motion.div
      initial={{ y: -100, opacity: 0 }}
      animate={{ y: 0, opacity: 1 }}
      exit={{ y: -100, opacity: 0 }}
      className={`${config.bg} border-b-4 border-black py-4`}
    >
      <div className="container mx-auto px-4">
        <div className="flex items-center justify-center gap-4">
          <motion.span
            animate={{
              scale: [1, 1.2, 1],
              rotate: status === 'processing' ? [0, 360] : 0,
            }}
            transition={{
              duration: 2,
              repeat: Infinity,
              ease: 'linear',
            }}
            className="text-3xl"
          >
            {config.icon}
          </motion.span>
          <span className="text-black font-bold text-xl font-mono">
            {config.text}
          </span>
          {status === 'processing' && (
            <motion.div
              className="flex gap-1"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
            >
              {[0, 1, 2].map((i) => (
                <motion.div
                  key={i}
                  className="w-3 h-3 bg-black rounded-full"
                  animate={{
                    y: [0, -10, 0],
                  }}
                  transition={{
                    duration: 0.6,
                    repeat: Infinity,
                    delay: i * 0.2,
                  }}
                />
              ))}
            </motion.div>
          )}
        </div>
      </div>
    </motion.div>
  )
}
