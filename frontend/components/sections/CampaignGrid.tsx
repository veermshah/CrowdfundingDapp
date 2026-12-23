'use client'

import Link from 'next/link'
import { isOpen } from '@/lib/campaign'
import { useCampaigns } from '@/lib/useCampaigns'
import { useEthPrice } from '@/lib/useEthPrice'
import { CampaignCard, CardsLoading, NoCampaigns } from '../ui/CampaignCard'

export function CampaignGrid() {
  const ethPrice = useEthPrice()
  const { campaigns, isLoading, failed } = useCampaigns()
  // Open campaigns first, newest first within each group.
  const shown = campaigns && [...campaigns.filter(isOpen), ...campaigns.filter((c) => !isOpen(c))].slice(0, 3)

  return (
    <section id="campaigns" className="space-y-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <h2 className="text-4xl sm:text-5xl">Latest campaigns</h2>
        {shown && shown.length > 0 && (
          <Link href="/explore" className="btn">Browse all</Link>
        )}
      </div>

      {isLoading && <CardsLoading />}
      {!isLoading && !shown?.length && <NoCampaigns failed={failed} />}
      {shown && shown.length > 0 && (
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {shown.map((c) => (
            <CampaignCard key={c.id.toString()} campaign={c} ethPrice={ethPrice} />
          ))}
        </div>
      )}
    </section>
  )
}
