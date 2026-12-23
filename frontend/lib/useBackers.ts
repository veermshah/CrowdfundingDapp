'use client'

import { keepPreviousData, useQuery } from '@tanstack/react-query'
import { usePublicClient, useReadContracts, useWatchContractEvent } from 'wagmi'
import { getAddress, type PublicClient } from 'viem'
import { campaignState, type Campaign } from './campaign'
import { CROWDFUNDING_ABI, CROWDFUNDING_ADDRESS } from './contract'
import { getContributions } from './contributions'

export type Backer = { address: `0x${string}`; amount: bigint }

/**
 * Who put money into a campaign, largest first, and who has taken it back.
 * Pass undefined while the campaign loads. onContributed runs when a new contribution is mined, and should
 * reread the campaign: the list reloads when its raised amount changes.
 */
export function useBackers(campaign: Campaign | undefined, onContributed?: () => void) {
  const client = usePublicClient() as PublicClient | undefined

  const list = useQuery({
    queryKey: ['backers', client?.chain?.id, String(campaign?.id), String(campaign?.raised)],
    enabled: !!client && !!campaign,
    placeholderData: keepPreviousData,
    staleTime: Infinity,
    queryFn: async (): Promise<Backer[]> => {
      const totals = new Map<`0x${string}`, bigint>()
      for (const c of await getContributions(client!, campaign!.raised, campaign!.id)) {
        const address = getAddress(c.contributor)
        totals.set(address, (totals.get(address) ?? 0n) + c.amount)
      }
      return [...totals]
        .map(([address, amount]) => ({ address, amount }))
        .sort((a, b) => (b.amount > a.amount ? 1 : -1))
    },
  })
  const backers = list.data ?? []

  // A refund sets the backer's balance to zero, so the contract itself says who has claimed one.
  const missed = !!campaign && campaignState(campaign) === 'missed'
  const balances = useReadContracts({
    contracts: backers.map((b) => ({
      address: CROWDFUNDING_ADDRESS,
      abi: CROWDFUNDING_ABI,
      functionName: 'getContribution' as const,
      args: [campaign?.id ?? 0n, b.address] as [bigint, `0x${string}`],
    })),
    query: { enabled: missed && backers.length > 0 },
  })
  const refunds = missed ? backers.filter((_, i) => balances.data?.[i]?.result === 0n) : []

  useWatchContractEvent({
    address: CROWDFUNDING_ADDRESS,
    abi: CROWDFUNDING_ABI,
    eventName: 'Contributed',
    enabled: !!campaign && !!onContributed,
    onLogs(logs) {
      if (logs.some((l) => l.args.campaignId === campaign?.id)) onContributed?.()
    },
  })

  const waiting = list.isPending || (missed && backers.length > 0 && balances.isPending)
  const status: 'loading' | 'ready' | 'failed' =
    list.isError || balances.isError ? 'failed' : waiting ? 'loading' : 'ready'

  return { backers, refunds, status, reload: balances.refetch }
}
