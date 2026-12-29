/** Reduce una foto para que quepa en localStorage (unos 60–120 KB). */
export async function shrinkImage(file: File, max = 720): Promise<string> {
  let bitmap: ImageBitmap
  try {
    bitmap = await createImageBitmap(file)
  } catch {
    throw new Error('No se puede leer esa imagen. Prueba con una foto JPG o PNG.')
  }
  const scale = Math.min(1, max / Math.max(bitmap.width, bitmap.height))
  const canvas = document.createElement('canvas')
  canvas.width = Math.max(1, Math.round(bitmap.width * scale))
  canvas.height = Math.max(1, Math.round(bitmap.height * scale))
  const ctx = canvas.getContext('2d')!
  ctx.fillStyle = '#fff'
  ctx.fillRect(0, 0, canvas.width, canvas.height)
  ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height)
  bitmap.close()
  return canvas.toDataURL('image/jpeg', 0.76)
}
/** Los navegadores reservan unos 5 millones de caracteres por sitio; se deja margen. */
export const STORAGE_LIMIT = 4_700_000
