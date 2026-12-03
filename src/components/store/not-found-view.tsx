import Link from 'next/link'
import { Mark } from '@/components/brand/logo'

export function NotFoundView() {
  return (
    <section className="flex min-h-svh items-center bg-pearl px-2.5 py-11 md:px-4 md:py-12">
      <div className="panel-silver frame-plum relative isolate w-full overflow-hidden rounded-[2rem] py-32 md:rounded-[2.75rem]">
        <div className="shell text-center">
          <Mark tone="ink" className="mx-auto h-20 w-auto animate-float" />
          <p className="eyebrow mt-10 text-plum-700">Error 404</p>
          <h1 className="font-display mt-6 text-[clamp(3rem,9vw,7.5rem)] leading-[0.9] tracking-[-0.03em]">
            <span className="text-chrome-dark">
              This page has <em>drifted</em> away.
            </span>
          </h1>
          <p className="mx-auto mt-6 max-w-md text-muted">Like a trace of scent at dawn. Let us guide you back to something beautiful.</p>
          <div className="mt-10 flex flex-wrap justify-center gap-3">
            <Link href="/" className="btn btn-gloss">
              <span>Return home</span>
            </Link>
            <Link href="/shop" className="btn btn-chrome">
              <span>Browse the collection</span>
            </Link>
          </div>
        </div>
      </div>
    </section>
  )
}
