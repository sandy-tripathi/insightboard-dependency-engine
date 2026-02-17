'use client'

import { useState } from 'react'
import { motion } from 'framer-motion'

interface TranscriptInputProps {
  onSubmit: (transcript: string) => void
}

const SAMPLE_TRANSCRIPT = `Meeting Notes - Website Redesign Project

Sarah (PM): Alright team, let's plan out the website redesign. First, we need to conduct user research to understand pain points.

Mike (Designer): Once we have the research insights, I can start creating wireframes and mockups.

Lisa (Frontend): I'll need the final designs approved before I can begin implementing the new UI components.

John (Backend): While Lisa works on the frontend, I can start building the new API endpoints we discussed.

Mike: After Lisa implements the UI, we should do comprehensive cross-browser testing.

Sarah: Great. Once testing is done, we'll deploy to staging for stakeholder review.

Lisa: After we get approval from stakeholders, we can push to production.

John: Don't forget - we need to update the documentation after the production deployment.`

export default function TranscriptInput({ onSubmit }: TranscriptInputProps) {
  const [transcript, setTranscript] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    
    if (transcript.trim().length < 10) {
      alert('Please enter a longer transcript (at least 10 characters)')
      return
    }

    setIsSubmitting(true)
    await onSubmit(transcript)
    setIsSubmitting(false)
  }

  const loadSample = () => {
    setTranscript(SAMPLE_TRANSCRIPT)
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="max-w-4xl mx-auto"
    >
      <div className="bg-gray-900 border-4 border-black shadow-[12px_12px_0_#000] p-8">
        {/* Title */}
        <motion.div
          initial={{ x: -20 }}
          animate={{ x: 0 }}
          transition={{ delay: 0.1 }}
          className="mb-8"
        >
          <h2 className="text-4xl font-bold text-cyan-400 mb-2 font-mono">
            TRANSCRIPT_ANALYZER
          </h2>
          <p className="text-gray-400 font-mono text-sm">
            [PASTE YOUR MEETING TRANSCRIPT BELOW]
          </p>
        </motion.div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="space-y-6">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.2 }}
          >
            <label
              htmlFor="transcript"
              className="block text-purple-400 font-bold mb-3 font-mono text-lg"
            >
              {'>'} MEETING_TRANSCRIPT:
            </label>
            <textarea
              id="transcript"
              value={transcript}
              onChange={(e) => setTranscript(e.target.value)}
              placeholder="Paste your meeting transcript here...

Example:
Sarah: We need to complete the design mockups first.
John: Once designs are done, I can start the frontend implementation.
..."
              className="w-full h-64 bg-black border-4 border-cyan-400 text-cyan-300 p-4 font-mono text-sm focus:outline-none focus:border-purple-500 focus:shadow-[0_0_20px_rgba(168,85,247,0.5)] transition-all resize-none"
              required
              minLength={10}
            />
          </motion.div>

          {/* Buttons */}
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.3 }}
            className="flex gap-4"
          >
            <button
              type="submit"
              disabled={isSubmitting || transcript.trim().length < 10}
              className={`flex-1 px-8 py-4 font-bold border-4 border-black transition-all ${
                isSubmitting || transcript.trim().length < 10
                  ? 'bg-gray-700 text-gray-500 cursor-not-allowed'
                  : 'bg-cyan-400 text-black shadow-[6px_6px_0_#000] hover:shadow-[8px_8px_0_#000] hover:translate-x-[-2px] hover:translate-y-[-2px]'
              }`}
            >
              {isSubmitting ? (
                <span className="flex items-center justify-center gap-2">
                  <span className="inline-block w-4 h-4 border-2 border-black border-t-transparent rounded-full animate-spin"></span>
                  PROCESSING...
                </span>
              ) : (
                'ANALYZE_TRANSCRIPT'
              )}
            </button>

            <button
              type="button"
              onClick={loadSample}
              disabled={isSubmitting}
              className="px-8 py-4 bg-purple-600 text-white font-bold border-4 border-black shadow-[6px_6px_0_#000] hover:shadow-[8px_8px_0_#000] hover:translate-x-[-2px] hover:translate-y-[-2px] transition-all disabled:opacity-50"
            >
              LOAD_SAMPLE
            </button>
          </motion.div>
        </form>

        {/* Info Box */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.4 }}
          className="mt-8 p-4 bg-purple-900/30 border-2 border-purple-500"
        >
          <h3 className="text-purple-400 font-bold mb-2 font-mono">
            [INFO]
          </h3>
          <ul className="text-gray-400 text-sm space-y-1 font-mono">
            <li>{'>'} AI will extract tasks and dependencies automatically</li>
            <li>{'>'} Invalid dependency IDs will be sanitized</li>
            <li>{'>'} Circular dependencies will be detected and flagged</li>
            <li>{'>'} Processing takes 5-15 seconds depending on complexity</li>
          </ul>
        </motion.div>
      </div>
    </motion.div>
  )
}
