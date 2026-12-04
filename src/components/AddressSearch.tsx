import { Loader2, MapPin } from 'lucide-react'
import { useEffect, useId, useState, type KeyboardEvent, type RefObject } from 'react'
import { useTranslation } from '../i18n'
import { loadPlaces, searchPlaces, type Place, type Suggestion, type SuggestionGroups } from '../lib/places'

type Props = {
  inputRef: RefObject<HTMLInputElement | null>
  defaultValue?: string
  required?: boolean
  onPick: (place: Suggestion, label: string) => void
}

const EMPTY: SuggestionGroups = { matches: [], nearby: [], nearName: '' }

// Address field with suggestions from Egypt's places: typing a town (for
// example الحامول) lists it and the areas around it.
export default function AddressSearch({ inputRef, defaultValue, required, onPick }: Props) {
  const { t, locale } = useTranslation()
  const listId = useId()
  const [places, setPlaces] = useState<Place[] | null>(null)
  const [loading, setLoading] = useState(false)
  const [query, setQuery] = useState('')
  const [open, setOpen] = useState(false)
  const [active, setActive] = useState(0)
  const [groups, setGroups] = useState<SuggestionGroups>(EMPTY)

  // Search a moment after typing stops.
  useEffect(() => {
    if (!places) return
    const timer = setTimeout(() => {
      setGroups(searchPlaces(places, query))
      setActive(0)
    }, 120)
    return () => clearTimeout(timer)
  }, [places, query])

  function ensureLoaded() {
    if (places || loading) return
    setLoading(true)
    loadPlaces()
      .then(setPlaces)
      .catch(() => setPlaces([]))
      .finally(() => setLoading(false))
  }

  const items = [...groups.matches, ...groups.nearby]
  const show = open && query.trim().length >= 2 && (loading || items.length > 0)
  const nameOf = (place: Place) => (locale === 'ar' ? place.ar : place.en || place.ar)

  function pick(place: Suggestion) {
    const label = place.near ? `${nameOf(place)}، ${place.near}` : nameOf(place)
    if (inputRef.current) inputRef.current.value = label
    setQuery('')
    setOpen(false)
    onPick(place, label)
  }

  function onKeyDown(event: KeyboardEvent<HTMLInputElement>) {
    if (!show || !items.length) return
    if (event.key === 'ArrowDown') {
      event.preventDefault()
      setActive((index) => (index + 1) % items.length)
    } else if (event.key === 'ArrowUp') {
      event.preventDefault()
      setActive((index) => (index - 1 + items.length) % items.length)
    } else if (event.key === 'Enter') {
      event.preventDefault()
      pick(items[active])
    } else if (event.key === 'Escape') {
      setOpen(false)
    }
  }

  const row = (place: Suggestion, index: number) => (
    <li
      key={place.key}
      id={`${listId}-${index}`}
      role="option"
      aria-selected={index === active}
      onMouseDown={(event) => event.preventDefault()}
      onMouseEnter={() => setActive(index)}
      onClick={() => pick(place)}
      className={`flex cursor-pointer items-center gap-3 px-3 py-2.5 text-sm ${index === active ? 'bg-accent-soft' : ''}`}
    >
      <span className={`grid size-8 shrink-0 place-items-center rounded-lg ${index === active ? 'bg-white text-accent' : 'bg-sand text-muted'}`}>
        <MapPin size={15} />
      </span>
      <span className="min-w-0 flex-1">
        <span className="block truncate font-medium">{nameOf(place)}</span>
        <span className="block truncate text-xs text-muted">
          {t(`places.type.${place.type}`)} · {locale === 'ar' ? place.gov : place.govEn || place.gov}
        </span>
      </span>
    </li>
  )

  return (
    <div className="relative">
      <input
        ref={inputRef}
        required={required}
        name="address"
        maxLength={500}
        autoComplete="off"
        defaultValue={defaultValue}
        placeholder={t('places.placeholder')}
        role="combobox"
        aria-expanded={show}
        aria-controls={listId}
        aria-autocomplete="list"
        aria-activedescendant={show && items.length ? `${listId}-${active}` : undefined}
        onFocus={() => {
          ensureLoaded()
          setOpen(true)
        }}
        onBlur={() => setOpen(false)}
        onInput={(event) => {
          ensureLoaded()
          setQuery(event.currentTarget.value)
          setOpen(true)
        }}
        onKeyDown={onKeyDown}
        className="field"
      />
      {show ? (
        <div className="absolute inset-x-0 top-full z-[600] mt-1.5 overflow-hidden rounded-xl border border-line bg-white shadow-xl">
          {loading && !places ? (
            <p className="flex items-center gap-2 px-3 py-3 text-sm text-muted">
              <Loader2 size={15} className="animate-spin" /> {t('places.loading')}
            </p>
          ) : (
            <ul id={listId} role="listbox" className="max-h-80 overflow-y-auto py-1">
              {groups.matches.map((place, index) => row(place, index))}
              {groups.nearby.length ? (
                <>
                  <li role="presentation" className="border-t border-line px-3 pt-2.5 pb-1 text-xs font-semibold text-muted">
                    {t('places.nearby', { name: groups.nearName })}
                  </li>
                  {groups.nearby.map((place, index) => row(place, groups.matches.length + index))}
                </>
              ) : null}
            </ul>
          )}
        </div>
      ) : null}
    </div>
  )
}
