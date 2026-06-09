'use client'

import { useState } from 'react'
import Image from 'next/image'
import { PLACEHOLDER_IMAGE_URL } from '@/constants'
import { safeImageUrl } from '@/lib/utils'

type SafeImageProps = Omit<React.ComponentProps<typeof Image>, 'src'> & {
  /** Accepts any string — empty, broken, or valid. Falls back to placeholder on failure. */
  src: string
}

/**
 * Drop-in replacement for next/image that degrades gracefully when the event
 * image URL is missing, empty, points to an expired CDN link, or returns a
 * non-2xx response. The first render already uses the placeholder when the
 * URL is obviously invalid, and `onError` catches URLs that look valid but
 * fail to load (404, network error, signed-URL expiry, etc.).
 */
const SafeImage = ({ src, alt = '', ...props }: SafeImageProps) => {
  const initialSrc = safeImageUrl(src)
  const [imgSrc, setImgSrc] = useState(initialSrc)
  // Guard against an infinite loop: if even the placeholder somehow fails we
  // just stop retrying instead of re-setting state on every error event.
  const [fellBack, setFellBack] = useState(false)

  return (
    <Image
      {...props}
      src={imgSrc}
      alt={alt}
      onError={() => {
        if (!fellBack) {
          setFellBack(true)
          setImgSrc(PLACEHOLDER_IMAGE_URL)
        }
      }}
    />
  )
}

export default SafeImage
