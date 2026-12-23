'use client'

import Link from 'next/link'
import { keepPreviousData, useQuery } from '@tanstack/react-query'
import { useWatchContractEvent, usePublicClient } from 'wagmi'
import type { PublicClient } from 'viem'
import { AreaChart, Area, XAxis, YAxis, Tooltip, ResponsiveContainer } from 'recharts'
import { CROWDFUNDING_ABI, CROWDFUNDING_ADDRESS } from '@/lib/contract'
import { fmtEth } from '@/lib/format'
import { getContributions, type Contribution } from '@/lib/contributions'
import { useCampaigns } from '@/lib/useCampaigns'
import { useEthPrice } from '@/lib/useEthPrice'
import { plural, shortAddress } from '@/lib/campaign'
import { EthAmount } from '@/components/ui/EthAmount'
import { Face, markFor } from '@/components/ui/Mark'

type ContribEntry = Contribution & { timestamp: number } // unix seconds

type ChartPoint = { ts: number; ethTotal: number }

function timeAgo(ts: number): string {
  const secs = Math.floor(Date.now() / 1000) - ts
  if (secs < 60) return `${secs}s ago`
  if (secs < 3600) return `${Math.floor(secs / 60)}m ago`
  if (secs < 86400) return `${Math.floor(secs / 3600)}h ago`
  return `${plural(Math.floor(secs / 86400), 'day')} ago`
}

/** Running total over time, held flat up to now. */
function buildChartData(entries: ContribEntry[]): ChartPoint[] {
  if (entries.length === 0) return []
  let total = 0n
  const points = [...entries]
    .sort((a, b) => a.timestamp - b.timestamp)
    .map((e) => {
      total += e.amount
      return { ts: e.timestamp, ethTotal: parseFloat(fmtEth(total)) }
    })
  const last = points[points.length - 1]
  return [...points, { ts: Math.max(last.ts + 60, Math.floor(Date.now() / 1000)), ethTotal: last.ethTotal }]
}

/** Axis labels: clock times within a day, dates past that. */
function axis(points: ChartPoint[]): { ticks: number[]; label: (ts: number) => string } {
  const from = points[0]?.ts ?? 0
  const span = (points[points.length - 1]?.ts ?? 0) - from
  const label = (ts: number) =>
    span > 86400
      ? new Date(ts * 1000).toLocaleDateString([], { month: 'short', day: 'numeric' })
      : new Date(ts * 1000).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
  const ticks = Array.from({ length: 5 }, (_, i) => Math.round(from + (span * (i + 0.5)) / 5))
  return { ticks: ticks.filter((t, i) => i === 0 || label(t) !== label(ticks[i - 1])), label }
}

