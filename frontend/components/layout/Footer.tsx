import Link from 'next/link'
import { CROWDFUNDING_ADDRESS } from '@/lib/contract'

export function Footer({ over = 'orange' }: { over?: 'orange' | 'cobalt' }) {
  return (
    <footer className={over === 'orange' ? 'world-cobalt' : 'world-orange'}>
      <div className="mx-auto flex w-full max-w-7xl flex-col justify-between gap-6 px-4 py-10 sm:flex-row sm:items-end sm:px-8">
        <div>
          <p className="display text-2xl">ChainFund</p>
          <p className="mt-1">All-or-nothing crowdfunding on the Ethereum Sepolia test network</p>
        </div>

        <nav aria-label="Footer" className="flex flex-wrap gap-x-6 gap-y-2 font-semibold">
          <Link href="/explore" className="link">Explore</Link>
          <Link href="/create" className="link">Create</Link>
          <a
            href={`https://sepolia.etherscan.io/address/${CROWDFUNDING_ADDRESS}`}
            target="_blank"
            rel="noopener noreferrer"
            className="link"
          >
            Contract on Etherscan
          </a>
        </nav>
      </div>
    </footer>
  )
}
