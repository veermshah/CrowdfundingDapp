'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import { usePublicClient, useWatchContractEvent } from 'wagmi'
import { getAddress, parseAbiItem } from 'viem'
import { CROWDFUNDING_ABI, CROWDFUNDING_ADDRESS, CROWDFUNDING_FROM_BLOCK } from './contract'

const CONTRIBUTED_EVENT = parseAbiItem(
  'event Contributed(uint256 indexed campaignId, address indexed contributor, uint256 amount)'
)

const REFUNDED_EVENT = parseAbiItem(
  'event Refunded(uint256 indexed campaignId, address indexed contributor, uint256 amount)'
)

export type Backer = { address: string; amount: bigint }

type Log = {
  transactionHash: `0x${string}` | null
  logIndex: number | null
  args: { campaignId?: bigint; contributor?: `0x${string}`; amount?: bigint }
}

const logKey = (l: Log) => `${l.transactionHash}:${l.logIndex}`

function addLogs(totals: Map<string, bigint>, logs: readonly Log[]): Map<string, bigint> {
  const next = new Map(totals)
  for (const l of logs) {
    const addr = getAddress(l.args.contributor!)
    next.set(addr, (next.get(addr) ?? 0n) + l.args.amount!)
  }
  return next
}

const largestFirst = (totals: Map<string, bigint>): Backer[] =>
  [...totals].map(([address, amount]) => ({ address, amount })).sort((a, b) => (b.amount > a.amount ? 1 : -1))

/**
 * Who put money into a campaign and who has taken it back, read from the contract's events.
 * Pass undefined to wait for a campaign id.
 */
export function useBackers(campaignId: bigint | undefined, onChange?: () => void) {
  const publicClient = usePublicClient()
  const [backers, setBackers] = useState(new Map<string, bigint>())
  const [refunds, setRefunds] = useState(new Map<string, bigint>())
  const [status, setStatus] = useState<'loading' | 'ready' | 'failed'>('loading')
  // The live watcher can replay events the history query already returned, so count each log once.
  const seen = useRef(new Set<string>())

  const reload = useCallback(async () => {
    if (!publicClient || campaignId === undefined) return
    const range = {
      address: CROWDFUNDING_ADDRESS,
      args: { campaignId },
      fromBlock: CROWDFUNDING_FROM_BLOCK,
      toBlock: 'latest',
    } as const
    try {
      const [contributed, refunded] = await Promise.all([
        publicClient.getLogs({ ...range, event: CONTRIBUTED_EVENT }),
        publicClient.getLogs({ ...range, event: REFUNDED_EVENT }),
      ])
      seen.current = new Set(contributed.map(logKey))
      setBackers(addLogs(new Map(), contributed))
      setRefunds(addLogs(new Map(), refunded))
      setStatus('ready')
    } catch {
      setStatus('failed')
    }
  }, [publicClient, campaignId])

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- state is only set after the RPC answers
    reload()
  }, [reload])

  useWatchContractEvent({
    address: CROWDFUNDING_ADDRESS,
    abi: CROWDFUNDING_ABI,
    eventName: 'Contributed',
    enabled: campaignId !== undefined,
    onLogs(logs) {
      const fresh = logs.filter((l) => l.args.campaignId === campaignId && !seen.current.has(logKey(l)))
      if (fresh.length === 0) return
      for (const l of fresh) seen.current.add(logKey(l))
      setBackers((prev) => addLogs(prev, fresh))
      onChange?.()
    },
  })

  return { backers: largestFirst(backers), refunds: largestFirst(refunds), status, reload }
}
