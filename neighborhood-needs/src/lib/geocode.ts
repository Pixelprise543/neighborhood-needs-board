export interface GeocodeResult {
  lat: number
  lng: number
  zip: string
  locationLabel: string
}

const NOMINATIM_BASE = 'https://nominatim.openstreetmap.org'

function extractZip(address: Record<string, string> | undefined) {
  if (!address) return ''
  return address.postcode || address.postal_code || ''
}

export async function reverseGeocode(lat: number, lng: number): Promise<GeocodeResult> {
  const url = `${NOMINATIM_BASE}/reverse?format=jsonv2&lat=${encodeURIComponent(lat)}&lon=${encodeURIComponent(lng)}&addressdetails=1`
  const res = await fetch(url, { headers: { Accept: 'application/json' } })
  if (!res.ok) throw new Error('Reverse geocoding failed')
  const data = await res.json()
  const address = data.address as Record<string, string> | undefined
  const zip = extractZip(address)
  const city = address?.city || address?.town || address?.village || address?.hamlet || address?.county || ''
  const state = address?.state || ''
  const locationLabel = [city, state].filter(Boolean).join(', ') || data.display_name?.split(',').slice(0, 2).join(',').trim() || 'Selected location'
  return { lat, lng, zip, locationLabel }
}

export async function geocodeZip(zip: string): Promise<GeocodeResult> {
  const url = `${NOMINATIM_BASE}/search?format=jsonv2&q=${encodeURIComponent(zip)}&addressdetails=1&limit=1&countrycodes=us`
  const res = await fetch(url, { headers: { Accept: 'application/json' } })
  if (!res.ok) throw new Error('ZIP lookup failed')
  const data = (await res.json()) as Array<{ lat: string; lon: string; display_name: string; address?: Record<string, string> }>
  const first = data[0]
  if (!first) throw new Error('ZIP code not found')
  const lat = Number(first.lat)
  const lng = Number(first.lon)
  const address = first.address
  const resolvedZip = extractZip(address) || zip
  const city = address?.city || address?.town || address?.village || address?.county || ''
  const state = address?.state || ''
  const locationLabel = [city, state].filter(Boolean).join(', ') || first.display_name.split(',').slice(0, 2).join(',').trim()
  return { lat, lng, zip: resolvedZip, locationLabel }
}
