// Egypt places for address suggestions: governorates, cities, towns, villages
// and districts from OpenStreetMap, stored in /eg-places.json and searched
// locally, so typing never calls an outside service.

type Raw = {
  govs: [string, string][]
  places: [string, string, number, number, number, number][]
}

export type Place = {
  ar: string
  en: string
  lat: number
  lng: number
  gov: string
  govEn: string
  type: number // 0 city, 1 town, 2 village, 3 suburb, 4 neighbourhood, 5 hamlet (عزبة)
  key: string
}

export type Suggestion = Place & { near?: string }
export type SuggestionGroups = { matches: Suggestion[]; nearby: Suggestion[]; nearName: string }

let loading: Promise<Place[]> | null = null

export function loadPlaces() {
  loading ??= fetch('/eg-places.json')
    .then((response) => (response.ok ? (response.json() as Promise<Raw>) : Promise.reject(new Error('places'))))
    .then((raw) =>
      raw.places.map(([ar, en, lat, lng, gi, type], index) => ({
        ar,
        en,
        lat,
        lng,
        gov: raw.govs[gi]?.[0].replace(/^محافظة\s+/, '') ?? '',
        govEn: raw.govs[gi]?.[1] ?? '',
        type,
        key: `${index}`,
      })),
    )
    .catch((error) => {
      loading = null
      throw error
    })
  return loading
}

// Arabic-friendly matching: ignore diacritics, hamza and taa-marbuta forms,
// and the leading "ال" of each word.
export function normalize(text: string) {
  return text
    .toLowerCase()
    .replace(/[ً-ْـ]/g, '')
    .replace(/[أإآٱ]/g, 'ا')
    .replace(/ة/g, 'ه')
    .replace(/ى/g, 'ي')
    .replace(/(^|\s)ال/g, '$1')
    // "مدينة / قرية / مركز" before a name should not stop it from matching.
    .replace(/^(?:مدينه|قريه|مركز)\s+/, '')
    .replace(/[^\p{L}\p{N}\s]/gu, ' ')
    .replace(/\s+/g, ' ')
    .trim()
}

function distanceKm(a: Place, b: Place) {
  const rad = Math.PI / 180
  const dLat = (b.lat - a.lat) * rad
  const dLng = (b.lng - a.lng) * rad
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(a.lat * rad) * Math.cos(b.lat * rad) * Math.sin(dLng / 2) ** 2
  return 12742 * Math.asin(Math.sqrt(h))
}

const NEARBY_KM = 30

export function searchPlaces(places: Place[], query: string): SuggestionGroups {
  const q = normalize(query)
  if (q.length < 2) return { matches: [], nearby: [], nearName: '' }

  const scored: { place: Place; score: number }[] = []
  for (const place of places) {
    const ar = normalize(place.ar)
    const en = normalize(place.en)
    let score = -1
    if (ar === q || en === q) score = 0
    else if (ar.startsWith(q) || en.startsWith(q)) score = 1
    else if (ar.includes(q) || en.includes(q)) score = 2
    if (score >= 0) scored.push({ place, score: score * 10 + place.type })
  }
  scored.sort((a, b) => a.score - b.score)
  const matches = scored.slice(0, 6).map((entry) => entry.place)

  // Typing a governorate lists its main cities and towns.
  if (!matches.length) {
    const inGov = places.filter((place) => place.type <= 1 && (normalize(place.gov).startsWith(q) || normalize(place.govEn).startsWith(q)))
    return { matches: inGov.slice(0, 10), nearby: [], nearName: '' }
  }

  // Areas around the best match (for example the villages around a markaz town).
  const center = matches[0]
  const taken = new Set(matches.map((place) => place.key))
  const nearby = places
    .filter((place) => !taken.has(place.key) && place.gov === center.gov)
    .map((place) => ({ place, km: distanceKm(center, place) }))
    .filter((entry) => entry.km <= NEARBY_KM)
    // Towns and villages first, then districts and hamlets, each by distance.
    .sort((a, b) => Number(a.place.type >= 4) - Number(b.place.type >= 4) || a.km - b.km)
    .slice(0, 15)
    .map((entry) => ({ ...entry.place, near: center.ar }))

  return { matches, nearby, nearName: center.ar }
}
