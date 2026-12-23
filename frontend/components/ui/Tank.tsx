'use client'

import { useEffect, useRef, useState } from 'react'
import type { Backer } from '@/lib/useBackers'
import { MARKS, markFor, type MarkName } from './Mark'

type Coin = { r: number; mark: MarkName; x: number; y: number; px: number; py: number; a: number; delay: number }

const MAX_COINS = 160
/** Share of a box that a settled pile of circles covers. */
const PACKING = 0.79
const GRAVITY = 0.42

/** The goal line sits at 74% of the tank, or lower when a campaign is so far over its goal that the pile needs the room. */
function goalHeight(height: number, raised: bigint, goal: bigint): number {
  const over = goal > 0n ? Number(raised) / Number(goal) : 0
  return height * Math.min(0.74, 0.9 / Math.max(over, 0.01))
}

/** Splits contributions into coins no bigger than a fourteenth of the goal. A coin's area is its ETH. */
function makeCoins(backers: Backer[], goal: bigint, width: number, goalPx: number): Coin[] {
  const coins: Coin[] = []
  const target = Number(goal)
  for (const b of backers) {
    let left = Number(b.amount) / target
    while (left > 1e-9 && coins.length < MAX_COINS) {
      const part = Math.min(left, 1 / 14)
      left -= part
      const r = Math.max(5, Math.sqrt((part * PACKING * width * goalPx) / Math.PI))
      coins.push({ r, mark: markFor(b.address), x: 0, y: 0, px: 0, py: 0, a: 0, delay: 0 })
    }
  }
  // Fixed scatter, so the same campaign always settles into the same pile.
  let seed = 7
  const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647
  return coins
    .map((c) => ({ c, order: rand() }))
    .sort((a, b) => a.order - b.order)
    .map(({ c }, i) => {
      c.x = c.px = c.r + rand() * Math.max(0, width - 2 * c.r)
      c.y = c.py = -c.r - 4
      c.a = rand() * 6.28
      c.delay = i * 5
      return c
    })
}

/** One fixed step. Returns the furthest any coin moved. */
function step(coins: Coin[], tick: number, width: number, height: number): number {
  const live = coins.filter((c) => c.delay <= tick)
  const from = live.map((c) => [c.x, c.y])
  for (const c of live) {
    const vx = (c.x - c.px) * 0.985
    const vy = (c.y - c.py) * 0.985
    c.px = c.x
    c.py = c.y
    // A shake that dies away, so coins slump into the gaps instead of balancing in columns.
    c.x += vx + Math.sin(tick / 11 + c.delay) * 0.22 * Math.max(0, 1 - tick / 700)
    c.y += vy + GRAVITY
  }
  for (let pass = 0; pass < 8; pass++) {
    for (let i = 0; i < live.length; i++) {
      const a = live[i]
      for (let j = i + 1; j < live.length; j++) {
        const b = live[j]
        const dx = b.x - a.x
        const dy = b.y - a.y
        const min = a.r + b.r
        const d2 = dx * dx + dy * dy
        if (d2 >= min * min) continue
        const d = Math.sqrt(d2) || 0.01
        const push = (min - d) / d
        const share = (b.r * b.r) / (a.r * a.r + b.r * b.r)
        a.x -= dx * push * share
        a.y -= dy * push * share
        b.x += dx * push * (1 - share)
        b.y += dy * push * (1 - share)
      }
      a.x = Math.min(width - a.r, Math.max(a.r, a.x))
      if (a.y > height - a.r) {
        a.y = height - a.r
      }
    }
  }
  let most = coins.length > live.length ? 1 : 0
  live.forEach((c, i) => {
    const dx = c.x - from[i][0]
    c.a += dx / c.r
    most = Math.max(most, Math.hypot(dx, c.y - from[i][1]))
    // A landed coin keeps no more speed than the fall gave it, so the pile comes to rest.
    const vx = c.x - c.px
    const vy = c.y - c.py
    const speed = Math.hypot(vx, vy)
    if (vy < 0 || speed < 0.6) {
      c.px = c.x - vx * 0.4
      c.py = c.y - vy * 0.4
    }
  })
  return most
}

type Props = {
  raised: bigint
  goal: bigint
  /** Contributions still inside the contract. Leave out if they could not be read, and the tank shows a level instead. */
  backers?: Backer[]
  empty?: boolean
  mirror?: boolean
  className?: string
  children?: React.ReactNode
}

