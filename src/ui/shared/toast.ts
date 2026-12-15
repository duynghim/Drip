// Tiny event bus so non-React code (push listeners) can show a message. <Toaster /> renders it.
const EVENT = 'drip:toast'

export function showToast(message: string): void {
  window.dispatchEvent(new CustomEvent<string>(EVENT, { detail: message }))
}

export function onToast(listener: (message: string) => void): () => void {
  const handler = (e: Event) => listener((e as CustomEvent<string>).detail)
  window.addEventListener(EVENT, handler)
  return () => window.removeEventListener(EVENT, handler)
}
