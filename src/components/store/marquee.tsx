import { Mark } from '@/components/brand/logo'

export function Marquee({ items }: { items: string[] }) {
  if (!items.length) return null
  const row = (hidden: boolean) => (
    <div className="flex shrink-0 items-center" aria-hidden={hidden || undefined}>
      {items.map((text, i) => (
        <span key={i} className="flex items-center">
          <span className="font-display px-6 text-[clamp(2.4rem,6.4vw,5.8rem)] leading-[1.1] md:px-12">
            <em className="text-chrome-dark pr-[0.08em]">{text}</em>
          </span>
          <Mark tone="ink" className="h-9 w-auto opacity-80 md:h-14" />
        </span>
      ))}
    </div>
  )
  return (
    <section className="marquee surface-silver relative overflow-hidden py-10 md:py-16" aria-label="Signature materials and scents">
      <div className="rule-plum absolute inset-x-0 top-0" />
      <div className="marquee-track">
        {row(false)}
        {row(true)}
      </div>
      <div className="rule-plum absolute inset-x-0 bottom-0" />
      <div className="pointer-events-none absolute inset-y-0 left-0 w-24 bg-gradient-to-r from-[#eceef1] to-transparent md:w-48" />
      <div className="pointer-events-none absolute inset-y-0 right-0 w-24 bg-gradient-to-l from-[#eceef1] to-transparent md:w-48" />
    </section>
  )
}
