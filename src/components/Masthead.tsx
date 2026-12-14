import { useEffect, useState } from 'react'
import { formatGpa } from '../lib/overview'
import { Mark } from './Icons'

interface Props {
  /** Null when there's nothing to show yet. */
  gpa: number | null
  /** Null while grades are being tried out, because settings apply to the saved ones. */
  onSettings: (() => void) | null
}

/** Stays at the top. It shows the GPA once the large one has scrolled away, so grades can be seen taking effect. */
export function Masthead({ gpa, onSettings }: Props) {
  const [scrolled, setScrolled] = useState(false)
  const graded = gpa !== null

  useEffect(() => {
    const headline = document.getElementById('gpa')
    if (!graded || !headline) return
    const observer = new IntersectionObserver(([entry]) => setScrolled(!entry.isIntersecting), {
      rootMargin: '-64px 0px 0px',
    })
    observer.observe(headline)
    return () => {
      observer.disconnect()
      setScrolled(false)
    }
  }, [graded])

  return (
    <header className="masthead" data-scrolled={scrolled || undefined}>
      <div className="wrap">
        <h1>
          <Mark />
          <span>GPA calculator</span>
        </h1>
        <p className="course">BSc (Hons) Artificial Intelligence and Data Science, IIT</p>
        {graded && (
          <p className="running" aria-hidden="true">
            GPA <b>{formatGpa(gpa)}</b>
          </p>
        )}
        {onSettings && (
          <button type="button" onClick={onSettings}>
            Settings
          </button>
        )}
      </div>
    </header>
  )
}
