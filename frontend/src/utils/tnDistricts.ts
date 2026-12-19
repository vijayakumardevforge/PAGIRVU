export const TAMIL_NADU_DISTRICTS = [
  'Ariyalur',
  'Chengalpattu',
  'Chennai',
  'Coimbatore',
  'Cuddalore',
  'Dharmapuri',
  'Dindigul',
  'Erode',
  'Kallakurichi',
  'Kancheepuram',
  'Kanniyakumari',
  'Karur',
  'Krishnagiri',
  'Madurai',
  'Mayiladuthurai',
  'Nagapattinam',
  'Namakkal',
  'Nilgiris',
  'Perambalur',
  'Pudukkottai',
  'Ramanathapuram',
  'Ranipet',
  'Salem',
  'Sivaganga',
  'Tenkasi',
  'Thanjavur',
  'Theni',
  'Thoothukudi',
  'Tiruchirappalli',
  'Tirunelveli',
  'Tirupathur',
  'Tiruppur',
  'Tiruvallur',
  'Tiruvannamalai',
  'Tiruvarur',
  'Vellore',
  'Viluppuram',
  'Virudhunagar',
] as const;

export type TamilNaduDistrict = (typeof TAMIL_NADU_DISTRICTS)[number];

/**
 * Approximate latitude/longitude coordinates for all 38 Tamil Nadu district headquarters,
 * used strictly to estimate road-corridor proximity for food donations.
 */
const DISTRICT_COORDINATES: Record<TamilNaduDistrict, readonly [number, number]> = {
  Ariyalur: [11.1401, 79.0786],
  Chengalpattu: [12.6921, 79.976],
  Chennai: [13.0827, 80.2707],
  Coimbatore: [11.0168, 76.9558],
  Cuddalore: [11.748, 79.7714],
  Dharmapuri: [12.1211, 78.1582],
  Dindigul: [10.3624, 77.9695],
  Erode: [11.341, 77.7172],
  Kallakurichi: [11.7383, 78.9639],
  Kancheepuram: [12.8342, 79.7036],
  Kanniyakumari: [8.0883, 77.5385],
  Karur: [10.9601, 78.0766],
  Krishnagiri: [12.5186, 78.2137],
  Madurai: [9.9252, 78.1198],
  Mayiladuthurai: [11.1018, 79.6524],
  Nagapattinam: [10.7672, 79.8449],
  Namakkal: [11.2189, 78.1674],
  Nilgiris: [11.4102, 76.695],
  Perambalur: [11.2342, 78.8807],
  Pudukkottai: [10.3833, 78.8001],
  Ramanathapuram: [9.3639, 78.8395],
  Ranipet: [12.927, 79.319],
  Salem: [11.6643, 78.146],
  Sivaganga: [9.8433, 78.4809],
  Tenkasi: [8.9598, 77.3161],
  Thanjavur: [10.787, 79.1378],
  Theni: [10.0104, 77.4768],
  Thoothukudi: [8.7642, 78.1348],
  Tiruchirappalli: [10.7905, 78.7047],
  Tirunelveli: [8.7139, 77.7567],
  Tirupathur: [12.495, 78.5678],
  Tiruppur: [11.1085, 77.3411],
  Tiruvallur: [13.1439, 79.9089],
  Tiruvannamalai: [12.2253, 79.0747],
  Tiruvarur: [10.7661, 79.6344],
  Vellore: [12.9165, 79.1325],
  Viluppuram: [11.9401, 79.4861],
  Virudhunagar: [9.568, 77.9624],
};

const ALIASES: Array<[RegExp, TamilNaduDistrict]> = [
  [/\bkanyakumari\b|\bnagercoil\b/i, 'Kanniyakumari'],
  [/\bkanchipuram\b/i, 'Kancheepuram'],
  [/\btrichy\b|\btiruchirapalli\b/i, 'Tiruchirappalli'],
  [/\btuticorin\b/i, 'Thoothukudi'],
  [/\bvillupuram\b/i, 'Viluppuram'],
  [/\bthiruvarur\b/i, 'Tiruvarur'],
  [/\bthiruvannamalai\b/i, 'Tiruvannamalai'],
  [/\bthiruvallur\b/i, 'Tiruvallur'],
  [/\booty\b|\budhagamandalam\b|\bnilgiris\b/i, 'Nilgiris'],
  [/\btirupattur\b/i, 'Tirupathur'],
  [/\btirupur\b/i, 'Tiruppur'],
  [/\bsivagangai\b/i, 'Sivaganga'],
];

