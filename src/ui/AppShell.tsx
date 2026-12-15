import { Outlet, useMatch } from 'react-router'
import { DripMark } from './shared/DripMark'
import { PushRegistrar } from './auth/PushRegistrar'
import { SignInPage } from './auth/SignInPage'
import { useAuth } from './auth/useAuth'
import { DesktopShell } from './desktop/DesktopShell'
import { MobileShell } from './mobile/MobileShell'
import { Toaster } from './shared/Toaster'
import { useIsMobile } from './shared/useIsMobile'

export function AppShell() {
  const auth = useAuth()
  const isMobile = useIsMobile() // keep hooks above any early return
  const studying = useMatch('/study/:deckId') !== null

  if (auth.status === 'loading') {
    return <div role="status" aria-label="Đang tải" className="flex min-h-dvh items-center justify-center">
        <div className="animate-pulse motion-reduce:animate-none">
          <DripMark size={72} />
        </div>
      </div>
  }
  if (auth.status === 'signedOut') return <SignInPage />

  return (
    <>
      <PushRegistrar />
      <Toaster />
      {/* The study screen is immersive: no tab bar or sidebar */}
      {studying ? <Outlet /> : isMobile ? <MobileShell /> : <DesktopShell />}
    </>
  )
}
