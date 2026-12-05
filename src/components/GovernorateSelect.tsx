import { Check, ChevronDown, MapPin, Search } from 'lucide-react'
import { useEffect, useId, useMemo, useRef, useState } from 'react'

// Egypt's 27 governorates, in the usual order from Cairo outwards.
export const GOVERNORATES = [
  'القاهرة',
  'الجيزة',
  'الإسكندرية',
  'القليوبية',
  'الشرقية',
  'الدقهلية',
  'الغربية',
  'المنوفية',
  'كفر الشيخ',
  'البحيرة',
  'دمياط',
  'بورسعيد',
  'الإسماعيلية',
  'السويس',
  'الفيوم',
  'بني سويف',
  'المنيا',
  'أسيوط',
  'سوهاج',
  'قنا',
  'الأقصر',
  'أسوان',
  'البحر الأحمر',
  'الوادي الجديد',
  'مطروح',
  'شمال سيناء',
  'جنوب سيناء',
]

// Matching that ignores hamza forms, taa marbuta and a leading "ال".
const simplify = (text: string) =>
  text
    .replace(/[أإآ]/g, 'ا')
    .replace(/ة/g, 'ه')
    .replace(/ى/g, 'ي')
    .replace(/(^|\s)ال/g, '$1')
    .trim()

type Props = {
  name: string
  options?: readonly string[]
  defaultValue?: string | null
  required?: boolean
  placeholder: string
  searchPlaceholder: string
  emptyText: string
  onChange?: (value: string) => void
}

// A dropdown of governorates. The choice travels with the form as a hidden
// input, so it works inside a plain <form> like the other fields.
export function matchGovernorate(value?: string | null) {
  if (!value) return ''
  return GOVERNORATES.find((gov) => simplify(gov) === simplify(value)) ?? ''
}

export default function GovernorateSelect({ name, options = GOVERNORATES, defaultValue, required, placeholder, searchPlaceholder, emptyText, onChange }: Props) {
  const initial = defaultValue ? options.find((gov) => simplify(gov) === simplify(defaultValue)) ?? '' : ''
  const [value, setValue] = useState(initial)
  const [open, setOpen] = useState(false)
  const [query, setQuery] = useState('')
  const [active, setActive] = useState(0)
  const boxRef = useRef<HTMLDivElement>(null)
  const searchRef = useRef<HTMLInputElement>(null)
  const hiddenRef = useRef<HTMLInputElement>(null)
  const listId = useId()

  const visible = useMemo(() => {
    const q = simplify(query)
    return q ? options.filter((gov) => simplify(gov).includes(q)) : options
  }, [query, options])

  useEffect(() => {
    if (!open) return
    const onDown = (event: MouseEvent) => {
      if (!boxRef.current?.contains(event.target as Node)) setOpen(false)
    }
    document.addEventListener('mousedown', onDown)
    searchRef.current?.focus()
    return () => document.removeEventListener('mousedown', onDown)
  }, [open])

  function choose(gov: string) {
    setValue(gov)
    setOpen(false)
    setQuery('')
    hiddenRef.current?.setCustomValidity('')
    onChange?.(gov)
  }

  return (
    <div ref={boxRef} className="relative">
      {/* Kept focusable-free but validated: the browser blocks submit when it is empty. */}
      <input
        ref={hiddenRef}
        name={name}
        value={value}
        required={required}
        onChange={() => undefined}
        onInvalid={() => setOpen(true)}
        tabIndex={-1}
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 opacity-0"
      />
      <button
        type="button"
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={listId}
        onClick={() => {
          setOpen((current) => !current)
          setActive(Math.max(0, visible.indexOf(value)))
        }}
        className={`field flex items-center justify-between gap-2 text-start ${open ? 'border-accent ring-2 ring-accent/15' : ''}`}
      >
        <span className={`flex min-w-0 items-center gap-2 ${value ? '' : 'text-subtle'}`}>
          <MapPin size={16} className="shrink-0 text-accent" />
          <span className="truncate">{value || placeholder}</span>
        </span>
        <ChevronDown size={16} className={`shrink-0 text-muted transition ${open ? 'rotate-180' : ''}`} />
      </button>

      {open ? (
        <div className="absolute inset-x-0 top-full z-30 mt-1.5 overflow-hidden rounded-xl border border-line bg-white shadow-xl" style={{ animation: 'rise-in 0.15s both' }}>
          <div className="border-b border-line p-2">
            <label className="flex items-center gap-2 rounded-lg bg-canvas px-2.5">
              <Search size={15} className="shrink-0 text-subtle" />
              <input
                ref={searchRef}
                value={query}
                placeholder={searchPlaceholder}
                onChange={(event) => {
                  setQuery(event.target.value)
                  setActive(0)
                }}
                onKeyDown={(event) => {
                  if (event.key === 'ArrowDown') {
                    event.preventDefault()
                    setActive((index) => Math.min(index + 1, visible.length - 1))
                  } else if (event.key === 'ArrowUp') {
                    event.preventDefault()
                    setActive((index) => Math.max(index - 1, 0))
                  } else if (event.key === 'Enter') {
                    event.preventDefault()
                    if (visible[active]) choose(visible[active])
                  } else if (event.key === 'Escape') {
                    setOpen(false)
                  }
                }}
                className="h-9 min-w-0 flex-1 bg-transparent text-sm outline-none"
              />
            </label>
          </div>
          <ul id={listId} role="listbox" className="max-h-64 overflow-y-auto p-1">
            {visible.length === 0 ? <li className="px-3 py-3 text-center text-sm text-muted">{emptyText}</li> : null}
            {visible.map((gov, index) => (
              <li key={gov} role="option" aria-selected={gov === value}>
                <button
                  type="button"
                  onMouseEnter={() => setActive(index)}
                  onClick={() => choose(gov)}
                  className={`flex w-full items-center justify-between rounded-lg px-3 py-2 text-start text-sm transition ${
                    index === active ? 'bg-accent-soft text-accent' : ''
                  } ${gov === value ? 'font-semibold' : ''}`}
                >
                  {gov}
                  {gov === value ? <Check size={15} className="text-accent" /> : null}
                </button>
              </li>
            ))}
          </ul>
        </div>
      ) : null}
    </div>
  )
}
