/** Each wallet address gets one of five marks, so a backer looks the same in the list and in the tank. */
export const MARKS = {
  triangle: 'M0-1 .92.62-.92.62Z',
  square: 'M-.76-.76H.76V.76H-.76Z',
  plus: 'M-.33-.92H.33V-.33H.92V.33H.33V.92H-.33V.33H-.92V-.33H-.33Z',
  dome: 'M-.98.42A.98.98 0 0 1 .98.42Z',
  diamond: 'M0-1 .86 0 0 1-.86 0Z',
} as const

const HOUSE = 'M0-1 .95-.22H.74V.86H-.74V-.22H-.95Z'

export type MarkName = keyof typeof MARKS

const NAMES = Object.keys(MARKS) as MarkName[]

export function markFor(address: string): MarkName {
  let h = 0
  for (const ch of address.toLowerCase()) h = (h * 31 + ch.charCodeAt(0)) >>> 0
  return NAMES[h % NAMES.length]
}

/** Where each body stands and where its eyes go, in the mark's own units. */
const BODY: Record<MarkName | 'house', { foot: number; eyes: number }> = {
  triangle: { foot: 0.62, eyes: 0.28 },
  square: { foot: 0.76, eyes: -0.16 },
  plus: { foot: 0.92, eyes: -0.05 },
  dome: { foot: 0.42, eyes: 0.05 },
  diamond: { foot: 0.8, eyes: -0.02 },
  house: { foot: 0.86, eyes: 0.2 },
}

type FaceProps = { name: MarkName | 'house'; size?: number; happy?: boolean; className?: string }

/** A character standing on whatever is below it. Decorative: the name or address is always in text next to it. */
export function Face({ name, size = 64, happy = false, className = '' }: FaceProps) {
  const { foot, eyes } = BODY[name]
  const height = foot + 1
  const delay = `${-NAMES.indexOf(name as MarkName) * 1.1 - 0.7}s`
  return (
    <svg
      aria-hidden="true"
      viewBox={`-1 -1 2 ${height}`}
      width={size}
      height={(size * height) / 2}
      className={`block shrink-0 ${className}`}
    >
      <path d={name === 'house' ? HOUSE : MARKS[name]} fill="var(--k)" />
      {[-0.2, 0.2].map((x) =>
        happy ? (
          <path
            key={x}
            d={`M${x - 0.11} ${eyes + 0.05}a.11.11 0 0 1 .22 0`}
            fill="none"
            stroke="var(--g)"
            strokeWidth=".075"
          />
        ) : (
          <circle key={x} className="face-eye" style={{ animationDelay: delay }} cx={x} cy={eyes} r=".11" fill="var(--g)" />
        )
      )}
    </svg>
  )
}