export function isTamilNaduDistrict(value?: string | null): value is TamilNaduDistrict {
  if (!value) return false;
  return (TAMIL_NADU_DISTRICTS as readonly string[]).includes(value.trim());
}

export function resolveTamilNaduDistrict(input?: string | null): TamilNaduDistrict | null {
  if (!input) return null;
  const trimmed = input.trim();
  const exact = TAMIL_NADU_DISTRICTS.find(
    (d) => d.toLowerCase() === trimmed.toLowerCase(),
  );
  if (exact) return exact;

  const segments = trimmed
    .split(/[,|]+/)
    .map((s) => s.trim())
    .filter(Boolean)
    .reverse();
  const districtsLongestFirst = [...TAMIL_NADU_DISTRICTS].sort((a, b) => b.length - a.length);

  for (const segment of segments) {
    const segExact = TAMIL_NADU_DISTRICTS.find(
      (d) => d.toLowerCase() === segment.toLowerCase(),
    );
    if (segExact) return segExact;

    for (const d of districtsLongestFirst) {
      const escaped = d.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      if (new RegExp(`\\b${escaped}\\b`, 'i').test(segment)) {
        return d;
      }
    }
    for (const [pattern, district] of ALIASES) {
      if (pattern.test(segment)) return district;
    }
  }

  for (const d of districtsLongestFirst) {
    const escaped = d.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    if (new RegExp(`\\b${escaped}\\b`, 'i').test(trimmed)) {
      return d;
    }
  }
  for (const [pattern, district] of ALIASES) {
    if (pattern.test(trimmed)) return district;
  }
  return null;
}

function haversineKm(a: readonly [number, number], b: readonly [number, number]): number {
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const earthRadiusKm = 6371;
  const dLat = toRad(b[0] - a[0]);
  const dLon = toRad(b[1] - a[1]);
  const lat1 = toRad(a[0]);
  const lat2 = toRad(b[0]);
  const sinDLat = Math.sin(dLat / 2);
  const sinDLon = Math.sin(dLon / 2);
  const h =
    sinDLat * sinDLat + Math.cos(lat1) * Math.cos(lat2) * sinDLon * sinDLon;
  return 2 * earthRadiusKm * Math.asin(Math.min(1, Math.sqrt(h)));
}

export const DEFAULT_TAMIL_NADU_CENTER: readonly [number, number] = [11.1271, 78.6569];

export function getTamilNaduDistrictCenter(
  districtName?: string | null,
): readonly [number, number] {
  const resolved = resolveTamilNaduDistrict(districtName);
  if (resolved) {
    return DISTRICT_COORDINATES[resolved];
  }
  return DEFAULT_TAMIL_NADU_CENTER;
}

/**
 * Estimates which of the 38 Tamil Nadu districts is nearest to a coordinate pair inside Tamil Nadu
 * as an offline fallback when Nominatim omits state_district or is unreachable.
 */
export function findNearestTamilNaduDistrict(
  latitude?: number | null,
  longitude?: number | null,
): TamilNaduDistrict | null {
  if (
    typeof latitude !== 'number' ||
    typeof longitude !== 'number' ||
    !Number.isFinite(latitude) ||
    !Number.isFinite(longitude)
  ) {
    return null;
  }
  // Stay within Tamil Nadu bounding envelope so coordinates outside TN are not forced into a TN district
  if (latitude < 7.5 || latitude > 13.8 || longitude < 76.0 || longitude > 80.6) {
    return null;
  }
  let bestDistrict: TamilNaduDistrict | null = null;
  let bestKm = Infinity;
  for (const district of TAMIL_NADU_DISTRICTS) {
    const km = haversineKm([latitude, longitude], DISTRICT_COORDINATES[district]);
    if (km < bestKm) {
      bestKm = km;
      bestDistrict = district;
    }
  }
  return bestDistrict;
}

