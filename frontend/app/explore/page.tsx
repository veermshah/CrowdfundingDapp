'use client'

import Link from 'next/link'
import { campaignState, isOpen, plural, type Campaign } from '@/lib/campaign'
import { useCampaigns } from '@/lib/useCampaigns'
import { useEthPrice } from '@/lib/useEthPrice'
import { Navbar } from '@/components/layout/Navbar'
import { Footer } from '@/components/layout/Footer'
import { CampaignCard, CardsLoading, NoCampaigns } from '@/components/ui/CampaignCard'

export default function ExplorePage() {
  const ethPrice = useEthPrice()
  const { campaigns, isLoading, failed } = useCampaigns()

  const group = (title: string, list: Campaign[]) =>
    list.length > 0 && (
      <section className="space-y-6">
        <h2 className="text-2xl sm:text-3xl">{title}</h2>
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {list.map((c) => (
            <CampaignCard key={c.id.toString()} campaign={c} ethPrice={ethPrice} />
          ))}
        </div>
      </section>
    )

  const all = campaigns ?? []
  const missed = all.filter((c) => campaignState(c) === 'missed')

  return (
    <div className="world-orange flex min-h-screen flex-col">
      <Navbar />
      <main className="flex-1">
        <div className="mx-auto max-w-7xl space-y-14 px-4 py-12 sm:px-8 sm:py-16">
          <div className="flex flex-wrap items-end justify-between gap-6">
            <div>
              <h1 className="text-4xl sm:text-6xl">Explore campaigns</h1>
              {campaigns && <p className="mt-3 text-lg">{plural(campaigns.length, 'campaign')} in the contract</p>}
            </div>
            <Link href="/create" className="btn">Create a campaign</Link>
          </div>

          {isLoading && <CardsLoading />}
          {!isLoading && all.length === 0 && <NoCampaigns failed={failed} />}
          {group('Open now', all.filter(isOpen))}
          {group('Goal met', all.filter((c) => !isOpen(c) && campaignState(c) === 'met'))}
        </div>

        {missed.length > 0 && (
          <div className="world-cobalt">
            <div className="mx-auto max-w-7xl px-4 py-14 sm:px-8 sm:py-16">
              {group('Goal missed, refunds open', missed)}
            </div>
          </div>
        )}
      </main>
      <Footer over={missed.length > 0 ? 'cobalt' : 'orange'} />
    </div>
  )
}
