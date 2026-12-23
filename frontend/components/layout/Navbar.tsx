'use client'

import { useEffect, useRef, useState } from 'react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { useAccount, useConnect, useDisconnect, useConnectors } from 'wagmi'
import { shortAddress } from '@/lib/campaign'

const LINKS = [
  { href: '/explore', label: 'Explore' },
  { href: '/how-it-works', label: 'How it works' },
  { href: '/activity', label: 'Activity' },
  { href: '/create', label: 'Create a campaign' },
]

type World = 'orange' | 'cobalt'

/** Always the other colour to the page under it. The home page is split, so its bar is too. */
export function Navbar({ over = 'orange' }: { over?: World | 'split' }) {
  const { address, isConnected } = useAccount()
  const { connect } = useConnect()
  const { disconnect } = useDisconnect()
  const connectors = useConnectors()
  const pathname = usePathname()
  const [open, setOpen] = useState(false)
  const dropdownRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    function onClickOutside(e: MouseEvent) {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setOpen(false)
      }
    }
    function onKey(e: KeyboardEvent) {
      if (e.key === 'Escape') setOpen(false)
    }
    document.addEventListener('mousedown', onClickOutside)
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('mousedown', onClickOutside)
      document.removeEventListener('keydown', onKey)
    }
  }, [])

  const left = over === 'cobalt' ? 'world-orange' : 'world-cobalt'
  const right = over === 'orange' ? 'world-cobalt' : 'world-orange'

  const links = (
    <nav aria-label="Main" className="flex gap-x-5 text-[0.9375rem] font-semibold whitespace-nowrap lg:gap-x-7 lg:text-base">
      {LINKS.map((l) => (
        <Link
          key={l.href}
          href={l.href}
          aria-current={pathname === l.href ? 'page' : undefined}
          className="py-2 underline-offset-8 decoration-[3px] hover:underline aria-[current=page]:underline"
        >
          {l.href === '/create' ? (
            <>
              Create<span className={over === 'split' ? 'hidden sm:inline xl:hidden' : 'hidden sm:inline'}> a campaign</span>
            </>
          ) : (
            l.label
          )}
        </Link>
      ))}
    </nav>
  )

  return (
    <header className="sticky top-0 z-50">
      <div className="flex">
        <div className={`${left} flex h-[72px] min-w-0 flex-1 items-center pl-4 sm:pl-8`}>
          <Link href="/" className="flex items-center gap-2.5">
            <span aria-hidden="true" className="display grid size-10 place-content-center rounded-full bg-ink text-base">
              CF
            </span>
            <span className="display text-xl sm:text-2xl">ChainFund</span>
          </Link>
          <div className={`ml-9 hidden ${over === 'split' ? 'xl:block' : 'lg:block'}`}>{links}</div>
        </div>

        <div
          className={`${right} flex h-[72px] items-center justify-end pr-4 sm:pr-8 ${over === 'split' ? 'w-1/2' : ''}`}
        >
          <div ref={dropdownRef} className="relative">
            <button
              onClick={() => setOpen((o) => !o)}
              aria-expanded={open}
              className="btn !min-h-11 !px-3.5 whitespace-nowrap sm:!px-5"
            >
              {isConnected && address ? (
                <>
                  <span className="sm:hidden">{address.slice(0, 6)}…</span>
                  <span className="max-sm:hidden">{shortAddress(address)}</span>
                </>
              ) : (
                <span>
                  Connect<span className="hidden xs:inline"> wallet</span>
                </span>
              )}
            </button>

            {open && (
              <div
                className={`${right === 'world-orange' ? 'world-cobalt' : 'world-orange'} absolute right-0 top-full z-50 mt-2 w-64 border-4 border-ink p-2 text-body`}
              >
                <p className="px-3 pt-2 pb-1 text-sm">{isConnected ? 'Switch wallet' : 'Choose a wallet'}</p>
                {connectors.map((connector) => (
                  <button
                    key={connector.id}
                    onClick={() => {
                      connect({ connector })
                      setOpen(false)
                    }}
                    className="block w-full cursor-pointer px-3 py-2.5 text-left font-semibold hover:bg-ink hover:text-white"
                  >
                    {connector.name}
                  </button>
                ))}
                {isConnected && (
                  <button
                    onClick={() => {
                      disconnect()
                      setOpen(false)
                    }}
                    className="mt-2 block w-full cursor-pointer border-t-4 border-ink px-3 pt-3 pb-2 text-left font-semibold underline underline-offset-4"
                  >
                    Disconnect
                  </button>
                )}
              </div>
            )}
          </div>
        </div>
      </div>

      <div
        className={`${left} flex justify-center overflow-x-auto px-4 pb-1.5 ${over === 'split' ? 'xl:hidden' : 'lg:hidden'}`}
      >
        {links}
      </div>
    </header>
  )
}
