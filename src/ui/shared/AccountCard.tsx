import { signOut } from '../../data/authService'
import { disablePush } from '../../native/push'
import { useUser } from '../auth/useAuth'

export function AccountCard() {
  const user = useUser()

  return (
    <div className="flex items-center gap-3 rounded-sheet bg-card/95 shadow-[var(--shadow-cloud)] p-4 ring-2 ring-line">
      {user.photoUrl ? (
        // Google avatars can 403 when a referrer is sent
        <img src={user.photoUrl} alt="" referrerPolicy="no-referrer" className="size-10 rounded-full" />
      ) : (
        <div className="size-10 rounded-full bg-brand-100" />
      )}
      <div className="min-w-0 flex-1">
        <p className="truncate font-medium">{user.name ?? 'You'}</p>
        <p className="truncate text-sm text-ink-soft">{user.email}</p>
      </div>
      <button
        type="button"
        onClick={() => void disablePush(user.uid).then(signOut)}
        className="inline-flex min-h-12 items-center rounded-2xl px-3 text-sm font-extrabold uppercase tracking-wide text-again hover:bg-again/10"
      >
        Sign out
      </button>
    </div>
  )
}
