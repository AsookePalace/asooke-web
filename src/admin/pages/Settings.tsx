import { useState, type FormEvent } from 'react'
import { adminApi } from '../client'
import { useAction, useResource } from '../hooks'
import { useConfirm } from '../confirm'
import { useMe } from '../session'
import type { Settings } from '../types'
import { Button, Field, LoadError, Loading, PageTitle, Panel } from '../ui'
import { inputClass } from '../styles'
import { day } from '../format'

/** The shop's contact details, shown across the website. */
export function SettingsPage() {
  const { data, error, reload, setData } = useResource('/settings', () => adminApi<Settings>('/settings'))
  if (error && !data) return <LoadError message={error} retry={reload} />
  if (!data) return <Loading />
  return <SettingsForm key={data.updatedAt ?? 'new'} settings={data} onSaved={setData} />
}

function SettingsForm({ settings, onSaved }: { settings: Settings; onSaved: (s: Settings) => void }) {
  const confirm = useConfirm()
  const { canWrite } = useMe()
  const { run, busy } = useAction()
  const [draft, setDraft] = useState(settings)
  const [errors, setErrors] = useState<Record<string, string>>({})
  const changed = (Object.keys(draft) as (keyof Settings)[]).some((k) => draft[k] !== settings[k])
  const bind = (key: keyof Settings) => ({
    value: (draft[key] as string) ?? '',
    onChange: (e: { target: { value: string } }) => {
      setDraft((d) => ({ ...d, [key]: e.target.value }))
      setErrors((x) => ({ ...x, [key]: '' }))
    },
    className: inputClass,
  })

  const save = async (e: FormEvent) => {
    e.preventDefault()
    if (!(await confirm({ title: 'Save these settings?', description: 'The website shows the new details straight away.', confirmLabel: 'Save changes' }))) return
    const body = Object.fromEntries(Object.entries(draft).filter(([k]) => k !== 'updatedAt' && k !== 'updatedBy'))
    const result = await run(() => adminApi<Settings>('/settings', { method: 'PUT', body }), 'Saved. The website shows the change straight away.')
    if (result.ok) onSaved(result.data)
    else if (result.error) {
      // The API names the field in its message list; show the general message under the form instead
      setErrors({ form: result.error })
    }
  }

  return (
    <form onSubmit={save}>
      <PageTitle
        title="Settings"
        description="Contact details shown across the website: the header’s WhatsApp button, the contact page, the footer and checkout."
        actions={
          canWrite && (
            <Button type="submit" busy={busy} disabled={!changed}>
              Save changes
            </Button>
          )
        }
      />
      <fieldset disabled={!canWrite} className="grid gap-6 lg:grid-cols-2">
        <Panel title="WhatsApp and email">
          <div className="grid gap-5">
            <Field label="Main WhatsApp number" hint="e.g. 0801 234 5678. Every “Chat on WhatsApp” button on the website opens this.">
              <input {...bind('whatsappNumber')} inputMode="tel" placeholder="0801 234 5678" />
            </Field>
            <Field label="Aso ebi WhatsApp number (optional)" hint="A separate line for aso ebi orders. Leave empty to use the main number.">
              <input {...bind('asoEbiWhatsappNumber')} inputMode="tel" />
            </Field>
            <Field label="Email address">
              <input {...bind('email')} type="email" placeholder="hello@asookepalace.com" />
            </Field>
          </div>
        </Panel>

        <Panel title="Showroom">
          <div className="grid gap-5">
            <Field label="Showroom address" hint="Leave empty to say visits are by appointment.">
              <textarea {...bind('showroomAddress')} rows={2} className={`${inputClass} resize-y`} />
            </Field>
            <Field label="Map location (optional)" hint="What the contact page’s map shows, if not the address, e.g. the business name on Google Maps.">
              <input {...bind('mapQuery')} />
            </Field>
            <Field label="Opening hours">
              <input {...bind('hours')} placeholder="Monday to Saturday, 9am to 6pm (WAT)" />
            </Field>
          </div>
        </Panel>

        <Panel title="Bank transfer" info="Shown on the customer’s payment page and invoice for anyone who’d rather pay by transfer. Leave empty to offer online payment only." className="lg:col-span-2">
          <div className="grid gap-5 md:grid-cols-3">
            <Field label="Bank">
              <input {...bind('bankName')} placeholder="e.g. GTBank" />
            </Field>
            <Field label="Account name">
              <input {...bind('accountName')} placeholder="e.g. Asòòkè Palace Ltd" />
            </Field>
            <Field label="Account number">
              <input {...bind('accountNumber')} inputMode="numeric" maxLength={10} placeholder="10 digits" />
            </Field>
          </div>
        </Panel>

        <Panel title="Social media" className="lg:col-span-2">
          <div className="grid gap-5 md:grid-cols-3">
            <Field label="Instagram">
              <input {...bind('instagram')} type="url" placeholder="https://instagram.com/…" />
            </Field>
            <Field label="TikTok">
              <input {...bind('tiktok')} type="url" placeholder="https://tiktok.com/@…" />
            </Field>
            <Field label="Facebook">
              <input {...bind('facebook')} type="url" placeholder="https://facebook.com/…" />
            </Field>
          </div>
        </Panel>
      </fieldset>
      {errors.form && (
        <p role="alert" className="mt-4 text-sm font-medium text-danger">
          {errors.form}
        </p>
      )}
      {settings.updatedAt && settings.updatedBy && (
        <p className="mt-6 text-sm text-muted">
          Last changed {day(settings.updatedAt)} by {settings.updatedBy}.
        </p>
      )}
    </form>
  )
}
