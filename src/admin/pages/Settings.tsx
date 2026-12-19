import { useState, type FormEvent } from 'react'
import { adminApi } from '../client'
import { useAction, useResource } from '../hooks'
import { useConfirm } from '../confirm'
import { useMe } from '../session'
import type { Settings } from '../types'
import { Plus, Trash2 } from 'lucide-react'
import { Badge, Button, Field, IconButton, LoadError, Loading, NairaInput, PageTitle, Panel, Toggle } from '../ui'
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
  // Delivery prices are edited as rows; a price can be empty while it's being typed
  const [delivery, setDelivery] = useState<{ name: string; fee: number | null }[]>(settings.deliveryOptions)
  // Team WhatsApp numbers, typed one per line or separated by commas
  const [alertNumbers, setAlertNumbers] = useState(settings.whatsappAlertNumbers.join('\n'))
  const typedNumbers = alertNumbers.split(/[\n,]+/).map((n) => n.trim()).filter(Boolean)
  const [errors, setErrors] = useState<Record<string, string>>({})
  const changed =
    (Object.keys(draft) as (keyof Settings)[]).some((k) => draft[k] !== settings[k]) ||
    JSON.stringify(delivery) !== JSON.stringify(settings.deliveryOptions) ||
    JSON.stringify(typedNumbers) !== JSON.stringify(settings.whatsappAlertNumbers)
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
    const rows = delivery.map((d) => ({ name: d.name.trim(), fee: d.fee }))
    if (rows.some((d) => !d.name || d.fee === null)) {
      setErrors({ delivery: 'Give every delivery price a place and an amount (0 for free), or remove it.' })
      return
    }
    if (new Set(rows.map((d) => d.name.toLowerCase())).size !== rows.length) {
      setErrors({ delivery: 'Two delivery prices have the same name. Give each its own.' })
      return
    }
    if (!(await confirm({ title: 'Save these settings?', description: 'The website shows the new details straight away.', confirmLabel: 'Save changes' }))) return
    // Services are saved from the Bookings page
    const body = {
      ...Object.fromEntries(Object.entries(draft).filter(([k]) => !['updatedAt', 'updatedBy', 'services', 'deliveryOptions', 'whatsappAlertNumbers', 'whatsappConnected'].includes(k))),
      deliveryOptions: rows,
      whatsappAlertNumbers: typedNumbers,
    }
    const result = await run(() => adminApi<Settings>('/settings', { method: 'PUT', body }), 'Saved. The website shows the change straight away.')
    if (result.ok) {
      onSaved(result.data)
      setDelivery(result.data.deliveryOptions)
    }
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
              <input {...bind('hours')} placeholder="Monday – Saturday | 9:00 AM – 6:00 PM (WAT)" />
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

        <Panel
          title="Delivery prices"
          info="Prices customers can choose at checkout, e.g. Lagos ₦5,000. With one chosen, they see the full total and pay straight away. Anyone outside these picks “Somewhere else” and you quote the delivery cost first, as before. Leave empty to quote every order."
          className="lg:col-span-2"
        >
          {delivery.length === 0 ? (
            <p className="text-sm text-muted">No set prices: you agree the delivery cost on every order.</p>
          ) : (
            <ul className="grid gap-3">
              {delivery.map((d, i) => (
                <li key={i} className="flex items-end gap-3">
                  <Field label="Delivers to" className="flex-1">
                    <input
                      value={d.name}
                      maxLength={120}
                      placeholder="e.g. Lagos Mainland (Ikeja, Ogba, Magodo)"
                      onChange={(e) => {
                        setDelivery((list) => list.map((x, n) => (n === i ? { ...x, name: e.target.value } : x)))
                        setErrors((x) => ({ ...x, delivery: '' }))
                      }}
                      className={inputClass}
                    />
                  </Field>
                  <Field label="Price" className="w-40">
                    <NairaInput
                      value={d.fee}
                      placeholder="0 for free"
                      onChange={(fee) => {
                        setDelivery((list) => list.map((x, n) => (n === i ? { ...x, fee } : x)))
                        setErrors((x) => ({ ...x, delivery: '' }))
                      }}
                    />
                  </Field>
                  {canWrite && (
                    <IconButton
                      label={`Remove ${d.name || 'this delivery price'}`}
                      danger
                      onClick={async () => {
                        if (!(await confirm({ title: `Remove ${d.name ? `“${d.name}”` : 'this delivery price'}?`, description: 'Customers can’t choose it at checkout once you save. Orders already placed keep their price.', confirmLabel: 'Remove', danger: true }))) return
                        setDelivery((list) => list.filter((_, n) => n !== i))
                      }}
                    >
                      <Trash2 className="size-4" aria-hidden="true" />
                    </IconButton>
                  )}
                </li>
              ))}
            </ul>
          )}
          {errors.delivery && (
            <p role="alert" className="mt-3 text-sm font-medium text-danger">
              {errors.delivery}
            </p>
          )}
          {canWrite && delivery.length < 20 && (
            <Button type="button" variant="secondary" className="mt-4" onClick={() => setDelivery((list) => [...list, { name: '', fee: null }])}>
              <Plus className="size-4" aria-hidden="true" /> Add a delivery price
            </Button>
          )}
        </Panel>

        <Panel
          title="WhatsApp alerts"
          info="Besides the emails, WhatsApp messages for each new order, payment and booking. They’re sent from the shop’s WhatsApp Business account once it’s connected to the website."
          className="lg:col-span-2"
          actions={settings.whatsappConnected ? <Badge tone="green">Connected</Badge> : <Badge tone="amber">Not connected yet</Badge>}
        >
          {!settings.whatsappConnected && (
            <p className="mb-5 rounded-md bg-warn-soft px-4 py-3 text-sm text-warn">
              WhatsApp isn’t connected to the website yet, so nothing is sent on WhatsApp for now (emails still go out). You can fill this in already: it starts working as soon as it’s connected.
            </p>
          )}
          <div className="grid gap-6 md:grid-cols-2">
            <Field label="Team numbers to alert" hint="Each gets a WhatsApp message for every new order, payment and booking. One per line, e.g. 0801 234 5678. Up to 5.">
              <textarea
                value={alertNumbers}
                rows={3}
                onChange={(e) => {
                  setAlertNumbers(e.target.value)
                  setErrors((x) => ({ ...x, form: '' }))
                }}
                placeholder="0801 234 5678"
                className={`${inputClass} resize-y`}
              />
            </Field>
            <div className="self-start pt-1">
              <Toggle
                label="Send customers WhatsApp updates"
                hint="When they order, when you send a payment link, and a receipt when they pay, on the number they gave at checkout."
                checked={draft.whatsappCustomerUpdates}
                onChange={(on) => setDraft((d) => ({ ...d, whatsappCustomerUpdates: on }))}
              />
            </div>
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
