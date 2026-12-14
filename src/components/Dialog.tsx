import { useEffect, useRef, type ReactNode } from 'react'
import { CloseIcon } from './Icons'

interface Props {
  title: string
  onClose: () => void
  children: ReactNode
}

export function Dialog({ title, onClose, children }: Props) {
  const ref = useRef<HTMLDialogElement>(null)
  const heading = useRef<HTMLHeadingElement>(null)

  useEffect(() => {
    const dialog = ref.current
    dialog?.showModal()
    heading.current?.focus()
    return () => dialog?.close()
  }, [])

  /** Plays the exit first. Escape skips it, because a key press should act at once. */
  const leave = () => {
    const dialog = ref.current
    if (!dialog || dialog.dataset.leaving) return
    dialog.dataset.leaving = 'true'
    const exits = dialog.getAnimations?.().map((animation) => animation.finished) ?? []
    void Promise.allSettled(exits).then(onClose)
  }

  return (
    <dialog
      ref={ref}
      aria-labelledby="dialog-title"
      onCancel={(event) => {
        // Choosing no file in a file picker also fires "cancel", which bubbles up to here.
        if (event.target !== ref.current) return
        event.preventDefault()
        onClose()
      }}
      onClick={(event) => event.target === ref.current && leave()}
    >
      <div className="dialog-body">
        <header>
          <h2 id="dialog-title" ref={heading} tabIndex={-1}>
            {title}
          </h2>
          <button type="button" className="quiet" onClick={leave}>
            <CloseIcon />
            Close
          </button>
        </header>
        {children}
      </div>
    </dialog>
  )
}
