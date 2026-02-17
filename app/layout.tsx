import type { Metadata } from 'next'
import './globals.css'

export const metadata: Metadata = {
  title: 'InsightBoard - Dependency Engine',
  description: 'Transform meeting transcripts into actionable dependency graphs using AI',
  keywords: ['AI', 'productivity', 'task management', 'dependency graph', 'meeting notes'],
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  )
}
