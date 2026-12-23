import { useRef, useState } from 'react'
import { ImagePlus } from 'lucide-react'
import { toast } from 'sonner'
import { errorText } from '../lib/api'
import { adminUpload } from './client'
import { useConfirm } from './confirm'
import { useMe } from './session'
import { focusRing } from './styles'
import { Button, Panel } from './ui'
import { shownImage } from '../lib/media'

/** One photo: upload, replace or remove. Uploads straight away; saving the product or category keeps the address. */
export function PhotoField({
  value,
  onChange,
  title = 'Photo',
  aspect = 'aspect-[8/9]',
  saveNote = 'Save the product to keep it.',
  hint = 'Best on a plain, light background so the colours show true. Portrait photos fit best.',
}: {
  value: string | null
  onChange: (url: string | null) => void
  title?: string
  aspect?: string
  saveNote?: string
  hint?: string
}) {
  const { canWrite } = useMe()
  const confirm = useConfirm()
  const input = useRef<HTMLInputElement>(null)
  const [progress, setProgress] = useState<number | null>(null)

  const upload = async (file: File | undefined) => {
    if (!file) return
    setProgress(0)
    try {
      const { url } = await adminUpload<{ url: string }>('/images', file, setProgress)
      onChange(url)
      toast.success(`Photo uploaded. ${saveNote}`)
    } catch (error) {
      toast.error(errorText(error))
    } finally {
      setProgress(null)
      if (input.current) input.current.value = ''
    }
  }

  return (
    <Panel title={title} info={hint}>
      <div className={`relative ${aspect} overflow-hidden rounded-md bg-stone`}>
        {value ? (
          <img src={shownImage(value)} alt="" className="size-full object-cover" />
        ) : (
          <button
            type="button"
            disabled={!canWrite}
            onClick={() => input.current?.click()}
            className={`grid size-full cursor-pointer place-items-center text-center text-sm text-muted hover:bg-seam/40 disabled:cursor-default ${focusRing}`}
          >
            <span>
              <ImagePlus className="mx-auto mb-2 size-6" aria-hidden="true" />
              Add a photo
              <span className="mt-1 block text-xs">JPG or PNG, up to 15 MB</span>
            </span>
          </button>
        )}
        {progress !== null && (
          <div className="absolute inset-0 grid place-items-center bg-paper/80 text-sm">
            <span>Uploading… {Math.round(progress * 100)}%</span>
          </div>
        )}
      </div>
      <input ref={input} type="file" accept="image/jpeg,image/png,image/webp" className="sr-only" tabIndex={-1} onChange={(e) => void upload(e.target.files?.[0])} />
      {value && canWrite && (
        <div className="mt-3 flex gap-2">
          <Button variant="secondary" onClick={() => input.current?.click()} disabled={progress !== null} className="flex-1">
            Replace
          </Button>
          <Button variant="secondary" onClick={async () => {
              if (await confirm({ title: 'Remove this photo?', description: `The plain placeholder shows instead. ${saveNote}`, confirmLabel: 'Remove photo', danger: true })) onChange(null)
            }} disabled={progress !== null}>
            Remove
          </Button>
        </div>
      )}
    </Panel>
  )
}
