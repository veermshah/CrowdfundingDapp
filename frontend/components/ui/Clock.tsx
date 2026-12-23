import { timeParts } from '@/lib/campaign'

/** Time left on a campaign, in a ring. */
export function Clock({ deadline, className = '' }: { deadline: bigint; className?: string }) {
  const t = timeParts(deadline)
  return (
    <div
      className={`grid size-24 shrink-0 place-content-center rounded-full border-[6px] border-ground bg-ink text-center outline-[6px] outline-ink sm:size-28 ${className}`}
    >
      {t ? (
        <>
          <span className="display text-3xl leading-none sm:text-4xl">{t.value}</span>
          <span className="display text-[1.1875rem] leading-tight">{t.unit === 'minutes' ? 'min' : t.unit}</span>
        </>
      ) : (
        <span className="display text-[1.1875rem]">Ended</span>
      )}
    </div>
  )
}
