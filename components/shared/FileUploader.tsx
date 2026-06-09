'use client'

import { useCallback, useEffect, useState, Dispatch, SetStateAction } from 'react'
import type { FileWithPath } from '@uploadthing/react'
import { useDropzone } from '@uploadthing/react/hooks'
import { generateClientDropzoneAccept } from 'uploadthing/client'

import { Button } from '@/components/ui/button'
import { PLACEHOLDER_IMAGE_URL } from '@/constants'
import { convertFileToUrl, safeImageUrl } from '@/lib/utils'

type FileUploaderProps = {
  onFieldChange: (url: string) => void
  imageUrl: string
  setFiles: Dispatch<SetStateAction<File[]>>
}

export function FileUploader({ imageUrl, onFieldChange, setFiles }: FileUploaderProps) {
  // Track whether the preview image failed to load so we can fall back to the
  // dropzone instead of showing a broken-icon rectangle.
  const [imgFailed, setImgFailed] = useState(false)

  // Reset the error flag whenever the underlying URL changes (e.g. the user
  // picks a new local file or the form resets after a server round-trip).
  useEffect(() => { setImgFailed(false) }, [imageUrl])

  const onDrop = useCallback((acceptedFiles: FileWithPath[]) => {
    setFiles(acceptedFiles)
    onFieldChange(convertFileToUrl(acceptedFiles[0]))
  }, [])

  const { getRootProps, getInputProps } = useDropzone({
    onDrop,
    accept: 'image/*' ? generateClientDropzoneAccept(['image/*']) : undefined,
  })

  // Only attempt to render the preview when imageUrl is a recognisable URL and
  // the <img> hasn't errored. This avoids a broken-icon flash for obviously
  // invalid strings (empty, whitespace, historical garbage).
  const showPreview = !!imageUrl && !imgFailed && safeImageUrl(imageUrl) !== PLACEHOLDER_IMAGE_URL

  return (
    <div
      {...getRootProps()}
      className="flex-center bg-dark-3 flex h-72 cursor-pointer flex-col overflow-hidden rounded-xl bg-grey-50">
      <input {...getInputProps()} className="cursor-pointer" />

      {showPreview ? (
        <div className="flex h-full w-full flex-1 justify-center ">
          <img
            src={imageUrl}
            alt="image"
            width={250}
            height={250}
            className="w-full object-cover object-center"
            onError={() => setImgFailed(true)}
          />
        </div>
      ) : (
        <div className="flex-center flex-col py-5 text-grey-500">
          <img src="/assets/icons/upload.svg" width={77} height={77} alt="file upload" />
          <h3 className="mb-2 mt-2">Drag photo here</h3>
          <p className="p-medium-12 mb-4">SVG, PNG, JPG</p>
          <Button type="button" className="rounded-full">
            Select from computer
          </Button>
        </div>
      )}
    </div>
  )
}
