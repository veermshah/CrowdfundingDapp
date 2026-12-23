'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { useAccount, useWriteContract, useWaitForTransactionReceipt } from 'wagmi'
import { parseEther } from 'viem'
import { CROWDFUNDING_ABI, CROWDFUNDING_ADDRESS } from '@/lib/contract'
import { Navbar } from '@/components/layout/Navbar'
import { Footer } from '@/components/layout/Footer'
import { Face } from '@/components/ui/Mark'

const CATEGORIES = ['Environment', 'Health', 'Education', 'Technology', 'Community', 'Other']

export default function CreatePage() {
  const router = useRouter()
  const { isConnected } = useAccount()

  const [form, setForm] = useState({
    title: '',
    description: '',
    category: 'Environment',
    goalEth: '',
    durationHours: '',
  })
  const [formError, setFormError] = useState('')

  const { writeContract, data: txHash, isPending, error: writeError } = useWriteContract()

  const { isLoading: isConfirming, isSuccess } = useWaitForTransactionReceipt({ hash: txHash })

  useEffect(() => {
    if (isSuccess) router.push('/explore')
  }, [isSuccess, router])

  function handleChange(e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) {
    setForm((prev) => ({ ...prev, [e.target.name]: e.target.value }))
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setFormError('')

    if (!form.title.trim()) { setFormError('Title is required.'); return }
    if (!form.description.trim()) { setFormError('Description is required.'); return }

    const goal = parseFloat(form.goalEth)
    if (isNaN(goal) || goal <= 0) { setFormError('Goal must be a positive number.'); return }

    const hours = parseFloat(form.durationHours)
    if (isNaN(hours) || hours <= 0) { setFormError('Duration must be greater than 0.'); return }
    // use a decimal string for seconds to avoid BigInt/serialization issues with different wallets/providers
    const durationSeconds = String(Math.round(hours * 3600))

    writeContract({
      address: CROWDFUNDING_ADDRESS,
      abi: CROWDFUNDING_ABI,
      functionName: 'createCampaign',
      args: [
        form.title,
        form.description,
        form.category,
        parseEther(form.goalEth),
        // cast to satisfy wagmi/TypeScript typing while passing a decimal string at runtime
        durationSeconds as unknown as bigint,
      ],
    })
  }

  const isSubmitting = isPending || isConfirming

  const error = formError || writeError?.message.split('\n')[0]

  return (
    <div className="flex min-h-screen flex-col">
      <Navbar />
      <main className="mx-auto grid w-full max-w-7xl flex-1 gap-10 px-4 py-12 sm:px-8 sm:py-16 lg:grid-cols-[5fr_6fr] lg:gap-16">
        <div className="flex flex-col">
          <h1 className="text-4xl sm:text-6xl">Create a campaign</h1>
          <p className="mt-5 max-w-md text-lg">
            Your campaign is stored in the contract. Once it is live, nobody can change the goal or the deadline, including you.
          </p>
          <div className="mt-auto pt-10 max-lg:hidden">
            <div className="px-10">
              <Face name="house" size={210} />
            </div>
            <div className="slab px-10 py-4">
              <p className="display text-xl">Meet the goal and it all goes to you</p>
            </div>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="panel space-y-6 p-5 sm:p-8">
          {!isConnected && (
            <p className="border-l-8 border-ink pl-4 font-semibold">
              Connect your wallet with the button at the top before you launch.
            </p>
          )}

          <Field label="Title" name="title">
            <input
              id="title"
              name="title"
              value={form.title}
              onChange={handleChange}
              placeholder="Solar Rooftops for Schools"
              className="field"
            />
          </Field>

          <Field label="Description" name="description">
            <textarea
              id="description"
              name="description"
              value={form.description}
              onChange={handleChange}
              rows={5}
              placeholder="What the money is for and why it matters"
              className="field"
            />
          </Field>

          <Field label="Category" name="category">
            <select id="category" name="category" value={form.category} onChange={handleChange} className="field">
              {CATEGORIES.map((c) => (
                <option key={c} value={c}>{c}</option>
              ))}
            </select>
          </Field>

          <div className="grid grid-cols-2 gap-4">
            <Field label="Goal in ETH" name="goalEth">
              <input
                id="goalEth"
                name="goalEth"
                value={form.goalEth}
                onChange={handleChange}
                type="number"
                step="0.001"
                min="0.001"
                placeholder="10"
                className="field"
              />
            </Field>
            <Field label="Hours to run" name="durationHours">
              <input
                id="durationHours"
                name="durationHours"
                value={form.durationHours}
                onChange={handleChange}
                type="number"
                step="0.5"
                min="0.5"
                placeholder="24"
                className="field"
              />
            </Field>
          </div>

          {error && (
            <p role="alert" className="border-l-8 border-(--orange) bg-white p-4 font-semibold break-words">{error}</p>
          )}

          <button type="submit" disabled={!isConnected || isSubmitting} className="btn w-full">
            {isPending ? 'Confirm in your wallet' : isConfirming ? 'Waiting for the network' : 'Launch campaign'}
          </button>
        </form>
      </main>
      <Footer />
    </div>
  )
}

function Field({ label, name, children }: { label: string; name: string; children: React.ReactNode }) {
  return (
    <div>
      <label htmlFor={name} className="mb-2 block font-semibold">{label}</label>
      {children}
    </div>
  )
}
