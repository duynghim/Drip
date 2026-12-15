import { useState } from 'react'
import { signInWithGoogle } from '../../data/authService'

export function SignInPage() {
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function handleSignIn() {
    setBusy(true)
    setError(null)
    try {
      await signInWithGoogle()
    } catch (e) {
      console.error('Google sign-in failed', e)
      setError('Đăng nhập không thành công. Thử lại nhé.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="flex min-h-dvh flex-col items-center justify-center gap-8 bg-surface p-6">
      <div className="text-center">
        <div className="text-5xl">💧</div>
        <h1 className="mt-3 text-3xl font-bold text-brand-700">Drip</h1>
        <p className="mt-2 text-ink-soft">Mỗi ngày một ít, nhớ lâu hơn.</p>
      </div>
      <button
        type="button"
        onClick={handleSignIn}
        disabled={busy}
        className="w-full max-w-xs rounded-btn bg-brand-700 px-5 py-3.5 font-semibold text-white transition active:bg-brand-800 disabled:opacity-60"
      >
        {busy ? 'Đang mở Google…' : 'Đăng nhập với Google'}
      </button>
      {error && <p className="text-sm text-again">{error}</p>}
    </div>
  )
}
