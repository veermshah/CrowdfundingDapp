import { fmtEth, fmtUsd } from '@/lib/format'

type Props = {
  wei: bigint
  ethPrice: number | null
  className?: string
  usdClassName?: string
  prefix?: string
}

/** An ETH amount with its dollar value beside it, once the price has loaded. */
export function EthAmount({ wei, ethPrice, className = '', usdClassName = 'text-sm', prefix = '' }: Props) {
  const usd = fmtUsd(wei, ethPrice)
  return (
    <span className="inline-flex flex-wrap items-baseline gap-x-2">
      <span className={`whitespace-nowrap ${className}`}>{`${prefix}${fmtEth(wei)} ETH`}</span>
      {usd && <span className={usdClassName}>{usd}</span>}
    </span>
  )
}
