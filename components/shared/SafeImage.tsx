'use client'

import Image, { ImageProps } from 'next/image'
import { useState } from 'react'
import { getValidImageUrl, PLACEHOLDER_IMAGE } from '@/lib/utils'

type SafeImageProps = Omit<ImageProps, 'src'> & {
  src: string | null | undefined
}

export function SafeImage({ src, alt, ...props }: SafeImageProps) {
  const validatedSrc = getValidImageUrl(src)
  const [imgSrc, setImgSrc] = useState(validatedSrc)
  const [hasErrored, setHasErrored] = useState(false)

  const handleError = () => {
    if (!hasErrored) {
      setHasErrored(true)
      setImgSrc(PLACEHOLDER_IMAGE)
    }
  }

  return (
    <Image
      {...props}
      src={imgSrc}
      alt={alt}
      onError={handleError}
    />
  )
}
