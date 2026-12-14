import { useEffect, useRef } from 'react'
import { formatGpa, overview } from '../lib/overview'
import type { SavedState } from '../lib/storage'

interface Props {
  saved: SavedState
  tried: SavedState
  onKeep: () => void
  onDiscard: () => void
}

export function WhatIfBar({ saved, tried, onKeep, onDiscard }: Props) {
  const ref = useRef<HTMLElement>(null)
  useEffect(() => ref.current?.focus({ preventScroll: true }), [])

  const results = (state: SavedState) => {
    const { gpa, honours } = overview(state)
    return formatGpa(gpa) + (honours?.name ? `, ${honours.name}` : '')
  }

  return (
    <section ref={ref} className="what-if" aria-label="What if?" tabIndex={-1}>
      <div className="wrap">
        <p>
          <strong>What if? GPA {results(tried)}</strong>
          <span>Saved: {results(saved)}. Nothing changes until you keep it.</span>
        </p>
        <div className="actions">
          <button type="button" className="primary" onClick={onKeep}>
            Keep these grades
          </button>
          <button type="button" className="quiet" onClick={onDiscard}>
            Discard
          </button>
        </div>
      </div>
    </section>
  )
}
