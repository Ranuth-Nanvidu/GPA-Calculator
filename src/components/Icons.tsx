import type { ReactNode } from 'react'

const Icon = ({ children }: { children: ReactNode }) => (
  <svg className="icon" viewBox="0 0 24 24" aria-hidden="true">
    {children}
  </svg>
)

export const StarIcon = () => (
  <Icon>
    <path d="m12 3.2 2.7 5.6 6.1.8-4.5 4.3 1.1 6.1-5.4-3-5.4 3 1.1-6.1-4.5-4.3 6.1-.8Z" />
  </Icon>
)

export const CloseIcon = () => (
  <Icon>
    <path d="m6 6 12 12M18 6 6 18" />
  </Icon>
)

/** Squares filled in on squared paper until they make a tick. */
export const Mark = () => (
  <svg className="mark" viewBox="0 12 100 76" aria-hidden="true">
    <path d="M1 37H27V61H49V37H73V13H99V39H75V63H51V87H25V63H1Z" />
  </svg>
)
