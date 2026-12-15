import { signOut } from '../../data/authService'
import { disablePush } from '../../native/push'
import { useUser } from '../auth/useAuth'

export function AccountCard() {
  const user = useUser()

  return (
    <div className="flex items-center gap-3 rounded-card bg-card p-4">
      {user.photoUrl ? (
        // Google avatars can 403 when a referrer is sent
        <img src={user.photoUrl} alt="" referrerPolicy="no-referrer" className="size-10 rounded-full" />
      ) : (
        <div className="size-10 rounded-full bg-brand-100" />
      )}
      <div className="min-w-0 flex-1">
        <p className="truncate font-semibold">{user.name ?? 'Bạn'}</p>
        <p className="truncate text-sm text-ink-soft">{user.email}</p>
      </div>
      <button
        type="button"
        onClick={() => void disablePush(user.uid).then(signOut)}
        className="rounded-btn px-3 py-2 text-sm font-medium text-again hover:bg-again/10"
      >
        Đăng xuất
      </button>
    </div>
  )
}
