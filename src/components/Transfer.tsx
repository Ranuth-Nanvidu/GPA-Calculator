import { useEffect, useState } from 'react'
import { formatGpa, overview } from '../lib/overview'
import type { SavedState } from '../lib/storage'
import { transferLink } from '../lib/transfer'
import { Dialog } from './Dialog'

export function Transfer({ state }: { state: SavedState }) {
  const [link, setLink] = useState('')
  const [copied, setCopied] = useState(false)

  useEffect(() => {
    let stale = false
    void transferLink(state, location.href).then((result) => {
      if (stale) return
      setLink(result)
      setCopied(false)
    })
    return () => {
      stale = true
    }
  }, [state])

  return (
    <>
      <p className="note">
        Open this link on your other device to copy everything across. Anyone who has the link can see your grades.
      </p>
      <div className="actions">
        <button
          type="button"
          disabled={!link}
          onClick={() => void navigator.clipboard.writeText(link).then(() => setCopied(true))}
        >
          {copied ? 'Link copied' : 'Copy link'}
        </button>
      </div>
    </>
  )
}

interface IncomingProps {
  saved: SavedState
  /** Null if the link was damaged. */
  incoming: SavedState | null
  onReplace: (state: SavedState) => void
  onClose: () => void
}

const summary = (state: SavedState) =>
  `GPA ${formatGpa(overview(state).gpa)}, modules graded: ${Object.keys(state.grades).length}`

/** Shown when the page is opened from a transfer link. */
export function IncomingTransfer({ saved, incoming, onReplace, onClose }: IncomingProps) {
  if (!incoming) {
    return (
      <Dialog title="This link didn't work" onClose={onClose}>
        <p>Part of the link is missing. Copy it again on your other device. The grades here haven't changed.</p>
      </Dialog>
    )
  }
  return (
    <Dialog title="Copy grades to this device?" onClose={onClose}>
      <p>From the link: {summary(incoming)}</p>
      <p>On this device: {summary(saved)}</p>
      <p>Copying replaces everything saved on this device, including deadlines and settings.</p>
      <div className="actions">
        <button type="button" className="primary" onClick={() => onReplace(incoming)}>
          Copy and replace
        </button>
        <button type="button" onClick={onClose}>
          Keep what's here
        </button>
      </div>
    </Dialog>
  )
}
