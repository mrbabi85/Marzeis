import { Mark, Wordmark } from '@/components/brand/logo'

/**
 * First-visit intro. Pure CSS — it plays from the very first paint (before hydration) and removes
 * itself; the boot script in the root layout skips it for the rest of the session.
 */
export function Intro() {
  return (
    <div className="intro" aria-hidden>
      <div className="intro-logo flex flex-col items-center">
        <Mark drawable tone="ink" strokeWidth={40} className="h-28 w-auto md:h-36" />
        <div className="intro-word mt-6">
          <Wordmark tone="ink" className="h-8 w-auto md:h-10" />
        </div>
        <div className="intro-meta mt-10 flex items-center gap-4 text-silver-600">
          <span className="eyebrow">Bedding &amp; Parfums</span>
          <span className="relative h-px w-20 overflow-hidden bg-body/12 md:w-28">
            <span className="intro-bar absolute inset-0 bg-gradient-to-r from-plum-700 via-plum-500 to-plum-300" />
          </span>
          <span className="eyebrow tabular-nums">
            <span className="intro-count" />%
          </span>
        </div>
      </div>
    </div>
  )
}