export function haversineDistanceKm(
  lat1?: number | null,
  lon1?: number | null,
  lat2?: number | null,
  lon2?: number | null,
): number | null {
  if (
    typeof lat1 !== 'number' ||
    typeof lon1 !== 'number' ||
    typeof lat2 !== 'number' ||
    typeof lon2 !== 'number' ||
    !Number.isFinite(lat1) ||
    !Number.isFinite(lon1) ||
    !Number.isFinite(lat2) ||
    !Number.isFinite(lon2)
  ) {
    return null;
  }
  if (Math.abs(lat1) > 90 || Math.abs(lat2) > 90 || Math.abs(lon1) > 180 || Math.abs(lon2) > 180) {
    return null;
  }
  const km = haversineKm([lat1, lon1], [lat2, lon2]);
  return Math.round(km * 10) / 10;
}

export interface FoodDistrictDistanceEstimate {
  providerDistrict: string;
  ngoDistrict: string;
  distanceKm: number | null;
  isSameDistrict: boolean;
  distanceSource: 'EXACT_GPS' | 'DISTRICT_CENTER' | 'UNAVAILABLE';
}

export interface FoodExactCoordinatesInput {
  providerLat?: number | null;
  providerLon?: number | null;
  ngoLat?: number | null;
  ngoLon?: number | null;
}

/**
 * Computes straight-line distance in km between Provider/Food location and Trust/NGO location.
 * Prioritizes exact pinned GPS coordinates (even within the same district) and cleanly falls back
 * to Tamil Nadu district headquarters coordinates whenever either pin is absent.
 */
export function estimateFoodDistanceBetweenDistricts(
  providerCityOrLocation?: string | null,
  ngoCityOrLocation?: string | null,
  exactCoords?: FoodExactCoordinatesInput,
): FoodDistrictDistanceEstimate {
  const pDistrict = resolveTamilNaduDistrict(providerCityOrLocation);
  const nDistrict = resolveTamilNaduDistrict(ngoCityOrLocation);

  const providerDistrict = pDistrict ?? (providerCityOrLocation?.trim() || 'Unspecified');
  const ngoDistrict = nDistrict ?? (ngoCityOrLocation?.trim() || 'Unspecified');
  const normalizedSame =
    pDistrict && nDistrict
      ? pDistrict === nDistrict
      : providerDistrict.toLowerCase() === ngoDistrict.toLowerCase() &&
        providerDistrict !== 'Unspecified';

  const exactKm = haversineDistanceKm(
    exactCoords?.providerLat,
    exactCoords?.providerLon,
    exactCoords?.ngoLat,
    exactCoords?.ngoLon,
  );
  if (exactKm !== null) {
    return {
      providerDistrict,
      ngoDistrict,
      distanceKm: exactKm,
      isSameDistrict: normalizedSame,
      distanceSource: 'EXACT_GPS',
    };
  }

  if (pDistrict && nDistrict) {
    if (pDistrict === nDistrict) {
      return {
        providerDistrict: pDistrict,
        ngoDistrict: nDistrict,
        distanceKm: 0,
        isSameDistrict: true,
        distanceSource: 'DISTRICT_CENTER',
      };
    }
    const km = Math.round(
      haversineKm(DISTRICT_COORDINATES[pDistrict], DISTRICT_COORDINATES[nDistrict]),
    );
    return {
      providerDistrict: pDistrict,
      ngoDistrict: nDistrict,
      distanceKm: Math.max(1, km),
      isSameDistrict: false,
      distanceSource: 'DISTRICT_CENTER',
    };
  }

  return {
    providerDistrict,
    ngoDistrict,
    distanceKm: normalizedSame ? 0 : null,
    isSameDistrict: normalizedSame,
    distanceSource: normalizedSame ? 'DISTRICT_CENTER' : 'UNAVAILABLE',
  };
}
