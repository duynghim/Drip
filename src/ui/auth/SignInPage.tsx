import { useState } from 'react'
import { signInWithGoogle } from '../../data/authService'
import { DripMark } from '../shared/DripMark'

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
      setError('Sign-in failed. Try again.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="flex min-h-dvh flex-col items-center justify-center gap-10 bg-surface p-6 pt-[max(1.5rem,env(safe-area-inset-top))] pb-[max(1.5rem,env(safe-area-inset-bottom))]">
      <div className="text-center">
        <div className="flex justify-center">
          <DripMark size={96} />
        </div>
        <h1 className="mt-5 text-4xl font-extrabold text-link">Drip</h1>
        <p className="mt-2 text-ink-soft">A little every day.</p>
      </div>
      <button
        type="button"
        onClick={handleSignIn}
        disabled={busy}
        className="btn-3d btn-3d-primary min-h-14 w-full max-w-xs rounded-2xl px-5 text-sm"
      >
        {busy ? 'Opening Google…' : 'Sign in with Google'}
      </button>
      {error && <p role="alert" className="text-sm text-again">{error}</p>}
    </div>
  )
}
