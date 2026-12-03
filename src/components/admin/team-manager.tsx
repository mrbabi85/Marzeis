'use client'

import { useState, useTransition } from 'react'
import { useRouter } from 'next/navigation'
import { createMember, removeMember, resetMemberPassword, updateMember } from '@/app/admin/actions/team'
import { Segmented } from '@/components/admin/controls'
import { useToast } from '@/components/admin/toast'
import { Badge, Card, Field, Initials } from '@/components/admin/ui'
import { IconCopy, IconPlus, IconRefresh, IconTrash } from '@/components/ui/icons'
import { formatDateTime } from '@/lib/utils'

type Member = { id: string; name: string; email: string; role: 'admin' | 'staff'; active: boolean; lastLoginAt: string | null }

function generatePassword() {
  const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789'
  const bytes = crypto.getRandomValues(new Uint8Array(14))
  return `Mz-${Array.from(bytes, (b) => alphabet[b % alphabet.length]).join('')}`
}

export function TeamManager({ members, currentUserId }: { members: Member[]; currentUserId: string }) {
  const router = useRouter()
  const toast = useToast()
  const [pending, start] = useTransition()
  const [adding, setAdding] = useState(false)
  const [form, setForm] = useState({ name: '', email: '', role: 'staff' as 'admin' | 'staff', password: generatePassword() })
  const [revealed, setRevealed] = useState<{ name: string; email: string; password: string } | null>(null)

  const run = (fn: () => Promise<{ ok: boolean; error?: string; message?: string }>, after?: () => void) =>
    start(async () => {
      const res = await fn()
      if (!res.ok) return toast({ title: res.error ?? 'Something went wrong', tone: 'error' })
      toast({ title: res.message ?? 'Done' })
      after?.()
      router.refresh()
    })

  const copy = async (text: string) => {
    try {
      await navigator.clipboard.writeText(text)
      toast({ title: 'Copied to clipboard' })
    } catch {
      toast({ title: 'Copy failed — select the text manually', tone: 'error' })
    }
  }

  return (
    <div className="space-y-6">
      {revealed && (
        <div className="a-card border-plum-300/70 p-5">
          <p className="text-sm">
            Share these sign-in details with <strong>{revealed.name}</strong> privately. The password won’t be shown again.
          </p>
          <div className="mt-3 flex flex-wrap items-center gap-3 rounded-xl bg-body/[0.04] px-4 py-3 font-mono text-sm">
            <span>/admin/login</span>
            <span className="text-silver-600">·</span>
            <span>{revealed.email}</span>
            <span className="text-silver-600">·</span>
            <span>{revealed.password}</span>
            <button type="button" onClick={() => copy(`${window.location.origin}/admin/login\nEmail: ${revealed.email}\nPassword: ${revealed.password}`)} className="ml-auto grid size-8 place-items-center rounded-lg hover:bg-body/[0.08]" aria-label="Copy details">
              <IconCopy size={15} />
            </button>
          </div>
          <button type="button" onClick={() => setRevealed(null)} className="mt-3 text-xs text-silver-700 hover:text-body">
            Done
          </button>
        </div>
      )}

      {adding ? (
        <Card title="Add a team member">
          <div className="grid gap-4 md:grid-cols-2">
            <Field label="Full name">
              <input className="a-input" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
            </Field>
            <Field label="Email">
              <input className="a-input" type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
            </Field>
            <div>
              <span className="a-label">Role</span>
              <Segmented value={form.role} onChange={(role) => setForm({ ...form, role })} options={[{ value: 'staff', label: 'Staff' }, { value: 'admin', label: 'Administrator' }]} />
            </div>
            <Field label="Temporary password" hint="They can change it from their Account page.">
              <span className="flex gap-2">
                <input className="a-input font-mono text-[0.82rem]" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} />
                <button type="button" onClick={() => setForm({ ...form, password: generatePassword() })} className="grid size-[2.85rem] shrink-0 place-items-center rounded-[0.85rem] bg-body/[0.045] hover:bg-body/[0.08]" aria-label="Generate password">
                  <IconRefresh size={16} />
                </button>
              </span>
            </Field>
          </div>
          <div className="mt-5 flex gap-2">
            <button
              type="button"
              disabled={pending}
              onClick={() =>
                run(
                  () => createMember(form),
                  () => {
                    setRevealed({ name: form.name, email: form.email.trim().toLowerCase(), password: form.password })
                    setForm({ name: '', email: '', role: 'staff', password: generatePassword() })
                    setAdding(false)
                  },
                )
              }
              className="btn btn-gloss btn-sm"
            >
              <span>{pending ? 'Adding…' : 'Add to team'}</span>
            </button>
            <button type="button" onClick={() => setAdding(false)} className="btn btn-chrome btn-sm">
              <span>Cancel</span>
            </button>
          </div>
        </Card>
      ) : (
        <button type="button" onClick={() => setAdding(true)} className="btn btn-gloss btn-sm">
          <IconPlus size={15} />
          <span>Add team member</span>
        </button>
      )}

      <Card title={`The team (${members.length})`} bodyClassName="p-0">
        <ul className="divide-y divide-body/[0.07]">
          {members.map((m) => {
            const self = m.id === currentUserId
            return (
              <li key={m.id} className={`flex flex-col gap-4 px-5 py-4 md:flex-row md:items-center md:px-6 ${pending ? 'opacity-70' : ''}`}>
                <div className="flex min-w-0 flex-1 items-center gap-3">
                  <Initials name={m.name} className="size-10" />
                  <div className="min-w-0">
                    <p className="flex items-center gap-2">
                      <span className="truncate font-medium">{m.name}</span>
                      {self && <span className="text-xs text-silver-600">(you)</span>}
                    </p>
                    <p className="truncate text-xs text-silver-600">
                      {m.email} · {m.lastLoginAt ? `Last seen ${formatDateTime(m.lastLoginAt)}` : 'Never signed in'}
                    </p>
                  </div>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <Badge tone={m.role}>{m.role}</Badge>
                  {!m.active && <Badge tone="inactive">Deactivated</Badge>}
                  {!self && (
                    <>
                      <select
                        className="a-select h-9 w-32 text-xs"
                        value={m.role}
                        onChange={(e) => run(() => updateMember({ id: m.id, role: e.target.value as 'admin' | 'staff', active: m.active }))}
                        aria-label={`Role for ${m.name}`}
                      >
                        <option value="staff">Staff</option>
                        <option value="admin">Administrator</option>
                      </select>
                      <button type="button" onClick={() => run(() => updateMember({ id: m.id, role: m.role, active: !m.active }))} className="btn btn-chrome btn-sm h-9">
                        <span>{m.active ? 'Deactivate' : 'Reactivate'}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          const password = generatePassword()
                          if (!window.confirm(`Reset ${m.name}'s password? You'll see the new one next.`)) return
                          run(
                            () => resetMemberPassword(m.id, password),
                            () => setRevealed({ name: m.name, email: m.email, password }),
                          )
                        }}
                        className="btn btn-chrome btn-sm h-9"
                      >
                        <span>Reset password</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => window.confirm(`Remove ${m.name} from the team?`) && run(() => removeMember(m.id))}
                        className="grid size-9 place-items-center rounded-lg text-silver-700 hover:bg-rose-50 hover:text-rose-600"
                        aria-label={`Remove ${m.name}`}
                      >
                        <IconTrash size={15} />
                      </button>
                    </>
                  )}
                </div>
              </li>
            )
          })}
        </ul>
      </Card>
    </div>
  )
}
