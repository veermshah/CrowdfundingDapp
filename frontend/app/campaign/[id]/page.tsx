'use client'

import { use, useEffect, useState } from 'react'
import Link from 'next/link'
import { useReadContract, useWriteContract, useWaitForTransactionReceipt, useAccount } from 'wagmi'
import { parseEther, getAddress } from 'viem'
import { CROWDFUNDING_ABI, CROWDFUNDING_ADDRESS } from '@/lib/contract'
import { campaignState, isOpen, pct, plural, shortAddress, stateLabel } from '@/lib/campaign'
import { fmtEth, fmtUsd } from '@/lib/format'
import { useBackers, type Backer } from '@/lib/useBackers'
import { useEthPrice } from '@/lib/useEthPrice'
import { Clock } from '@/components/ui/Clock'
import { Face, markFor } from '@/components/ui/Mark'
import { Tank } from '@/components/ui/Tank'
import { Navbar } from '@/components/layout/Navbar'
import { Footer } from '@/components/layout/Footer'

type World = 'orange' | 'cobalt'

function Shell({ world = 'orange', children }: { world?: World; children: React.ReactNode }) {
  return (
    <div className={`${world === 'orange' ? 'world-orange' : 'world-cobalt'} flex min-h-screen flex-col`}>
      <Navbar over={world} />
      <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-8 sm:px-8 sm:py-12">{children}</main>
      <Footer over={world} />
    </div>
  )
}

function isMissing(e: Error): boolean {
  return e.message.includes('Campaign does not exist')
}

function NotFound({ failed = false }: { failed?: boolean }) {
  return (
    <Shell>
      <h1 className="text-4xl sm:text-6xl">{failed ? 'The contract did not answer' : 'Campaign not found'}</h1>
      {failed && (
        <p className="mt-4 text-lg">The Ethereum node this site reads from may be busy. Reload the page to try again.</p>
      )}
      <Link href="/explore" className="btn mt-8">Explore campaigns</Link>
    </Shell>
  )
}

const ROW = 12

/** Wallets as characters standing on a slab, each with its amount. */
function People({ list, you, happy, ethPrice }: { list: Backer[]; you?: string; happy?: boolean; ethPrice: number | null }) {
  const [all, setAll] = useState(false)
  const shown = all ? list : list.slice(0, ROW)
  return (
    <>
      <ul className="mt-6 grid grid-cols-2 gap-y-8 sm:grid-cols-3 lg:grid-cols-6">
        {shown.map(({ address, amount }) => {
          const usd = fmtUsd(amount, ethPrice)
          return (
            <li key={address} className="min-w-0 text-center">
              <div className="flex h-[73px] items-end justify-center">
                <Face name={markFor(address)} size={76} happy={happy} className="-mb-px" />
              </div>
              <div className="bg-ink px-2 pt-2 pb-3 text-white">
                <p className="display text-[1.1875rem]">{fmtEth(amount)} ETH</p>
              </div>
              {usd && <p className="mt-2 text-sm">{usd}</p>}
              <p className="mt-1 font-mono text-xs">{you === address ? 'You' : shortAddress(address)}</p>
            </li>
          )
        })}
      </ul>
      {list.length > ROW && (
        <button onClick={() => setAll(!all)} className="btn btn-line mt-6 !text-body">
          {all ? 'Show fewer' : `Show all ${list.length}`}
        </button>
      )}
    </>
  )
}

export default function CampaignPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params)
  return /^\d+$/.test(id) ? <CampaignView campaignId={BigInt(id)} /> : <NotFound />
}