export function LiveActivity() {
  const publicClient = usePublicClient() as PublicClient | undefined
  const ethPrice = useEthPrice()
  const { campaigns, failed: campaignsFailed, refetch } = useCampaigns()
  const total = campaigns?.reduce((sum, c) => sum + c.raised, 0n)

  const history = useQuery({
    queryKey: ['contributions', publicClient?.chain?.id, String(total)],
    enabled: !!publicClient && total !== undefined,
    placeholderData: keepPreviousData,
    staleTime: Infinity,
    queryFn: async (): Promise<ContribEntry[]> => {
      const found = await getContributions(publicClient!, total!)
      const blocks = await Promise.all(found.map((c) => publicClient!.getBlock({ blockNumber: c.blockNumber })))
      return found.map((c, i) => ({ ...c, timestamp: Number(blocks[i].timestamp) }))
    },
  })
  const entries = history.data ?? []
  const historyFailed = campaignsFailed || history.isError
  const loading = history.isPending && !historyFailed

  // A new contribution changes the total raised, which reloads the list above.
  useWatchContractEvent({
    address: CROWDFUNDING_ADDRESS,
    abi: CROWDFUNDING_ABI,
    eventName: 'Contributed',
    onLogs: refetch,
  })

  const chartData = buildChartData(entries)
  const { ticks, label } = axis(chartData)
  const recent = [...entries].sort((a, b) => b.timestamp - a.timestamp).slice(0, 8)

  return (
    <section id="activity">
      <h1 className="text-4xl sm:text-6xl">Every contribution, live</h1>
      <p className="mt-3 text-lg">Read straight from the contract&apos;s events. New ones appear as blocks are mined.</p>

      <div className="mt-10 grid gap-6 lg:grid-cols-[1fr_400px]">
        <div className="panel flex min-w-0 flex-col p-5 sm:p-7">
          <p className="display text-4xl sm:text-5xl">{total === undefined ? '…' : `${fmtEth(total)} ETH`}</p>
          <p className="mt-2">contributed{!loading && !historyFailed && ` in ${plural(entries.length, 'transaction')}`}</p>

          {loading && <div role="status" aria-label="Loading contributions" className="loading mt-6 h-72" />}

          {!loading && chartData.length === 0 && (
            <p className="mt-6 grid h-72 max-w-sm content-center">
              {historyFailed
                ? 'Could not load the contributions from the Ethereum node. Reload the page to try again.'
                : 'No contributions yet. The chart starts with the first one.'}
            </p>
          )}

          {!loading && chartData.length > 0 && (
            <div className="relative mt-6 min-h-72 flex-1">
              <div className="absolute inset-0">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={chartData} margin={{ top: 8, right: 0, bottom: 0, left: 0 }}>
                  <XAxis
                    dataKey="ts"
                    type="number"
                    domain={['dataMin', 'dataMax']}
                    ticks={ticks}
                    tickFormatter={label}
                    tick={{ fill: 'var(--deep)', fontSize: 13 }}
                    axisLine={{ stroke: 'var(--deep)', strokeWidth: 2 }}
                    tickLine={false}
                    tickMargin={8}
                    minTickGap={32}
                  />
                  <YAxis
                    tick={{ fill: 'var(--deep)', fontSize: 13 }}
                    axisLine={false}
                    tickLine={false}
                    width={44}
                  />
                  <Tooltip
                    contentStyle={{ background: '#fff', border: '2px solid var(--deep)', borderRadius: 0, color: 'var(--deep)' }}
                    labelStyle={{ color: 'var(--deep)' }}
                    itemStyle={{ color: 'var(--deep)', fontWeight: 700 }}
                    labelFormatter={(ts) => new Date(Number(ts) * 1000).toLocaleString()}
                    formatter={(value) => [`${value} ETH`, 'Total so far']}
                  />
                  <Area
                    type="stepAfter"
                    dataKey="ethTotal"
                    stroke="var(--cobalt)"
                    strokeWidth={4}
                    fill="var(--cobalt)"
                    fillOpacity={0.12}
                    dot={false}
                    activeDot={{ r: 6, fill: '#fff', stroke: 'var(--cobalt)' }}
                  />
                </AreaChart>
              </ResponsiveContainer>
              </div>
            </div>
          )}
        </div>

        <div className="panel p-5 sm:p-7">
          <h2 className="text-2xl">Most recent</h2>

          {loading && <div className="loading mt-5 h-72" />}

          {!loading && recent.length === 0 && <p className="mt-5">{historyFailed ? 'Nothing to show.' : 'Listening for contributions.'}</p>}

          {!loading && recent.length > 0 && (
            <ul className="mt-5 space-y-4">
              {recent.map((entry, i) => (
                <li key={i} className="flex items-center gap-3">
                  <Face name={markFor(entry.contributor)} size={40} />
                  <div className="min-w-0 flex-1">
                    <p className="font-mono text-xs">{shortAddress(entry.contributor)}</p>
                    <p className="mt-0.5 text-sm">
                      <Link href={`/campaign/${entry.campaignId}`} className="link">
                        Campaign {entry.campaignId.toString()}
                      </Link>
                      , {timeAgo(entry.timestamp)}
                    </p>
                  </div>
                  <div className="text-right [&>span]:flex-col [&>span]:items-end">
                    <EthAmount wei={entry.amount} ethPrice={ethPrice} className="display text-[1.1875rem]" />
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </section>
  )
}
