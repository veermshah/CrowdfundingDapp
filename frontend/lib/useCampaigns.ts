'use client'

import { useReadContract, useReadContracts } from 'wagmi'
import { CROWDFUNDING_ABI, CROWDFUNDING_ADDRESS } from './contract'
import type { Campaign } from './campaign'

/** Every campaign in the contract, newest first. The query cache is shared, so sections can each call this. */
export function useCampaigns(): { campaigns: Campaign[] | undefined; isLoading: boolean; failed: boolean; refetch: () => void } {
  const count = useReadContract({
    address: CROWDFUNDING_ADDRESS,
    abi: CROWDFUNDING_ABI,
    functionName: 'campaignCount',
  })

  const ids = count.data ? Array.from({ length: Number(count.data) }, (_, i) => BigInt(i)) : []

  const list = useReadContracts({
    contracts: ids.map((id) => ({
      address: CROWDFUNDING_ADDRESS,
      abi: CROWDFUNDING_ABI,
      functionName: 'getCampaign' as const,
      args: [id] as [bigint],
    })),
    query: { enabled: ids.length > 0 },
  })

  const read = list.data?.map((r) => r.result).filter((c): c is NonNullable<typeof c> => c != null)
  const campaigns = count.data === 0n ? [] : read && [...read].reverse()

  return {
    campaigns: campaigns?.length === 0 && ids.length > 0 ? undefined : campaigns,
    refetch: () => {
      count.refetch()
      list.refetch()
    },
    isLoading: count.isLoading || list.isLoading,
    failed: count.isError || list.isError || (ids.length > 0 && read?.length === 0),
  }
}
