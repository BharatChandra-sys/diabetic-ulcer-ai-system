export const MAX_UPLOAD_BYTES = 10 * 1024 * 1024
const MAX_EDGE = 1600

export function validateImage(file) {
  if (!file) return 'Choose a photo to continue.'
  if (!file.type.startsWith('image/')) return 'That file isn’t an image. Use a JPG, PNG, HEIC or WebP photo.'
  if (file.size > 25 * 1024 * 1024) return 'That photo is larger than 25 MB. Choose a smaller one.'
  return null
}

/**
 * Downscale large phone photos before upload: faster on mobile data and the
 * model works at a much lower resolution anyway. Falls back to the original.
 */
export async function prepareImage(file) {
  try {
    const bitmap = await createImageBitmap(file, { imageOrientation: 'from-image' })
    const scale = Math.min(1, MAX_EDGE / Math.max(bitmap.width, bitmap.height))
    if (scale === 1 && file.size <= 2 * 1024 * 1024 && file.type !== 'image/heic') {
      bitmap.close?.()
      return file
    }
    const canvas = document.createElement('canvas')
    canvas.width = Math.round(bitmap.width * scale)
    canvas.height = Math.round(bitmap.height * scale)
    canvas.getContext('2d').drawImage(bitmap, 0, 0, canvas.width, canvas.height)
    bitmap.close?.()
    const blob = await new Promise((resolve) => canvas.toBlob(resolve, 'image/jpeg', 0.9))
    if (!blob) return file
    const name = (file.name || 'scan').replace(/\.[^.]+$/, '') + '.jpg'
    return new File([blob], name, { type: 'image/jpeg' })
  } catch {
    return file
  }
}
