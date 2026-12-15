import { createScheduler, type Scheduler } from '../domain/scheduler'

let instance: Promise<Scheduler> | null = null

/** ts-fsrs builds its scheduler asynchronously; build it once per app and share it. */
export function getScheduler(): Promise<Scheduler> {
  instance ??= createScheduler()
  return instance
}
