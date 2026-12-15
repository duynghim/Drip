import { DesktopShell } from './desktop/DesktopShell'
import { MobileShell } from './mobile/MobileShell'
import { useIsMobile } from './shared/useIsMobile'

export function AppShell() {
  return useIsMobile() ? <MobileShell /> : <DesktopShell />
}
