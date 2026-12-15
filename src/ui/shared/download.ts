import { isNative } from '../../native/platform'

/**
 * Hands a text file to the user. Browser: normal download. Android app: a WebView cannot download blob URLs,
 * so write the file to the app cache and open the system share sheet (save to Drive, send to Zalo, ...).
 */
export async function downloadText(text: string, filename: string, mime = 'text/csv;charset=utf-8'): Promise<void> {
  if (isNative) {
    const [{ Filesystem, Directory, Encoding }, { Share }] = await Promise.all([import('@capacitor/filesystem'), import('@capacitor/share')])
    const { uri } = await Filesystem.writeFile({ path: filename, data: text, directory: Directory.Cache, encoding: Encoding.UTF8 })
    await Share.share({ title: filename, url: uri, dialogTitle: 'Lưu hoặc gửi file' })
    return
  }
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
