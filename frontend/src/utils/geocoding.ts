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
  stateName: string | null;
  isOutsideTamilNadu: boolean;
}

export interface ReverseGeocodeResult {
  formattedAddress: string;
  detectedDistrict: TamilNaduDistrict | null;
  stateName: string | null;
  isOutsideTamilNadu: boolean;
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
  country_code?: string;
}

interface NominatimItem {
  display_name?: string;
  lat?: string;
  lon?: string;
  address?: NominatimAddressParts;
}

function isStateOutsideTamilNadu(
  stateRaw?: string | null,
  countryCodeRaw?: string | null,
  displayName?: string | null,
): { stateName: string | null; isOutsideTamilNadu: boolean } {
  const country = (countryCodeRaw ?? '').trim().toLowerCase();
  const stateName = (stateRaw ?? '').trim() || null;
  if (country && country !== 'in') {
    return { stateName: stateName || country.toUpperCase(), isOutsideTamilNadu: true };
  }
  if (stateName) {
    const isTn = /tamil\s*nadu/i.test(stateName);
    return { stateName, isOutsideTamilNadu: !isTn };
  }
  const dn = (displayName ?? '').trim();
  if (/\b(kerala|karnataka|andhra\s*pradesh|puducherry|telangana)\b/i.test(dn)) {
    const match = dn.match(/\b(Kerala|Karnataka|Andhra Pradesh|Puducherry|Telangana)\b/i);
    return { stateName: match ? match[1] : null, isOutsideTamilNadu: true };
  }
  return { stateName: null, isOutsideTamilNadu: false };
}

function buildCompactAddress(item: NominatimItem): {
  address: string;
  detectedDistrict: TamilNaduDistrict | null;
  stateName: string | null;
  isOutsideTamilNadu: boolean;
} {
  const addr = item.address ?? {};
  const { stateName, isOutsideTamilNadu } = isStateOutsideTamilNadu(
    addr.state,
    addr.country_code,
    item.display_name,
  );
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
  const detectedDistrict = isOutsideTamilNadu
    ? null
    : (resolveTamilNaduDistrict(addr.state_district) ??
        resolveTamilNaduDistrict(addr.county) ??
        resolveTamilNaduDistrict(addr.city) ??
        resolveTamilNaduDistrict(addr.town) ??
        resolveTamilNaduDistrict(item.display_name));

  return {
    address: formatted.slice(0, 480),
    detectedDistrict,
    stateName,
    isOutsideTamilNadu,
  };
}

interface BigDataCloudResponse {
  countryCode?: string;
  principalSubdivision?: string;
  city?: string;
  locality?: string;
  localityInfo?: {
    administrative?: Array<{ name?: string; description?: string; adminLevel?: number }>;
  };
}

async function reverseGeocodeViaBigDataCloud(
  latitude: number,
  longitude: number,
  signal?: AbortSignal,
): Promise<ReverseGeocodeResult | null> {
  try {
    const url = `https://api.bigdatacloud.net/data/reverse-geocode-client?latitude=${encodeURIComponent(
      latitude,
    )}&longitude=${encodeURIComponent(longitude)}&localityLanguage=en`;
    const res = await fetch(url, { signal, headers: { Accept: 'application/json' } });
    if (!res.ok) return null;
    const data = (await res.json()) as BigDataCloudResponse;
    const adminNames = (data.localityInfo?.administrative ?? [])
      .map((a) => (a.name ?? '').trim())
      .filter(Boolean);
    const { stateName, isOutsideTamilNadu } = isStateOutsideTamilNadu(
      data.principalSubdivision,
      data.countryCode,
      adminNames.join(', '),
    );

    if (isOutsideTamilNadu) {
      return {
        formattedAddress: '',
        detectedDistrict: null,
        stateName,
        isOutsideTamilNadu: true,
      };
    }

    let detectedDistrict: TamilNaduDistrict | null = null;
    for (const candidate of [...adminNames, data.city, data.locality]) {
      detectedDistrict = resolveTamilNaduDistrict(candidate);
      if (detectedDistrict) break;
    }

    const parts = [data.locality, data.city, detectedDistrict]
      .map((p) => (p ?? '').trim())
      .filter((p, idx, arr) => p.length > 0 && arr.indexOf(p) === idx);

    return {
      formattedAddress: parts.join(', ').slice(0, 480),
      detectedDistrict,
      stateName,
      isOutsideTamilNadu: false,
    };
  } catch {
    return null;
  }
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
    if (res.ok) {
      const data = (await res.json()) as NominatimItem;
      const compact = buildCompactAddress(data);
      const resolvedDistrict = compact.isOutsideTamilNadu
        ? null
        : (compact.detectedDistrict ?? nearestDistrict);
      if (compact.address || resolvedDistrict || compact.isOutsideTamilNadu) {
        return {
          formattedAddress: compact.address,
          detectedDistrict: resolvedDistrict,
          stateName: compact.stateName,
          isOutsideTamilNadu: compact.isOutsideTamilNadu,
        };
      }
    }
  } catch {
    // Fall through to secondary reverse geocoder
  }

  const bdcFallback = await reverseGeocodeViaBigDataCloud(latitude, longitude, signal);
  if (bdcFallback) {
    return {
      formattedAddress: bdcFallback.formattedAddress,
      detectedDistrict: bdcFallback.isOutsideTamilNadu
        ? null
        : (bdcFallback.detectedDistrict ?? nearestDistrict),
      stateName: bdcFallback.stateName,
      isOutsideTamilNadu: bdcFallback.isOutsideTamilNadu,
    };
  }

  return nearestDistrict
    ? {
        formattedAddress: '',
        detectedDistrict: nearestDistrict,
        stateName: null,
        isOutsideTamilNadu: false,
      }
    : null;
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
    // Bias search cleanly inside Tamil Nadu's bounding box (left, top, right, bottom)
    const url = `https://nominatim.openstreetmap.org/search?format=jsonv2&q=${encodeURIComponent(
      q,
    )}&countrycodes=in&viewbox=76.15,13.60,80.40,8.00&bounded=1&limit=8&addressdetails=1&accept-language=en`;
    const res = await fetch(url, {
      signal,
      headers: { Accept: 'application/json' },
    });
    if (!res.ok) return [];
    const items = (await res.json()) as NominatimItem[];
    return items
      .map((item): GeocodeSearchHit | null => {
        const lat = Number(item.lat);
        const lon = Number(item.lon);
        if (!Number.isFinite(lat) || !Number.isFinite(lon)) return null;
        const compact = buildCompactAddress(item);
        if (compact.isOutsideTamilNadu) return null;
        return {
          displayName: item.display_name || compact.address,
          shortAddress: compact.address || item.display_name || `${lat.toFixed(5)}, ${lon.toFixed(5)}`,
          latitude: Number(lat.toFixed(6)),
          longitude: Number(lon.toFixed(6)),
          detectedDistrict:
            compact.detectedDistrict ?? findNearestTamilNaduDistrict(lat, lon),
          stateName: compact.stateName,
          isOutsideTamilNadu: false,
        };
      })
      .filter((x): x is GeocodeSearchHit => x !== null)
      .slice(0, 5);
  } catch {
    return [];
  }
}

