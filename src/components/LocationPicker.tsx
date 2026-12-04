import L from 'leaflet'
import 'leaflet/dist/leaflet.css'
import { Crosshair, Loader2, MapPin } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { useTranslation } from '../i18n'

export type PickedLocation = { lat: number; lng: number }
export type PickedAddress = { city: string; address: string }

type Props = {
  value: PickedLocation | null
  onChange: (location: PickedLocation | null) => void
  onAddress: (address: PickedAddress) => void
  label?: string
  mapClassName?: string
}

// Delivery is inside Egypt only: the map cannot leave Egypt and pins outside it are refused.
const EGYPT = L.latLngBounds([21.7, 24.6], [31.8, 37.0])

// Governorate capitals and main cities, always labelled when zoomed out so the
// whole of Egypt is easy to find; tapping a name zooms into that city.
const CITIES: { ar: string; en: string; at: L.LatLngTuple }[] = [
  { ar: 'القاهرة', en: 'Cairo', at: [30.0444, 31.2357] },
  { ar: 'الجيزة', en: 'Giza', at: [30.0131, 31.2089] },
  { ar: 'الإسكندرية', en: 'Alexandria', at: [31.2001, 29.9187] },
  { ar: 'بنها', en: 'Banha', at: [30.466, 31.1848] },
  { ar: 'الزقازيق', en: 'Zagazig', at: [30.5877, 31.502] },
  { ar: 'المنصورة', en: 'Mansoura', at: [31.0409, 31.3785] },
  { ar: 'طنطا', en: 'Tanta', at: [30.7865, 31.0004] },
  { ar: 'شبين الكوم', en: 'Shebin El Kom', at: [30.559, 31.01] },
  { ar: 'كفر الشيخ', en: 'Kafr El Sheikh', at: [31.1107, 30.9388] },
  { ar: 'دمنهور', en: 'Damanhur', at: [31.0341, 30.4682] },
  { ar: 'دمياط', en: 'Damietta', at: [31.4165, 31.8133] },
  { ar: 'بورسعيد', en: 'Port Said', at: [31.2653, 32.3019] },
  { ar: 'الإسماعيلية', en: 'Ismailia', at: [30.5965, 32.2715] },
  { ar: 'السويس', en: 'Suez', at: [29.9668, 32.5498] },
  { ar: 'الفيوم', en: 'Faiyum', at: [29.3084, 30.8428] },
  { ar: 'بني سويف', en: 'Beni Suef', at: [29.0661, 31.0994] },
  { ar: 'المنيا', en: 'Minya', at: [28.1099, 30.7503] },
  { ar: 'أسيوط', en: 'Asyut', at: [27.1783, 31.1859] },
  { ar: 'سوهاج', en: 'Sohag', at: [26.5591, 31.6957] },
  { ar: 'قنا', en: 'Qena', at: [26.1551, 32.716] },
  { ar: 'الأقصر', en: 'Luxor', at: [25.6872, 32.6396] },
  { ar: 'أسوان', en: 'Aswan', at: [24.0889, 32.8998] },
  { ar: 'الغردقة', en: 'Hurghada', at: [27.2579, 33.8116] },
  { ar: 'الخارجة', en: 'Kharga', at: [25.439, 30.5586] },
  { ar: 'مرسى مطروح', en: 'Marsa Matruh', at: [31.3543, 27.2373] },
  { ar: 'العريش', en: 'Arish', at: [31.1313, 33.7984] },
  { ar: 'الطور', en: 'El Tor', at: [28.241, 33.6222] },
  { ar: 'شرم الشيخ', en: 'Sharm El Sheikh', at: [27.9158, 34.33] },
]
// From this zoom on, the map tiles name places well enough by themselves.
const LABELS_MAX_ZOOM = 10

const pinIcon = L.divIcon({
  className: '',
  html: '<span class="map-pin"></span>',
  iconSize: [32, 40],
  iconAnchor: [16, 38],
})

type Nominatim = {
  display_name?: string
  address?: Record<string, string | undefined>
}

async function reverseGeocode({ lat, lng }: PickedLocation, lang: string) {
  const url = `https://nominatim.openstreetmap.org/reverse?format=jsonv2&zoom=18&lat=${lat}&lon=${lng}&accept-language=${lang}`
  const response = await fetch(url)
  if (!response.ok) return null
  return (await response.json()) as Nominatim
}

