import { SignInPage } from './auth/SignInPage'
import { useAuth } from './auth/useAuth'
import { DesktopShell } from './desktop/DesktopShell'
import { MobileShell } from './mobile/MobileShell'
import { useIsMobile } from './shared/useIsMobile'

export function AppShell() {
  const auth = useAuth()
  const isMobile = useIsMobile() // keep hooks above any early return

  if (auth.status === 'loading') {
    return <div className="flex min-h-dvh items-center justify-center text-4xl">💧</div>
  }
  if (auth.status === 'signedOut') return <SignInPage />

  return isMobile ? <MobileShell /> : <DesktopShell />
}
