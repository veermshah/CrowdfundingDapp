'use client'

import { useCampaigns } from '@/lib/useCampaigns'
import { useEthPrice } from '@/lib/useEthPrice'
import { fmtEth, fmtUsd } from '@/lib/format'

export function StatsStrip() {
  const ethPrice = useEthPrice()
  const { campaigns } = useCampaigns()
  if (!campaigns || campaigns.length === 0) return null

  const raised = campaigns.reduce((sum, c) => sum + c.raised, 0n)
  const backers = campaigns.reduce((sum, c) => sum + c.backerCount, 0n)
  const usd = fmtUsd(raised, ethPrice)

  const stats = [
    { value: fmtEth(raised), label: usd ? `ETH raised (${usd})` : 'ETH raised' },
    { value: String(campaigns.length), label: campaigns.length === 1 ? 'campaign' : 'campaigns' },
    { value: String(backers), label: backers === 1n ? 'backer' : 'backers' },
  ]

  return (
    <dl className="flex flex-wrap gap-x-12 gap-y-4">
      {stats.map((s) => (
        <div key={s.label} className="flex flex-row-reverse items-baseline justify-end gap-2.5">
          <dt className="font-semibold">{s.label}</dt>
          <dd className="display text-4xl">{s.value}</dd>
        </div>
      ))}
    </dl>
  )
}
