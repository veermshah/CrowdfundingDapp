import { createPublicClient, http, parseAbiItem, type PublicClient } from 'viem'
import { sepolia } from 'viem/chains'
import { CROWDFUNDING_ADDRESS, CROWDFUNDING_FROM_BLOCK } from './contract'

const CONTRIBUTED_EVENT = parseAbiItem(
  'event Contributed(uint256 indexed campaignId, address indexed contributor, uint256 amount)'
)

export type Contribution = {
  campaignId: bigint
  contributor: `0x${string}`
  amount: bigint
  blockNumber: bigint
}

/** Allows event queries of up to 50,000 blocks. Most free nodes stop at 10,000 or fewer. */
const sepoliaLogs = createPublicClient({
  chain: sepolia,
  transport: http('https://ethereum-sepolia-rpc.publicnode.com'),
})

const PARALLEL = 6

async function scan(client: PublicClient, span: bigint, latest: bigint, total: bigint, campaignId?: bigint) {
  const found: Contribution[] = []
  let sum = 0n
  let from = CROWDFUNDING_FROM_BLOCK
  while (from <= latest && sum < total) {
    const starts = Array.from({ length: PARALLEL }, (_, i) => from + BigInt(i) * span).filter((b) => b <= latest)
    const pages = await Promise.all(
      starts.map((fromBlock) => {
        const end = fromBlock + span - 1n
        return client.getLogs({
          address: CROWDFUNDING_ADDRESS,
          event: CONTRIBUTED_EVENT,
          args: campaignId === undefined ? undefined : { campaignId },
          fromBlock,
          toBlock: end < latest ? end : latest,
          strict: true,
        })
      })
    )
    for (const l of pages.flat()) {
      found.push({ ...l.args, blockNumber: l.blockNumber })
      sum += l.args.amount
    }
    from += BigInt(PARALLEL) * span
  }
  // The contract says how much came in, so a short list means a node has not caught up yet.
  if (sum < total) throw new Error('Some contributions are missing')
  return found
}

/**
 * Contributions to one campaign, or to all of them, oldest first. Nodes limit how many blocks one query can
 * cover, so this reads forward in pages and stops once it has found the total the contract reports.
 */
export async function getContributions(client: PublicClient, total: bigint, campaignId?: bigint) {
  if (total === 0n) return []
  const latest = await client.getBlockNumber()
  if (client.chain?.id !== sepolia.id) return scan(client, latest + 1n, latest, total, campaignId)
  try {
    return await scan(sepoliaLogs, 50_000n, latest, total, campaignId)
  } catch {
    return scan(client, 10_000n, latest, total, campaignId)
  }
}
