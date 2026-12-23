'use client'

import Link from 'next/link'
import { useState, useEffect, useRef } from 'react'
import { useWatchContractEvent, usePublicClient } from 'wagmi'
import { parseAbiItem } from 'viem'
import { AreaChart, Area, XAxis, YAxis, Tooltip, ResponsiveContainer } from 'recharts'
import { CROWDFUNDING_ABI, CROWDFUNDING_ADDRESS, CROWDFUNDING_FROM_BLOCK } from '@/lib/contract'
import { fmtEth } from '@/lib/format'
import { useEthPrice } from '@/lib/useEthPrice'
import { plural, shortAddress } from '@/lib/campaign'
import { EthAmount } from '@/components/ui/EthAmount'
import { Face, markFor } from '@/components/ui/Mark'

type ContribEntry = {
  campaignId: bigint
  contributor: `0x${string}`
  amount: bigint
  timestamp: number // unix seconds
}

type ChartPoint = { ts: number; ethTotal: number }

const CONTRIBUTED_EVENT = parseAbiItem(
  'event Contributed(uint256 indexed campaignId, address indexed contributor, uint256 amount)'
)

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
  const publicClient = usePublicClient()
  const ethPrice = useEthPrice()
  const [entries, setEntries] = useState<ContribEntry[]>([])
  const [loading, setLoading] = useState(true)
  // The live watcher can replay events the history query already returned, so count each log once.
  const seenLogs = useRef(new Set<string>())
  const [historyFailed, setHistoryFailed] = useState(false)

  // Load historical events on mount
  useEffect(() => {
    if (!publicClient) return
    setLoading(true)
    setHistoryFailed(false)
    publicClient
      .getLogs({
        address: CROWDFUNDING_ADDRESS,
        event: CONTRIBUTED_EVENT,
        fromBlock: CROWDFUNDING_FROM_BLOCK,
        toBlock: 'latest',
      })
      .then(async (logs) => {
        // Fetch block timestamps in parallel
        const blocks = await Promise.all(
          logs.map((l) => publicClient.getBlock({ blockNumber: l.blockNumber! }))
        )
        const historical: ContribEntry[] = logs.map((l, i) => ({
          campaignId: l.args.campaignId!,
          contributor: l.args.contributor!,
          amount: l.args.amount!,
          timestamp: Number(blocks[i].timestamp),
        }))
        for (const l of logs) seenLogs.current.add(`${l.transactionHash}:${l.logIndex}`)
        setEntries(historical)
      })
      .catch(() => setHistoryFailed(true))
      .finally(() => setLoading(false))
  }, [publicClient])

  // Append live events as they arrive
  useWatchContractEvent({
    address: CROWDFUNDING_ADDRESS,
    abi: CROWDFUNDING_ABI,
    eventName: 'Contributed',
    onLogs(logs) {
      const now = Math.floor(Date.now() / 1000)
      const fresh = logs.filter((l) => !seenLogs.current.has(`${l.transactionHash}:${l.logIndex}`))
      if (fresh.length === 0) return
      for (const l of fresh) seenLogs.current.add(`${l.transactionHash}:${l.logIndex}`)
      const incoming: ContribEntry[] = fresh.map((l) => ({
        campaignId: l.args.campaignId!,
        contributor: l.args.contributor!,
        amount: l.args.amount!,
        timestamp: now,
      }))
      setEntries((prev) => [...prev, ...incoming])
    },
  })

  const chartData = buildChartData(entries)
  const { ticks, label } = axis(chartData)
  const recent = [...entries].sort((a, b) => b.timestamp - a.timestamp).slice(0, 8)
  const totalEth = entries.reduce((s, e) => s + e.amount, 0n)

  return (
    <section id="activity">
      <h1 className="text-4xl sm:text-6xl">Every contribution, live</h1>
      <p className="mt-3 text-lg">Read straight from the contract&apos;s events. New ones appear as blocks are mined.</p>

      <div className="mt-10 grid gap-6 lg:grid-cols-[1fr_400px]">
        <div className="world-cobalt flex min-w-0 flex-col p-5 sm:p-7">
          <p className="display text-4xl sm:text-5xl">{loading ? '…' : `${fmtEth(totalEth)} ETH`}</p>
          <p className="mt-2">contributed in {loading ? '…' : plural(entries.length, 'transaction')}</p>

          {loading && <div role="status" aria-label="Loading contributions" className="loading mt-6 h-72" />}

          {!loading && chartData.length === 0 && (
            <p className="mt-6 grid h-72 max-w-sm content-center">
              {historyFailed
                ? 'Could not load past contributions from the Ethereum node. New ones will still show up here.'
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
                    tick={{ fill: '#fff', fontSize: 13 }}
                    axisLine={{ stroke: 'var(--orange)', strokeWidth: 5 }}
                    tickLine={false}
                    tickMargin={8}
                    minTickGap={32}
                  />
                  <YAxis
                    tick={{ fill: '#fff', fontSize: 13 }}
                    axisLine={false}
                    tickLine={false}
                    width={44}
                  />
                  <Tooltip
                    contentStyle={{ background: '#fff', border: 0, borderRadius: 0, color: 'var(--deep)' }}
                    labelStyle={{ color: 'var(--deep)' }}
                    itemStyle={{ color: 'var(--deep)', fontWeight: 700 }}
                    labelFormatter={(ts) => new Date(Number(ts) * 1000).toLocaleString()}
                    formatter={(value) => [`${value} ETH`, 'Total so far']}
                  />
                  <Area
                    type="stepAfter"
                    dataKey="ethTotal"
                    stroke="var(--orange)"
                    strokeWidth={3}
                    fill="var(--orange)"
                    fillOpacity={1}
                    dot={false}
                    activeDot={{ r: 6, fill: '#fff', stroke: 'var(--orange)' }}
                  />
                </AreaChart>
              </ResponsiveContainer>
              </div>
            </div>
          )}
        </div>

        <div className="world-cobalt p-5 sm:p-7">
          <h2 className="text-2xl">Most recent</h2>

          {loading && <div className="loading mt-5 h-72" />}

          {!loading && recent.length === 0 && <p className="mt-5">Listening for contributions.</p>}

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