/** The contract's balance for one campaign: every contribution as coins piling up towards the goal line. */
export function Tank({ raised, goal, backers, empty = false, mirror = false, className = '', children }: Props) {
  const box = useRef<HTMLDivElement>(null)
  const canvas = useRef<HTMLCanvasElement>(null)
  const played = useRef(false)
  const [size, setSize] = useState({ w: 0, h: 0 })

  useEffect(() => {
    const el = box.current
    if (!el) return
    const watch = new ResizeObserver(() => setSize({ w: el.clientWidth, h: el.clientHeight }))
    watch.observe(el)
    return () => watch.disconnect()
  }, [])

  const goalPx = goalHeight(size.h, raised, goal)
  // Backers arrive as a new array on every render, so compare what is in it.
  const contents = empty || !backers ? '' : backers.map((b) => `${b.address}:${b.amount}`).join()

  useEffect(() => {
    const el = canvas.current
    const ctx = el?.getContext('2d')
    if (!el || !ctx || size.w === 0) return
    const ratio = Math.min(window.devicePixelRatio || 1, 2)
    el.width = size.w * ratio
    el.height = size.h * ratio

    const list = contents
      ? contents.split(',').map((s): Backer => {
          const [address, amount] = s.split(':')
          return { address: address as `0x${string}`, amount: BigInt(amount) }
        })
      : []
    const coins = makeCoins(list, goal, size.w, goalPx)
    const style = getComputedStyle(el)
    const ink = style.getPropertyValue('--k').trim()
    const ground = style.getPropertyValue('--g').trim()
    const paths = Object.fromEntries(Object.entries(MARKS).map(([k, d]) => [k, new Path2D(d)]))

    const draw = () => {
      ctx.setTransform(ratio, 0, 0, ratio, 0, 0)
      ctx.clearRect(0, 0, size.w, size.h)
      if (mirror) ctx.transform(-1, 0, 0, 1, size.w, 0)
      for (const c of coins) {
        ctx.save()
        ctx.translate(c.x, c.y)
        ctx.beginPath()
        ctx.arc(0, 0, c.r, 0, Math.PI * 2)
        ctx.fillStyle = ground
        ctx.fill()
        ctx.beginPath()
        ctx.arc(0, 0, c.r - Math.min(1.5, c.r * 0.1), 0, Math.PI * 2)
        ctx.fillStyle = ink
        ctx.fill()
        ctx.rotate(c.a)
        ctx.scale(c.r * 0.52, c.r * 0.52)
        ctx.fillStyle = ground
        ctx.fill(paths[c.mark])
        ctx.restore()
      }
    }

    let tick = 0
    let still = 0
    const advance = () => {
      still = step(coins, tick++, size.w, size.h) < 0.05 ? still + 1 : 0
      return still < 20 && tick < 2400
    }

    const instant = played.current || window.matchMedia('(prefers-reduced-motion: reduce)').matches
    if (coins.length > 0) played.current = true
    if (instant || coins.length === 0) {
      if (coins.length > 0) while (advance());
      draw()
      return
    }

    let frame = 0
    let last = performance.now()
    let owed = 0
    const loop = (now: number) => {
      owed = Math.min(owed + (now - last) / 8, 12)
      last = now
      let going = true
      while (owed >= 1 && going) {
        owed -= 1
        going = advance()
      }
      draw()
      if (going) frame = requestAnimationFrame(loop)
    }
    frame = requestAnimationFrame(loop)
    return () => cancelAnimationFrame(frame)
  }, [contents, goal, goalPx, mirror, size.w, size.h])

  const share = goal > 0n ? Number(raised) / Number(goal) : 0

  return (
    <div className={`tank ${className}`}>
      <div ref={box} className="absolute inset-0 overflow-hidden">
        {!backers && !empty && <Fill height={goalPx * share} line={goalPx} />}
        <canvas ref={canvas} aria-hidden="true" className="absolute inset-0 h-full w-full" />
      </div>
      {size.h > 0 && <div className="tank-goal" style={{ bottom: goalPx }} />}
      {children}
    </div>
  )
}

/** A flat level. The goal line shows through it in the ground colour once the level is past it. */
function Fill({ height, line }: { height: number; line: number }) {
  return (
    <div className="tank-fill overflow-hidden border-b-[3px] border-ground" style={{ height }}>
      <div className="absolute inset-x-0 h-[5px] bg-ground" style={{ bottom: line - 5.5 }} />
    </div>
  )
}

/** The same tank at card size: only a level and the goal line. */
export function TankLevel({ raised, goal, empty = false }: { raised: bigint; goal: bigint; empty?: boolean }) {
  const share = goal > 0n ? Number(raised) / Number(goal) : 0
  const line = Math.min(0.74, 0.9 / Math.max(share, 0.01)) * 96
  return (
    <div aria-hidden="true" className="px-3">
      <div className="tank h-24 [--wall:7px]">
        <div className="tank-goal" style={{ bottom: line }} />
        {!empty && <Fill height={share * line} line={line} />}
      </div>
      <div className="h-3 bg-ink" />
    </div>
  )
}
