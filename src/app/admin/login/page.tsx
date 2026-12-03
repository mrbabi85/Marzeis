import type { Metadata } from 'next'
import { redirect } from 'next/navigation'
import { LogoStacked, Mark } from '@/components/brand/logo'
import { LoginForm } from '@/components/admin/login-form'
import { SilkShader } from '@/components/store/silk-shader'
import { getCurrentUser } from '@/lib/auth'
import { signInProblems } from '@/lib/diagnostics'

export const metadata: Metadata = { title: 'Sign in' }
export const dynamic = 'force-dynamic'

type SearchParams = { searchParams: Promise<{ next?: string }> }

export default async function LoginPage({ searchParams }: SearchParams) {
  const [user, { next = '/admin' }, problems] = await Promise.all([getCurrentUser().catch(() => null), searchParams, signInProblems()])
  if (user && problems.length === 0) redirect('/admin')

  return (
    <div className="grid min-h-svh lg:grid-cols-[1.1fr_1fr]">
      <div className="relative hidden p-3 lg:block">
        <div className="panel-silver frame-plum relative h-full overflow-hidden rounded-[2.25rem]">
          <div className="absolute inset-0 bg-[radial-gradient(90%_70%_at_60%_35%,#ffffff_0%,#eceef2_55%,#d9dce3_100%)]" />
          <SilkShader tone="silver" className="absolute inset-0" />
          <div className="absolute inset-0 bg-[radial-gradient(85%_75%_at_0%_100%,rgba(244,245,248,0.94),rgba(244,245,248,0.5)_45%,transparent_72%)]" />
          <div className="relative flex h-full flex-col justify-between p-12">
            <LogoStacked tone="ink" className="h-24 w-auto self-start" />
            <div>
              <p className="font-display max-w-md text-4xl leading-tight">
                <span className="text-chrome-dark">
                  Every piece begins <em>here</em>.
                </span>
              </p>
              <p className="micro mt-5 text-silver-700">Marzeis Atelier Console — products, content, orders and team.</p>
            </div>
          </div>
        </div>
      </div>
      <div className="relative flex items-center justify-center px-6 py-16">
        <div className="pointer-events-none absolute top-1/3 left-1/2 size-80 -translate-x-1/2 rounded-full bg-plum-300/25 blur-[100px]" />
        <div className="relative w-full max-w-sm">
          <Mark tone="ink" className="h-14 w-auto lg:hidden" />
          <p className="eyebrow mt-8 text-plum-700">Staff access</p>
          <h1 className="font-display mt-4 text-5xl leading-none">Welcome back</h1>
          <p className="mt-3 text-sm text-silver-700">Sign in to manage the Marzeis atelier.</p>
          {problems.length > 0 && (
            <div role="alert" className="mt-8 rounded-2xl bg-amber-50 px-4 py-4 text-sm leading-relaxed text-amber-900 ring-1 ring-amber-200">
              <p className="font-medium">Sign-in won’t work until this is fixed:</p>
              <ul className="mt-2 list-disc space-y-1.5 pl-5">
                {problems.map((p) => (
                  <li key={p}>{p}</li>
                ))}
              </ul>
              <p className="mt-3 text-xs text-amber-800">
                Full status: <a href="/api/health" className="underline underline-offset-2">/api/health</a>
              </p>
            </div>
          )}
          <div className="mt-10">
            <LoginForm next={next} />
          </div>
          <p className="mt-10 text-xs leading-relaxed text-silver-600">
            Forgotten your password? Ask an administrator to reset it from the Team page, or run npm run admin:password from the project folder.
          </p>
        </div>
      </div>
    </div>
  )
}
