import { AccountCard } from '../shared/AccountCard'
import { BackupSection } from './BackupSection'
import { ReminderSection } from './ReminderSection'
import { SoundSection } from './SoundSection'
import { ThemeSection } from './ThemeSection'

export function SettingsPage() {
  return (
    <div className="mx-auto max-w-2xl space-y-4 p-5 pt-[max(1.25rem,env(safe-area-inset-top))]">
      <h1 className="text-3xl font-extrabold">Settings</h1>
      <AccountCard />
      <ThemeSection />
      <SoundSection />
      <ReminderSection />
      <BackupSection />
    </div>
  )
}