export interface RoadRouteResult {
  distanceKm: number;
  durationMinutes: number;
  coordinates: [number, number][];
}

const roadRouteCache = new Map<string, RoadRouteResult>();
const MAX_ROUTE_CACHE_ENTRIES = 120;

export function buildGoogleMapsDirectionsUrl(
  originLat: number,
  originLon: number,
  destLat?: number | null,
  destLon?: number | null,
): string {
  if (
    typeof destLat === 'number' &&
    typeof destLon === 'number' &&
    Number.isFinite(destLat) &&
    Number.isFinite(destLon)
  ) {
    return `https://www.google.com/maps/dir/?api=1&origin=${encodeURIComponent(
      `${originLat.toFixed(6)},${originLon.toFixed(6)}`,
    )}&destination=${encodeURIComponent(
      `${destLat.toFixed(6)},${destLon.toFixed(6)}`,
    )}&travelmode=driving`;
  }
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
    `${originLat.toFixed(6)},${originLon.toFixed(6)}`,
  )}`;
}

export async function fetchRoadRoute(
  originLat: number,
  originLon: number,
  destLat: number,
  destLon: number,
  signal?: AbortSignal,
): Promise<RoadRouteResult | null> {
  if (
    !Number.isFinite(originLat) ||
    !Number.isFinite(originLon) ||
    !Number.isFinite(destLat) ||
    !Number.isFinite(destLon)
  ) {
    return null;
  }

  const cacheKey = `${originLat.toFixed(5)},${originLon.toFixed(5)}->${destLat.toFixed(5)},${destLon.toFixed(5)}`;
  const cached = roadRouteCache.get(cacheKey);
  if (cached) {
    return cached;
  }

  const controller = new AbortController();
  const onParentAbort = () => controller.abort();
  if (signal) {
    if (signal.aborted) return null;
    signal.addEventListener('abort', onParentAbort, { once: true });
  }
  const timeoutId = setTimeout(() => controller.abort(), 5000);

  try {
    const url = `https://router.project-osrm.org/route/v1/driving/${originLon.toFixed(
      6,
    )},${originLat.toFixed(6)};${destLon.toFixed(6)},${destLat.toFixed(
      6,
    )}?overview=full&geometries=geojson`;
    const res = await fetch(url, {
      signal: controller.signal,
      headers: { Accept: 'application/json' },
    });
    if (!res.ok) return null;

    const payload = (await res.json()) as {
      code?: string;
      routes?: Array<{
        distance?: number;
        duration?: number;
        geometry?: { coordinates?: Array<[number, number]> };
      }>;
    };
    const primaryRoute = payload.routes?.[0];
    if (payload.code !== 'Ok' || !primaryRoute) return null;

    const rawCoords = primaryRoute.geometry?.coordinates ?? [];
    const coordinates: [number, number][] = rawCoords
      .filter(
        (pair): pair is [number, number] =>
          Array.isArray(pair) &&
          pair.length >= 2 &&
          Number.isFinite(pair[0]) &&
          Number.isFinite(pair[1]),
      )
      .map(([lon, lat]) => [lat, lon]);

    const meters = typeof primaryRoute.distance === 'number' ? primaryRoute.distance : 0;
    const seconds = typeof primaryRoute.duration === 'number' ? primaryRoute.duration : 0;
    const distanceKm = meters < 50 ? 0 : Math.max(0.1, Math.round((meters / 1000) * 10) / 10);
    const durationMinutes = seconds <= 0 ? 1 : Math.max(1, Math.round(seconds / 60));

    const result: RoadRouteResult = {
      distanceKm,
      durationMinutes,
      coordinates,
    };

    if (roadRouteCache.size >= MAX_ROUTE_CACHE_ENTRIES) {
      const oldestKey = roadRouteCache.keys().next().value;
      if (oldestKey !== undefined) {
        roadRouteCache.delete(oldestKey);
      }
    }
    roadRouteCache.set(cacheKey, result);
    return result;
  } catch {
    return null;
  } finally {
    clearTimeout(timeoutId);
    signal?.removeEventListener('abort', onParentAbort);
  }
}