export default function LocationPicker({ value, onChange, onAddress, label, mapClassName = 'h-64 md:h-72' }: Props) {
  const { t, locale } = useTranslation()
  const boxRef = useRef<HTMLDivElement>(null)
  const mapRef = useRef<L.Map | null>(null)
  const markerRef = useRef<L.Marker | null>(null)
  const setMarkerRef = useRef<((point: PickedLocation) => void) | null>(null)
  const [status, setStatus] = useState<'idle' | 'locating' | 'looking' | 'outside' | 'denied'>('idle')
  // Latest callbacks for the Leaflet handlers registered once on mount.
  const handlers = useRef({ onChange, onAddress, locale })
  useEffect(() => {
    handlers.current = { onChange, onAddress, locale }
  })

  useEffect(() => {
    if (!boxRef.current) return
    const map = L.map(boxRef.current, {
      minZoom: 5,
      maxBounds: EGYPT.pad(0.05),
      maxBoundsViscosity: 1,
      attributionControl: true,
    })
    L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
      maxZoom: 19,
      attribution: '&copy; OpenStreetMap',
    }).addTo(map)
    // Start on the saved pin, otherwise on the whole of Egypt.
    if (value) map.setView([value.lat, value.lng], 16)
    else map.fitBounds(EGYPT)
    mapRef.current = map

    function setMarker(point: PickedLocation) {
      if (markerRef.current) markerRef.current.setLatLng([point.lat, point.lng])
      else {
        markerRef.current = L.marker([point.lat, point.lng], { icon: pinIcon, draggable: true }).addTo(map)
        markerRef.current.on('dragend', () => {
          const next = markerRef.current!.getLatLng()
          void place(next.lat, next.lng)
        })
      }
    }
    setMarkerRef.current = setMarker

    async function place(lat: number, lng: number, zoom?: number) {
      if (!EGYPT.contains([lat, lng])) {
        setStatus('outside')
        return
      }
      const point = { lat: Number(lat.toFixed(6)), lng: Number(lng.toFixed(6)) }
      setMarker(point)
      if (zoom) map.setView([point.lat, point.lng], zoom)
      setStatus('looking')
      try {
        const result = await reverseGeocode(point, handlers.current.locale === 'ar' ? 'ar' : 'en')
        const country = result?.address?.country_code
        if (country && country !== 'eg') {
          markerRef.current?.remove()
          markerRef.current = null
          handlers.current.onChange(null)
          setStatus('outside')
          return
        }
        handlers.current.onChange(point)
        const a = result?.address ?? {}
        const city = a.city || a.town || a.state || a.county || ''
        const street = [a.road, a.neighbourhood || a.suburb || a.quarter, a.village].filter(Boolean).join('، ')
        if (city || street) handlers.current.onAddress({ city, address: street || result?.display_name || '' })
      } catch {
        handlers.current.onChange(point)
      }
      setStatus('idle')
    }

    map.on('click', (event: L.LeafletMouseEvent) => void place(event.latlng.lat, event.latlng.lng))
    if (value) setMarker(value)
    ;(boxRef.current as HTMLDivElement & { locate?: () => void }).locate = () => {
      if (!navigator.geolocation) return setStatus('denied')
      setStatus('locating')
      navigator.geolocation.getCurrentPosition(
        (position) => void place(position.coords.latitude, position.coords.longitude, 17),
        () => setStatus('denied'),
        { enableHighAccuracy: true, timeout: 10000 },
      )
    }

    return () => {
      map.remove()
      mapRef.current = null
      markerRef.current = null
      setMarkerRef.current = null
    }
    // The map is created once; later pins come from the map itself.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  // A pin chosen outside the map (an address suggestion) moves the marker here.
  const lat = value?.lat
  const lng = value?.lng
  useEffect(() => {
    const map = mapRef.current
    if (!map || lat == null || lng == null) return
    const current = markerRef.current?.getLatLng()
    if (current && current.lat === lat && current.lng === lng) return
    setMarkerRef.current?.({ lat, lng })
    setStatus('idle')
    map.setView([lat, lng], Math.max(map.getZoom(), 14))
  }, [lat, lng])

  // City names layer, rebuilt when the language changes.
  useEffect(() => {
    const map = mapRef.current
    if (!map) return
    const layer = L.layerGroup(
      CITIES.map((city) =>
        L.marker(city.at, {
          icon: L.divIcon({
            className: '',
            html: `<span class="city-label">${locale === 'ar' ? city.ar : city.en}</span>`,
            iconSize: [0, 0],
          }),
          keyboard: false,
        }).on('click', () => map.flyTo(city.at, 13, { duration: 0.8 })),
      ),
    )
    const sync = () => {
      if (map.getZoom() < LABELS_MAX_ZOOM) layer.addTo(map)
      else layer.remove()
    }
    sync()
    map.on('zoomend', sync)
    return () => {
      map.off('zoomend', sync)
      layer.remove()
    }
  }, [locale])

  const busy = status === 'locating' || status === 'looking'

  return (
    <div className="space-y-2">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="label !mb-0 flex items-center gap-1.5">
          <MapPin size={14} className="text-accent" /> {label ?? t('checkout.mapLabel')}
        </span>
        <button
          type="button"
          disabled={busy}
          onClick={() => (boxRef.current as (HTMLDivElement & { locate?: () => void }) | null)?.locate?.()}
          className="btn btn-ghost btn-sm"
        >
          {busy ? <Loader2 size={14} className="animate-spin" /> : <Crosshair size={14} />}
          {t('checkout.useMyLocation')}
        </button>
      </div>
      <div className="relative isolate overflow-hidden rounded-xl border border-line">
        <div ref={boxRef} dir="ltr" className={`w-full bg-sand ${mapClassName}`} />
        {!value && status !== 'outside' ? (
          <p className="pointer-events-none absolute inset-x-3 bottom-3 z-[500] rounded-lg bg-white/95 px-3 py-2 text-center text-xs text-ink-2 shadow">
            {t('checkout.mapHint')}
          </p>
        ) : null}
      </div>
      {status === 'outside' ? <p className="text-xs text-danger">{t('checkout.outsideEgypt')}</p> : null}
      {status === 'denied' ? <p className="text-xs text-danger">{t('checkout.locationDenied')}</p> : null}
      {value ? (
        <p className="tabular text-xs text-muted" dir="ltr">
          {value.lat}, {value.lng}
        </p>
      ) : null}
    </div>
  )
}
