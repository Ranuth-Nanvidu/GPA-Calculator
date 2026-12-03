export function download(name: string, content: BlobPart, type: string) {
  const url = URL.createObjectURL(new Blob([content], { type }))
  const link = document.createElement('a')
  link.href = url
  link.download = name
  link.click()
  // Safari asks before it downloads, so the file has to stay available for a while.
  setTimeout(() => URL.revokeObjectURL(url), 60_000)
}
