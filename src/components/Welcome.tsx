import { lazy, Suspense, useCallback, useState, type ComponentType } from 'react'
import type { DemoProps } from '../demo/Demo'

// In a file of its own, so the page doesn't wait for it. If it can't be loaded, the page works without it.
const Demo = lazy<ComponentType<DemoProps>>(() => import('../demo/Demo').catch(() => ({ default: () => null })))

/** Takes the place of the summary until there's a grade to show. */
export function Welcome() {
  const [run, setRun] = useState(0)
  const [playing, setPlaying] = useState(true)
  const [ended, setEnded] = useState(false)
  const end = useCallback(() => setEnded(true), [])

  return (
    <section className="welcome wrap" aria-labelledby="welcome-title">
      <div>
        <h2 id="welcome-title">Choose a grade for each module to see your GPA</h2>
        <p>
          Modules with more credits are wider, so they move your GPA further. Your grades are saved in this browser only.
        </p>
        <div className="actions">
          <a className="button primary" href="#modules">
            Go to your modules
          </a>
          <button
            type="button"
            className="replay"
            onClick={() => {
              const replay = ended || !playing
              setPlaying(replay)
              setEnded(false)
              setRun(run + 1)
            }}
          >
            {ended || !playing ? 'Replay demo' : 'Skip demo'}
          </button>
        </div>
      </div>
      <div className="demo" aria-hidden="true" inert>
        <Suspense>
          <Demo key={run} playing={playing} onEnd={end} />
        </Suspense>
      </div>
    </section>
  )
}
