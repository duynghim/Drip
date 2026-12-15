import { AccountCard } from './AccountCard'

export function DecksPage() {
  return <h2 className="p-6 text-2xl font-bold">Deck</h2>
}

export function StatsPage() {
  return (
    <div className="space-y-6 p-6">
      <h2 className="text-2xl font-bold">Thống kê</h2>
      <AccountCard />
    </div>
  )
}
