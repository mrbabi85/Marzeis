'use client'

import { useMemo, useState } from 'react'
import { formatMoney } from '@/lib/utils'

type Day = { day: string; revenue: number; orders: number }

const W = 760
const H = 240
const PAD = { top: 14, right: 8, bottom: 28, left: 60 }
const PLOT_W = W - PAD.left - PAD.right
const PLOT_H = H - PAD.top - PAD.bottom

/** Rounds up to a clean axis maximum (1, 2, 2.5, 5 × 10ⁿ). */
function niceMax(v: number) {
  if (v <= 0) return 1
  const exp = Math.pow(10, Math.floor(Math.log10(v)))
  const f = v / exp
  const step = f <= 1 ? 1 : f <= 2 ? 2 : f <= 2.5 ? 2.5 : f <= 5 ? 5 : 10
  return step * exp
}

const dayLabel = (iso: string) => new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short', timeZone: 'UTC' }).format(new Date(`${iso}T00:00:00Z`))

/**
 * Daily revenue — a single series, so no legend: the card title names it.
 * Columns (≤18px, 4px rounded caps, square at the baseline), hairline grid, one hover tooltip per column,
 * keyboard-focusable hit targets, and a table view for every value.
 */
export function RevenueChart({ data, currency }: { data: Day[]; currency: string }) {
  const [active, setActive] = useState<number | null>(null)
  const compact = useMemo(
    () => new Intl.NumberFormat(currency === 'NGN' ? 'en-NG' : 'en-US', { style: 'currency', currency, notation: 'compact', maximumFractionDigits: 1 }),
    [currency],
  )
  const max = niceMax(Math.max(0, ...data.map((d) => d.revenue)))
  const ticks = [0, 0.25, 0.5, 0.75, 1].map((t) => t * max)
  const band = PLOT_W / Math.max(1, data.length)
  const barW = Math.min(18, Math.max(3, band - 2))
  const empty = data.every((d) => d.revenue === 0)
  const y = (v: number) => PAD.top + PLOT_H - (v / max) * PLOT_H

  const bar = (i: number, v: number) => {
    const x = PAD.left + i * band + (band - barW) / 2
    const top = y(v)
    const base = PAD.top + PLOT_H
    const h = base - top
    if (h <= 0) return ''
    const r = Math.min(4, h, barW / 2)
    return `M${x},${base}V${top + r}Q${x},${top} ${x + r},${top}H${x + barW - r}Q${x + barW},${top} ${x + barW},${top + r}V${base}Z`
  }

  const current = active !== null ? data[active] : null

  return (
    <div>
      <div className="relative">
        <svg viewBox={`0 0 ${W} ${H}`} className="block h-auto w-full overflow-visible" role="img" aria-label={`Daily revenue for the last ${data.length} days`}>
          {ticks.map((t) => (
            <g key={t}>
              <line x1={PAD.left} x2={W - PAD.right} y1={y(t)} y2={y(t)} stroke={t === 0 ? 'rgba(23,18,31,0.18)' : 'rgba(23,18,31,0.07)'} strokeWidth={1} />
              <text x={PAD.left - 10} y={y(t)} dy="0.32em" textAnchor="end" className="fill-silver-600 text-[10px] tabular-nums">
                {compact.format(t / 100)}
              </text>
            </g>
          ))}
          {data.map((d, i) => (
            <path key={d.day} d={bar(i, d.revenue)} fill={active === i ? '#4a36c0' : '#6655dc'} className="transition-[fill] duration-150" />
          ))}
          {data.map((d, i) =>
            (i % 7 === 0 && i <= data.length - 4) || i === data.length - 1 ? (
              <text key={`l-${d.day}`} x={PAD.left + i * band + band / 2} y={H - 8} textAnchor="middle" className="fill-silver-600 text-[10px]">
                {dayLabel(d.day)}
              </text>
            ) : null,
          )}
          {data.map((d, i) => (
            <rect
              key={`hit-${d.day}`}
              x={PAD.left + i * band}
              y={PAD.top}
              width={band}
              height={PLOT_H}
              fill="transparent"
              tabIndex={0}
              role="img"
              aria-label={`${dayLabel(d.day)}: ${formatMoney(d.revenue, currency)}, ${d.orders} order${d.orders === 1 ? '' : 's'}`}
              onPointerEnter={() => setActive(i)}
              onPointerLeave={() => setActive((a) => (a === i ? null : a))}
              onFocus={() => setActive(i)}
              onBlur={() => setActive(null)}
              className="cursor-default outline-none"
            />
          ))}
        </svg>
        {current && active !== null && (
          <div
            className="glass-silver pointer-events-none absolute top-0 z-10 -translate-x-1/2 rounded-xl px-3 py-2 text-left whitespace-nowrap"
            style={{ left: `${((PAD.left + active * band + band / 2) / W) * 100}%` }}
          >
            <p className="text-sm font-semibold text-body">{formatMoney(current.revenue, currency)}</p>
            <p className="text-[0.7rem] text-silver-700">
              {dayLabel(current.day)} · {current.orders} order{current.orders === 1 ? '' : 's'}
            </p>
          </div>
        )}
        {empty && (
          <div className="absolute inset-0 grid place-items-center">
            <p className="rounded-full bg-white/85 px-4 py-2 text-xs text-silver-700 ring-1 ring-body/10">No paid orders in this period yet</p>
          </div>
        )}
      </div>
      <details className="mt-3 text-xs text-silver-600">
        <summary className="cursor-pointer select-none hover:text-silver-800">View as table</summary>
        <div className="mt-3 max-h-64 overflow-y-auto">
          <table className="a-table">
            <thead>
              <tr>
                <th>Day</th>
                <th className="text-right">Orders</th>
                <th className="text-right">Revenue</th>
              </tr>
            </thead>
            <tbody>
              {[...data].reverse().map((d) => (
                <tr key={d.day}>
                  <td>{dayLabel(d.day)}</td>
                  <td className="text-right tabular-nums">{d.orders}</td>
                  <td className="text-right tabular-nums">{formatMoney(d.revenue, currency)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </details>
    </div>
  )
}
