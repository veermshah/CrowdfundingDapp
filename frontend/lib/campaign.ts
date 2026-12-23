export type Campaign = {
  id: bigint
  creator: `0x${string}`
  title: string
  description: string
  category: string
  goalAmount: bigint
  deadline: bigint
  raised: bigint
  backerCount: bigint
  withdrawn: boolean
}

export type CampaignState = 'open' | 'met' | 'missed'

export function isOpen(c: Campaign): boolean {
  return BigInt(Math.floor(Date.now() / 1000)) < c.deadline
}

/** The same test the contract makes: at or over the goal pays the creator, under it after the deadline refunds. */
export function campaignState(c: Campaign): CampaignState {
  if (c.raised >= c.goalAmount) return 'met'
  return isOpen(c) ? 'open' : 'missed'
}

export function stateLabel(c: Campaign): string {
  if (c.withdrawn) return 'Paid out'
  const state = campaignState(c)
  if (state === 'missed') return 'Goal missed'
  if (state === 'met') return isOpen(c) ? 'Goal met, still open' : 'Goal met'
  return 'Open'
}

export function pct(raised: bigint, goal: bigint): number {
  return goal === 0n ? 0 : Number((raised * 100n) / goal)
}

/** Time to the deadline as a number and its unit, or null once it has passed. */
export function timeParts(deadline: bigint): { value: number; unit: string } | null {
  const secs = Number(deadline) - Math.floor(Date.now() / 1000)
  if (secs <= 0) return null
  const [value, unit] =
    secs >= 86400
      ? [Math.floor(secs / 86400), 'day']
      : secs >= 3600
        ? [Math.floor(secs / 3600), 'hour']
        : [Math.max(1, Math.floor(secs / 60)), 'minute']
  return { value, unit: value === 1 ? unit : `${unit}s` }
}

export function timeLeft(deadline: bigint): string {
  const t = timeParts(deadline)
  return t ? `${t.value} ${t.unit} left` : 'Ended'
}

export function shortAddress(address: string): string {
  return `${address.slice(0, 6)}…${address.slice(-4)}`
}

export function plural(n: number | bigint, word: string): string {
  return `${n} ${word}${Number(n) === 1 ? '' : 's'}`
}
