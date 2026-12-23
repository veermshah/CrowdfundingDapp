import Link from 'next/link'
import { campaignState, isOpen, pct, plural, shortAddress, stateLabel, timeLeft, type Campaign } from '@/lib/campaign'
import { fmtEth, fmtUsd } from '@/lib/format'
import { Face } from './Mark'
import { TankLevel } from './Tank'

export function CampaignCard({ campaign, ethPrice }: { campaign: Campaign; ethPrice: number | null }) {
  const progress = pct(campaign.raised, campaign.goalAmount)
  const usd = fmtUsd(campaign.raised, ethPrice)
  const missed = campaignState(campaign) === 'missed'

  return (
    <Link
      href={`/campaign/${campaign.id}`}
      className={`${missed ? 'world-orange' : 'world-cobalt'} group flex h-full flex-col p-5 hover:outline-[6px] hover:outline-white sm:p-6`}
    >
      <div className="flex justify-between gap-3 text-[0.9375rem] font-semibold">
        <span>{campaign.category}</span>
        <span className="text-right">{stateLabel(campaign)}</span>
      </div>

      <h3 className="mt-4 text-2xl break-words">{campaign.title}</h3>
      <p className="mt-3 mb-6 line-clamp-3 break-words">{campaign.description}</p>

      <div className="mt-auto grid grid-cols-[auto_minmax(0,9.5rem)] items-end justify-between gap-3">
        <div className="whitespace-nowrap">
          <p className="display text-2xl">{fmtEth(campaign.raised)} ETH</p>
          <p className="mt-1">{progress}% of {fmtEth(campaign.goalAmount)} ETH</p>
          {usd && <p className="text-sm">{usd}</p>}
        </div>
        <TankLevel raised={campaign.raised} goal={campaign.goalAmount} empty={campaign.withdrawn} />
      </div>

      <div className="mt-5 flex items-end justify-between gap-3">
        <span className="flex min-w-0 items-center gap-2 text-sm">
          <Face name="house" size={24} happy={campaign.withdrawn} />
          <span className="font-mono text-xs">{shortAddress(campaign.creator)}</span>
        </span>
        <span className="text-right text-sm font-semibold">
          {plural(campaign.backerCount, 'backer')}
          {isOpen(campaign) && <span className="block">{timeLeft(campaign.deadline)}</span>}
        </span>
      </div>
    </Link>
  )
}

export function CardsLoading({ count = 3 }: { count?: number }) {
  return (
    <div role="status" aria-label="Loading campaigns" className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
      {Array.from({ length: count }, (_, i) => (
        <div key={i} className="loading h-80" />
      ))}
    </div>
  )
}

export function NoCampaigns({ failed }: { failed: boolean }) {
  return (
    <div className="world-cobalt flex flex-col items-start gap-6 p-6 sm:p-10">
      <h2 className="text-2xl sm:text-3xl">{failed ? 'The contract did not answer' : 'No campaigns yet'}</h2>
      {failed ? (
        <p>The Ethereum node this site reads from may be busy. Reload the page to try again.</p>
      ) : (
        <Link href="/create" className="btn">Create the first one</Link>
      )}
    </div>
  )
}
