'use client'

import { createContext, useCallback, useContext, useState } from 'react'
import { IconCheck, IconClose } from '@/components/ui/icons'
import { cn } from '@/lib/utils'

type Toast = { title: string; description?: string; tone?: 'success' | 'error' | 'info' }
type Entry = Toast & { id: number }

const ToastContext = createContext<(toast: Toast) => void>(() => {})

export function ToastProvider({ children }: { children: React.ReactNode }) {
  const [toasts, setToasts] = useState<Entry[]>([])

  const push = useCallback((toast: Toast) => {
    const id = Date.now() + Math.random()
    setToasts((all) => [...all.slice(-3), { ...toast, id }])
    window.setTimeout(() => setToasts((all) => all.filter((t) => t.id !== id)), toast.tone === 'error' ? 7000 : 4200)
  }, [])

  return (
    <ToastContext.Provider value={push}>
      {children}
      <div className="pointer-events-none fixed right-4 bottom-4 z-[90] flex w-[min(24rem,calc(100vw-2rem))] flex-col gap-2" aria-live="polite">
        {toasts.map((t) => (
          <div
            key={t.id}
            className={cn(
              'panel-silver frame-plum pointer-events-auto flex animate-[fade-up_0.5s_var(--ease-expo)_both] items-start gap-3 rounded-2xl px-4 py-3.5 text-body',
              t.tone === 'error' && 'ring-1 ring-rose-300',
            )}
          >
            <span
              className={cn(
                'mt-0.5 grid size-6 shrink-0 place-items-center rounded-full',
                t.tone === 'error' ? 'bg-rose-100 text-rose-700' : 'bg-plum-100 text-plum-800',
              )}
            >
              {t.tone === 'error' ? <IconClose size={13} /> : <IconCheck size={13} />}
            </span>
            <div className="min-w-0">
              <p className="text-sm font-medium">{t.title}</p>
              {t.description && <p className="mt-0.5 text-xs text-silver-700">{t.description}</p>}
            </div>
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  )
}

export const useToast = () => useContext(ToastContext)
