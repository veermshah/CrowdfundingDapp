'use client'

import Link from 'next/link'
import { isOpen, type Campaign } from '@/lib/campaign'
import { fmtEth } from '@/lib/format'
import { useBackers, type Backer } from '@/lib/useBackers'
import { useCampaigns } from '@/lib/useCampaigns'
import { Clock } from '../ui/Clock'
import { Face, MARKS, markFor, type MarkName } from '../ui/Mark'
import { Tank } from '../ui/Tank'

/** The featured campaign's largest backers, standing on a slab with what each put in. */
function Crowd({ backers, right }: { backers: Backer[]; right: boolean }) {
  const top = backers.slice(0, 5)
  const cast: { name: MarkName; amount?: bigint }[] =
    top.length > 0
      ? top.map((b) => ({ name: markFor(b.address), amount: b.amount }))
      : (Object.keys(MARKS) as MarkName[]).map((name) => ({ name }))
  return (
    <div className={`w-[86%] ${right ? 'ml-auto' : ''}`}>
      <div className={`flex items-end justify-around ${right ? 'flex-row-reverse' : ''}`}>
        {cast.map((c, i) => (
          <span key={i} className={i > 2 ? 'max-sm:hidden' : ''}>
            <Face name={c.name} size={72} className="max-sm:h-auto max-sm:w-11" />
          </span>
        ))}
      </div>
      <div className={`flex min-h-9 items-center justify-around slab pb-0.5 ${right ? 'flex-row-reverse' : ''}`}>
        {cast.map((c, i) => (
          <span key={i} className={`display w-[72px] text-center text-[1.1875rem] max-sm:w-11 ${i > 2 ? 'max-sm:hidden' : ''}`}>
            {c.amount !== undefined && fmtEth(c.amount)}
          </span>
        ))}
      </div>
    </div>
  )
}

type HalfProps = {
  side: 'left' | 'right'
  headline: React.ReactNode
  outcome: string
  action: React.ReactNode
  campaign?: Campaign
  backers: Backer[]
  known: boolean
}

function Half({ side, headline, outcome, action, campaign, backers, known }: HalfProps) {
  const right = side === 'right'
  const goal = campaign?.goalAmount ?? 1n
  const raised = campaign?.raised ?? 0n
  return (
    <div className={`${right ? 'accent-orange' : 'accent-cobalt'} min-w-0 overflow-hidden pt-8 sm:pt-10`}>
      <Crowd backers={backers} right={right} />

      <p
        className={`display mt-6 px-3 text-[clamp(1.3rem,6.5vw,2.6rem)] sm:px-5 lg:text-[clamp(2.4rem,3.9vw,4.1rem)] lg:whitespace-nowrap ${right ? 'text-left' : 'text-right'}`}
      >
        {headline}
      </p>

      <div className={`mt-6 flex items-end gap-6 px-4 sm:px-8 lg:mt-8 ${right ? 'lg:flex-row-reverse' : ''}`}>
        <div className={`hidden min-w-0 flex-1 pb-9 lg:block ${right ? 'text-right' : ''}`}>
          {campaign && (
            <>
              <p className="display text-6xl">{fmtEth(raised)}</p>
              <p className="display mt-1 text-2xl">of {fmtEth(goal)} ETH</p>
            </>
          )}
        </div>
        <div className="mx-auto w-full max-w-[460px] lg:w-[58%]">
          <Tank
            raised={raised}
            goal={goal}
            backers={known ? backers : campaign ? undefined : []}
            empty={campaign?.withdrawn}
            mirror={right}
            className="h-52 sm:h-64 lg:h-[clamp(240px,34vh,340px)] max-sm:[--wall:9px]"
          />
          <p className="display slab py-1.5 text-center text-[clamp(0.8rem,3.9vw,1.35rem)]">
            {campaign ? <span className="lg:hidden">{fmtEth(raised)} of {fmtEth(goal)} ETH</span> : null}
            <span className={campaign ? 'max-lg:hidden' : ''}>Crowdfunding.sol</span>
          </p>
        </div>
      </div>

      <div className={`flex flex-col gap-5 px-3 pt-8 pb-12 sm:px-8 ${right ? 'items-start lg:items-end lg:text-right' : 'items-end text-right lg:items-start lg:text-left'}`}>
        <h2 className="max-w-[15em] text-[clamp(1.1875rem,5vw,1.75rem)]">{outcome}</h2>
        {action}
      </div>
    </div>
  )
}

export function HeroSection() {
  const { campaigns, refetch } = useCampaigns()
  // Feature the newest campaign that is still open, or the newest one if all have ended.
  const featured = campaigns?.find(isOpen) ?? campaigns?.[0]
  const { backers, status } = useBackers(featured, refetch)
  const shared = { campaign: featured, backers, known: status === 'ready' }

  return (
    <section className="relative">
      <h1 className="sr-only">The contract holds the money: all-or-nothing crowdfunding on Ethereum</h1>
      <div className="grid grid-cols-2">
        <Half
          {...shared}
          side="left"
          headline={<>The <br className="lg:hidden" />contract</>}
          outcome="Goal met: the creator gets paid"
          action={<Link href="/explore" className="btn">Explore<span className="max-sm:hidden">&nbsp;campaigns</span></Link>}
        />
        <Half
          {...shared}
          side="right"
          headline={<>holds <br className="lg:hidden" />the money</>}
          outcome="Goal missed: every backer gets paid back"
          action={<Link href="/create" className="btn">Create<span className="max-sm:hidden">&nbsp;a campaign</span></Link>}
        />
      </div>

      {featured && (
        <>
          <div className="absolute top-7 left-1/2 -translate-x-1/2 max-lg:hidden">
            <SplitClock deadline={featured.deadline} />
          </div>
          <Link
            href={`/campaign/${featured.id}`}
            className="panel flex flex-wrap items-baseline justify-center gap-x-3 px-4 py-4 text-center hover:underline"
          >
            <span>Showing the live balance of</span>
            <span className="display text-xl">{featured.title}</span>
          </Link>
        </>
      )}
    </section>
  )
}

/** One clock across the seam, each half in its own side's colours. */
function SplitClock({ deadline }: { deadline: bigint }) {
  return (
    <div className="relative p-1.5">
      <div className="accent-cobalt rounded-full">
        <Clock deadline={deadline} />
      </div>
      <div aria-hidden="true" className="absolute inset-0 p-1.5 [clip-path:inset(-8px_-8px_-8px_50%)]">
        <div className="accent-orange rounded-full [--on:#fff]!">
          <Clock deadline={deadline} />
        </div>
      </div>
    </div>
  )
}
