import {
  findNearestTamilNaduDistrict,
  resolveTamilNaduDistrict,
  TamilNaduDistrict,
} from './tnDistricts';

export interface GeocodeSearchHit {
  displayName: string;
  shortAddress: string;
  latitude: number;
  longitude: number;
  detectedDistrict: TamilNaduDistrict | null;
}

export interface ReverseGeocodeResult {
  formattedAddress: string;
  detectedDistrict: TamilNaduDistrict | null;
}

interface NominatimAddressParts {
  amenity?: string;
  building?: string;
  house_number?: string;
  road?: string;
  neighbourhood?: string;
  suburb?: string;
  village?: string;
  town?: string;
  city?: string;
  county?: string;
  state_district?: string;
  state?: string;
  postcode?: string;
}

interface NominatimItem {
  display_name?: string;
  lat?: string;
  lon?: string;
  address?: NominatimAddressParts;
}

function buildCompactAddress(item: NominatimItem): {
  address: string;
  detectedDistrict: TamilNaduDistrict | null;
} {
  const addr = item.address ?? {};
  const parts = [
    addr.amenity || addr.building,
    [addr.house_number, addr.road].filter(Boolean).join(' ').trim(),
    addr.neighbourhood || addr.suburb,
    addr.village || addr.town || addr.city,
    addr.state_district || addr.county,
    addr.postcode,
  ]
    .map((p) => (p ?? '').trim())
    .filter((p, idx, arr) => p.length > 0 && arr.indexOf(p) === idx);

  const formatted = parts.length >= 2 ? parts.join(', ') : (item.display_name ?? '').trim();
  const detectedDistrict =
    resolveTamilNaduDistrict(addr.state_district) ??
    resolveTamilNaduDistrict(addr.county) ??
    resolveTamilNaduDistrict(addr.city) ??
    resolveTamilNaduDistrict(addr.town) ??
    resolveTamilNaduDistrict(item.display_name);

  return {
    address: formatted.slice(0, 480),
    detectedDistrict,
  };
}

export async function reverseGeocodeCoordinates(
  latitude: number,
  longitude: number,
  signal?: AbortSignal,
): Promise<ReverseGeocodeResult | null> {
  const nearestDistrict = findNearestTamilNaduDistrict(latitude, longitude);
  try {
    const url = `https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${encodeURIComponent(
      latitude,
    )}&lon=${encodeURIComponent(longitude)}&addressdetails=1&zoom=18&accept-language=en`;
    const res = await fetch(url, {
      signal,
      headers: { Accept: 'application/json' },
    });
    if (!res.ok) {
      return nearestDistrict
        ? { formattedAddress: '', detectedDistrict: nearestDistrict }
        : null;
    }
    const data = (await res.json()) as NominatimItem;
    const compact = buildCompactAddress(data);
    const resolvedDistrict = compact.detectedDistrict ?? nearestDistrict;
    if (!compact.address && !resolvedDistrict) return null;
    return {
      formattedAddress: compact.address,
      detectedDistrict: resolvedDistrict,
    };
  } catch {
    return nearestDistrict
      ? { formattedAddress: '', detectedDistrict: nearestDistrict }
      : null;
  }
}

export async function searchTamilNaduPlaces(
  query: string,
  preferredDistrict?: string | null,
  signal?: AbortSignal,
): Promise<GeocodeSearchHit[]> {
  const trimmed = query.trim();
  if (trimmed.length < 3) return [];

  const q = preferredDistrict && !trimmed.toLowerCase().includes(preferredDistrict.toLowerCase())
    ? `${trimmed}, ${preferredDistrict}, Tamil Nadu`
    : `${trimmed}, Tamil Nadu`;

  try {
    const url = `https://nominatim.openstreetmap.org/search?format=jsonv2&q=${encodeURIComponent(
      q,
    )}&countrycodes=in&limit=5&addressdetails=1&accept-language=en`;
    const res = await fetch(url, {
      signal,
      headers: { Accept: 'application/json' },
    });
    if (!res.ok) return [];
    const items = (await res.json()) as NominatimItem[];
    return items
      .map((item) => {
        const lat = Number(item.lat);
        const lon = Number(item.lon);
        if (!Number.isFinite(lat) || !Number.isFinite(lon)) return null;
        const compact = buildCompactAddress(item);
        return {
          displayName: item.display_name || compact.address,
          shortAddress: compact.address || item.display_name || `${lat.toFixed(5)}, ${lon.toFixed(5)}`,
          latitude: Number(lat.toFixed(6)),
          longitude: Number(lon.toFixed(6)),
          detectedDistrict:
            compact.detectedDistrict ?? findNearestTamilNaduDistrict(lat, lon),
        } satisfies GeocodeSearchHit;
      })
      .filter((x): x is GeocodeSearchHit => x !== null);
  } catch {
    return [];
  }
}
