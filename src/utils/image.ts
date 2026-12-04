import type { SyntheticEvent } from 'react'

/** Hide an image whose URL no longer loads, leaving its neutral placeholder box. */
export function hideBroken(event: SyntheticEvent<HTMLImageElement>) {
  event.currentTarget.style.visibility = 'hidden'
}