function CampaignView({ campaignId }: { campaignId: bigint }) {
  const { address } = useAccount()
  const ethPrice = useEthPrice()

  const [ethInput, setEthInput] = useState('')
  const [inputError, setInputError] = useState('')

  const {
    data: campaign,
    isLoading,
    error: readError,
    refetch,
  } = useReadContract({
    address: CROWDFUNDING_ADDRESS,
    abi: CROWDFUNDING_ABI,
    functionName: 'getCampaign',
    args: [campaignId],
    // The contract saying there is no such campaign is an answer. Only retry when the node fails.
    query: { retry: (failures, e) => failures < 3 && !isMissing(e) },
  })

  const { data: myContribution, refetch: refetchMine } = useReadContract({
    address: CROWDFUNDING_ADDRESS,
    abi: CROWDFUNDING_ABI,
    functionName: 'getContribution',
    args: [campaignId, address ?? '0x0000000000000000000000000000000000000000'],
    query: { enabled: !!address },
  })

  const { backers, refunds, status, reload } = useBackers(campaignId, refetch)

  const {
    writeContract,
    data: txHash,
    isPending,
    error: writeError,
    reset: resetWrite,
  } = useWriteContract()

  const { isLoading: isConfirming, isSuccess } = useWaitForTransactionReceipt({ hash: txHash })

  // Once a transaction is mined, read everything it could have changed.
  useEffect(() => {
    if (!isSuccess) return
    refetch()
    refetchMine()
    reload()
    resetWrite()
  }, [isSuccess, refetch, refetchMine, reload, resetWrite])

  function handleContribute(e: React.FormEvent) {
    e.preventDefault()
    setInputError('')
    const val = parseFloat(ethInput)
    if (isNaN(val) || val <= 0) { setInputError('Enter a positive ETH amount.'); return }
    writeContract({
      address: CROWDFUNDING_ADDRESS,
      abi: CROWDFUNDING_ABI,
      functionName: 'contribute',
      args: [campaignId],
      value: parseEther(ethInput),
    })
  }

  function handleWithdraw() {
    writeContract({ address: CROWDFUNDING_ADDRESS, abi: CROWDFUNDING_ABI, functionName: 'withdrawFunds', args: [campaignId] })
  }

  function handleRefund() {
    writeContract({ address: CROWDFUNDING_ADDRESS, abi: CROWDFUNDING_ABI, functionName: 'refund', args: [campaignId] })
  }

  const isSubmitting = isPending || isConfirming

  if (isLoading) {
    return (
      <Shell>
        <div role="status" aria-label="Loading campaign" className="grid gap-10 lg:grid-cols-2">
          <div className="loading h-96" />
          <div className="loading h-96" />
        </div>
      </Shell>
    )
  }

  if (!campaign) return <NotFound failed={!!readError && !isMissing(readError)} />

  const open = isOpen(campaign)
  const state = campaignState(campaign)
  const goalMet = state === 'met'
  const missed = state === 'missed'
  const world: World = missed ? 'cobalt' : 'orange'
  const panel = missed ? 'world-orange' : 'world-cobalt'
  const you = address && getAddress(address)
  const isCreator = you === getAddress(campaign.creator)
  const canWithdraw = isCreator && goalMet && !campaign.withdrawn
  const canRefund = missed && myContribution !== undefined && myContribution > 0n

  // What is still in the contract: contributions, less any already refunded.
  const refunded = new Map(refunds.map((r) => [r.address, r.amount]))
  const inside = backers
    .map((b) => ({ ...b, amount: b.amount - (refunded.get(b.address) ?? 0n) }))
    .filter((b) => b.amount > 0n)
  const raisedUsd = fmtUsd(campaign.raised, ethPrice)
  const goalUsd = fmtUsd(campaign.goalAmount, ethPrice)

  return (
    <Shell world={world}>
      <Link href="/explore" className="link font-semibold">Back to explore</Link>

      <div className="mt-8 grid gap-12 lg:grid-cols-2 lg:gap-16">
        <div className="min-w-0">
          <p className="text-lg font-semibold">
            {campaign.category}, {stateLabel(campaign).toLowerCase()}
          </p>
          <h1 className="mt-2 text-4xl break-words sm:text-6xl">{campaign.title}</h1>
          <p className="mt-5 max-w-[60ch] text-lg leading-relaxed break-words whitespace-pre-line">{campaign.description}</p>

          <div className="mt-6 flex items-center gap-3">
            <Face name="house" size={52} happy={campaign.withdrawn} />
            <p>
              <span className="block text-sm">Created by{isCreator ? ' you' : ''}</span>
              <span className="font-mono text-sm">{shortAddress(campaign.creator)}</span>
            </p>
          </div>

          <div className="mt-8 space-y-6">
            {open && (
              <form onSubmit={handleContribute} className={`${panel} p-5 sm:p-7`}>
                <h2 className="text-2xl">Back this campaign</h2>
                <label htmlFor="amount" className="mt-4 mb-2 block font-semibold">Amount in ETH</label>
                <div className="flex flex-wrap gap-3">
                  <input
                    id="amount"
                    value={ethInput}
                    onChange={(e) => setEthInput(e.target.value)}
                    type="number"
                    step="any"
                    placeholder="0.01"
                    className="field flex-1 basis-40"
                  />
                  <button type="submit" disabled={isSubmitting || !address} className="btn grow">
                    {isPending ? 'Confirm in wallet' : isConfirming ? 'Confirming' : 'Contribute'}
                  </button>
                </div>
                <p className="mt-3 text-sm" role={inputError ? 'alert' : undefined}>
                  {inputError ||
                    (address
                      ? 'If the goal is missed, you can take it all back.'
                      : 'Connect your wallet to contribute.')}
                </p>
              </form>
            )}

            {canWithdraw && (
              <div className={`${panel} p-5 sm:p-7`}>
                <h2 className="text-2xl">You met the goal</h2>
                <p className="mt-3 mb-5">
                  Withdraw <strong>{fmtEth(campaign.raised)} ETH</strong>
                  {raisedUsd && ` (${raisedUsd})`} to your wallet.
                </p>
                <button onClick={handleWithdraw} disabled={isSubmitting} className="btn">
                  {isSubmitting ? 'Confirming' : 'Withdraw funds'}
                </button>
              </div>
            )}

            {canRefund && (
              <div className={`${panel} p-5 sm:p-7`}>
                <h2 className="text-2xl">Take your ETH back</h2>
                <p className="mt-3 mb-5">
                  This campaign ended short of its goal, so your <strong>{fmtEth(myContribution)} ETH</strong>
                  {fmtUsd(myContribution, ethPrice) && ` (${fmtUsd(myContribution, ethPrice)})`} is yours again.
                </p>
                <button onClick={handleRefund} disabled={isSubmitting} className="btn">
                  {isSubmitting ? 'Confirming' : 'Get refund'}
                </button>
              </div>
            )}

            {writeError && (
              <p role="alert" className={`${panel} p-4 font-semibold break-words`}>
                {writeError.message.split('\n')[0]}
              </p>
            )}
          </div>
        </div>

        <div className="min-w-0 lg:sticky lg:top-28 lg:self-start">
          <div className="flex items-start justify-between gap-4">
            <div>
              <p className="display text-[2.2rem] whitespace-nowrap sm:text-6xl xl:text-7xl">{fmtEth(campaign.raised)} ETH</p>
              <p className="mt-2 text-lg font-semibold">
                {pct(campaign.raised, campaign.goalAmount)}% of the {fmtEth(campaign.goalAmount)} ETH goal
              </p>
              {raisedUsd && <p>{raisedUsd} of {goalUsd}</p>}
            </div>
            <div className="p-1.5">
              <Clock deadline={campaign.deadline} />
            </div>
          </div>

          <div className="mt-6 px-3.5">
            <Tank
              raised={campaign.raised}
              goal={campaign.goalAmount}
              backers={status === 'ready' ? inside : undefined}
              empty={campaign.withdrawn}
              className="h-72 sm:h-96"
            >
              {campaign.withdrawn && (
                <div className="absolute inset-0 flex flex-col items-center justify-end gap-4">
                  <p className="display px-4 text-center text-2xl">Empty. The creator has been paid.</p>
                  <Face name="house" size={130} happy />
                </div>
              )}
              {missed && status === 'ready' && backers.length > 0 && inside.length === 0 && (
                <p className="display absolute inset-x-4 bottom-8 text-center text-2xl">
                  Empty. Every backer has their ETH back.
                </p>
              )}
            </Tank>
            <a
              href={`https://sepolia.etherscan.io/address/${CROWDFUNDING_ADDRESS}`}
              target="_blank"
              rel="noopener noreferrer"
              className="display block bg-ink pt-2 pb-3 text-center text-xl underline-offset-4 hover:underline"
            >
              Crowdfunding.sol
            </a>
          </div>
        </div>
      </div>

      <section className="mt-16">
        <h2 className="text-3xl sm:text-4xl">{plural(campaign.backerCount, 'backer')}</h2>
        {status === 'loading' && <div className="loading mt-6 h-32" />}
        {status === 'failed' && (
          <p className="mt-4 text-lg">The list could not be loaded from the Ethereum node. Reload the page to try again.</p>
        )}
        {status === 'ready' && backers.length === 0 && <p className="mt-4 text-lg">Nobody has contributed yet.</p>}
        {status === 'ready' && backers.length > 0 && <People list={backers} you={you} ethPrice={ethPrice} />}
      </section>

      {missed && status === 'ready' && (
        <section className="mt-16">
          <h2 className="text-3xl sm:text-4xl">{plural(refunds.length, 'refund')} claimed</h2>
          {refunds.length === 0 ? (
            <p className="mt-4 text-lg">Nobody has taken their ETH back yet.</p>
          ) : (
            <People list={refunds} you={you} happy ethPrice={ethPrice} />
          )}
        </section>
      )}
    </Shell>
  )
}
