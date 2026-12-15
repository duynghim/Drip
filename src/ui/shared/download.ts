/** Saves text as a file in the browser. */
export function downloadText(text: string, filename: string, mime = 'text/csv;charset=utf-8') {
  const url = URL.createObjectURL(new Blob([text], { type: mime }))
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  a.click()
  // Revoke later: some browsers start the download asynchronously
  setTimeout(() => URL.revokeObjectURL(url), 10_000)
}

/** File name safe on Windows/Android, keeps Vietnamese letters. */
export function safeFileName(name: string): string {
  return name.replace(/\p{Cc}+/gu, '').replace(/[\\/:*?"<>|]+/g, '-').trim() || 'deck'
}
