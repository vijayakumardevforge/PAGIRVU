import React, { useEffect, useRef, useState } from 'react';
import L from 'leaflet';
import {
  AlertCircle,
  CheckCircle2,
  Crosshair,
  ExternalLink,
  Loader2,
  MapPin,
  RotateCcw,
  Route,
  Search,
  Trash2,
} from 'lucide-react';
import { trText, useLanguage } from '../../context/LanguageContext';
import {
  buildGoogleMapsDirectionsUrl,
  fetchRoadRoute,
  GeocodeSearchHit,
  ReverseGeocodeResult,
  reverseGeocodeCoordinates,
  RoadRouteResult,
  searchTamilNaduPlaces,
} from '../../utils/geocoding';
import {
  findNearestTamilNaduDistrict,
  getTamilNaduDistrictCenter,
  TamilNaduDistrict,
} from '../../utils/tnDistricts';

function createPinIcon(colorHex: string, ringHex: string, label?: string): L.DivIcon {
  const safeLabel = label ? label.replace(/[<>&"]/g, '') : '';
  return L.divIcon({
    className: 'pg-leaflet-pin',
    iconSize: [30, 38],
    iconAnchor: [15, 36],
    popupAnchor: [0, -32],
    html: `
      <div style="display:flex;flex-direction:column;align-items:center;pointer-events:auto;" title="${safeLabel}">
        <svg width="28" height="36" viewBox="0 0 28 36" fill="none" xmlns="http://www.w3.org/2000/svg" style="filter:drop-shadow(0 2px 4px rgba(0,0,0,0.28));">
          <path d="M14 1.5C7.1 1.5 1.5 7.1 1.5 14C1.5 23.2 14 34.5 14 34.5C14 34.5 26.5 23.2 26.5 14C26.5 7.1 20.9 1.5 14 1.5Z" fill="${colorHex}" stroke="#FFFFFF" stroke-width="2.2"/>
          <circle cx="14" cy="14" r="5.2" fill="${ringHex}"/>
        </svg>
      </div>
    `,
  });
}

function hasValidCoords(lat?: number | null, lon?: number | null): lat is number {
  return (
    typeof lat === 'number' &&
    typeof lon === 'number' &&
    Number.isFinite(lat) &&
    Number.isFinite(lon) &&
    Math.abs(lat) <= 90 &&
    Math.abs(lon) <= 180
  );
}

interface LocationPickerMapProps {
  district?: string | null;
  districtLocked?: boolean;
  latitude: number | null;
  longitude: number | null;
  onChange: (lat: number | null, lon: number | null) => void;
  currentAddress?: string;
  onAddressDetected?: (addressText: string) => void;
  onDistrictDetected?: (district: TamilNaduDistrict) => void;
  title?: string;
  subtitle?: string;
  pinLabel?: string;
  orgSavedCoords?: { latitude?: number | null; longitude?: number | null } | null;
  textOnlyHelper?: boolean;
  heightClass?: string;
}

export const AddressCheckBanner: React.FC<{
  visible: boolean;
  detectedDistrict?: string | null;
}> = ({ visible, detectedDistrict }) => {
  const { tr } = useLanguage();
  if (!visible) return null;
  return (
    <p className="mt-1.5 flex items-start gap-1.5 rounded-lg border border-amber-200 bg-amber-50 px-2.5 py-1.5 text-[11px] font-medium text-amber-950">
      <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-700" />
      <span>
        {tr('Location filled from map', 'Map மூலம் முகவரி நிரப்பப்பட்டது')}
        {detectedDistrict
          ? tr(` (${detectedDistrict} District selected)`, ` (${detectedDistrict} மாவட்டம் தேர்வு செய்யப்பட்டது)`)
          : ''}{' '}
        {tr(
          '— please make sure your address and district in the text box above are correct before continuing, or edit it manually.',
          '— மேலே உள்ள முகவரி மற்றும் மாவட்டம் சரியானதா எனச் சரிபார்க்கவும்; தேவையென்றால் மாற்றிக்கொள்ளலாம்.',
        )}
      </span>
    </p>
  );
};

export const LocationPickerMap: React.FC<LocationPickerMapProps> = ({
  district,
  districtLocked = false,
  latitude,
  longitude,
  onChange,
  currentAddress,
  onAddressDetected,
  onDistrictDetected,
  title,
  subtitle,
  pinLabel = 'Selected Location',
  orgSavedCoords,
  textOnlyHelper = false,
  heightClass = 'h-60',
}) => {
  const { tr } = useLanguage();
  const resolvedTitle = title ?? tr('Pin Exact Location on Map (Optional)', 'Map-ல் சரியான இடத்தைக் குறிக்கவும் (விருப்பம்)');
  const resolvedSubtitle =
    subtitle ??
    tr(
      'Click "Use Current Location", search a place, or click/drag the pin on the map for accurate distance matching.',
      'துல்லியமான தூரக் கணக்கீட்டுக்கு "Use Current Location" அழுத்தவும், இடத்தைத் தேடவும் அல்லது Map-ல் Pin வைக்கவும்.',
    );
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<L.Map | null>(null);
  const markerRef = useRef<L.Marker | null>(null);
  const accuracyCircleRef = useRef<L.Circle | null>(null);

  const onChangeRef = useRef(onChange);
  onChangeRef.current = onChange;
  const currentAddressRef = useRef(currentAddress);
  currentAddressRef.current = currentAddress;
  const onAddressDetectedRef = useRef(onAddressDetected);
  onAddressDetectedRef.current = onAddressDetected;
  const onDistrictDetectedRef = useRef(onDistrictDetected);
  onDistrictDetectedRef.current = onDistrictDetected;
  const districtRef = useRef(district);
  districtRef.current = district;
  const districtLockedRef = useRef(districtLocked);
  districtLockedRef.current = districtLocked;
  const latitudeRef = useRef<number | null | undefined>(latitude);
  latitudeRef.current = latitude;
  const longitudeRef = useRef<number | null | undefined>(longitude);
  longitudeRef.current = longitude;
  const lastAutoAddressRef = useRef<string>('');
  const watchIdRef = useRef<number | null>(null);
  const watchTimerRef = useRef<number | null>(null);

  const stopGeoWatch = () => {
    if (watchTimerRef.current !== null) {
      window.clearTimeout(watchTimerRef.current);
      watchTimerRef.current = null;
    }
    if (watchIdRef.current !== null && typeof navigator !== 'undefined' && navigator.geolocation) {
      navigator.geolocation.clearWatch(watchIdRef.current);
      watchIdRef.current = null;
    }
  };

  const [locating, setLocating] = useState(false);
  const [resolvingAddress, setResolvingAddress] = useState(false);
  const [geoMessage, setGeoMessage] = useState<{
    tone: 'info' | 'success' | 'error';
    text: string;
  } | null>(null);

  const [searchText, setSearchText] = useState('');
  const [searching, setSearching] = useState(false);
  const [searchResults, setSearchResults] = useState<GeocodeSearchHit[]>([]);
  const [accuracyMeters, setAccuracyMeters] = useState<number | null>(null);
  const reverseSeqRef = useRef(0);

  const isPinned = hasValidCoords(latitude, longitude);
  const hasOrgSaved = hasValidCoords(orgSavedCoords?.latitude, orgSavedCoords?.longitude);

  const applyDistrictFromMap = (detectedDistrict: TamilNaduDistrict | null | undefined) => {
    if (!detectedDistrict) return null;
    if (!districtLockedRef.current && onDistrictDetectedRef.current) {
      onDistrictDetectedRef.current(detectedDistrict);
      return detectedDistrict;
    }
    return detectedDistrict;
  };

  const applyReverseAddress = async (
    lat: number,
    lon: number,
    forceFill: boolean,
    rollbackCoords?: { lat: number; lon: number } | null,
    preloadedResult?: ReverseGeocodeResult | null,
    fallbackSuccessMessage?: string,
  ): Promise<boolean> => {
    const reqSeq = ++reverseSeqRef.current;
    let result = preloadedResult ?? null;
    if (!result) {
      setResolvingAddress(true);
      result = await reverseGeocodeCoordinates(lat, lon);
      if (reqSeq !== reverseSeqRef.current) {
        return false;
      }
      setResolvingAddress(false);
    }

    if (reqSeq !== reverseSeqRef.current) {
      return false;
    }

    if (result?.isOutsideTamilNadu) {
      setAccuracyMeters(null);
      if (rollbackCoords) {
        onChangeRef.current(rollbackCoords.lat, rollbackCoords.lon);
        markerRef.current?.setLatLng([rollbackCoords.lat, rollbackCoords.lon]);
      } else {
        onChangeRef.current(null, null);
        const center = getTamilNaduDistrictCenter(districtRef.current);
        mapRef.current?.setView([center[0], center[1]], districtRef.current ? 12 : 7, { animate: true });
      }
      setGeoMessage({
        tone: 'error',
        text: `Selected location fell in ${result.stateName || 'a neighbouring state'} outside Tamil Nadu. Pagirvu operates only within Tamil Nadu — please search a Tamil Nadu place or click inside the Tamil Nadu map.`,
      });
      return false;
    }

    const detectedDist =
      result?.detectedDistrict ?? findNearestTamilNaduDistrict(lat, lon);
    applyDistrictFromMap(detectedDist);

    const currentTrimmed = (currentAddressRef.current ?? '').trim();
    const canReplaceAddress =
      forceFill ||
      currentTrimmed.length === 0 ||
      (lastAutoAddressRef.current.length > 0 && currentTrimmed === lastAutoAddressRef.current);

    if (result?.formattedAddress && onAddressDetectedRef.current && canReplaceAddress) {
      lastAutoAddressRef.current = result.formattedAddress.trim();
      onAddressDetectedRef.current(result.formattedAddress);
      const lockedMismatch =
        districtLockedRef.current &&
        detectedDist &&
        districtRef.current &&
        detectedDist.toLowerCase() !== districtRef.current.trim().toLowerCase();
      setGeoMessage({
        tone: lockedMismatch ? 'info' : 'success',
        text: lockedMismatch
          ? `Address updated in the text box above. Note: GPS detected ${detectedDist}, while your registered district remains locked to ${districtRef.current}. Make sure your location in the text box is correct.`
          : `Address${detectedDist && !districtLockedRef.current ? ` & District (${detectedDist})` : ''} updated from map pin. Please make sure your location is correct in the address box above.`,
      });
    } else if (forceFill) {
      setGeoMessage({
        tone: 'info',
        text: 'Coordinates saved. Reverse lookup could not read street name here — please check and type your exact address in the text box above.',
      });
    } else if (fallbackSuccessMessage) {
      setGeoMessage({
        tone: 'success',
        text: fallbackSuccessMessage,
      });
    } else if (detectedDist && !districtLockedRef.current) {
      setGeoMessage({
        tone: 'info',
        text: `Tamil Nadu District set to ${detectedDist}. Please make sure the address text box above is accurate (or click "Fill Address from Pin").`,
      });
    }
    return true;
  };

  const handleManualPinMove = (nextLat: number, nextLon: number) => {
    const prevLat = latitudeRef.current;
    const prevLon = longitudeRef.current;
    const rollbackCoords =
      hasValidCoords(prevLat, prevLon) && typeof prevLon === 'number'
        ? { lat: prevLat, lon: prevLon }
        : null;
    setAccuracyMeters(null);
    setGeoMessage(null);
    onChangeRef.current(nextLat, nextLon);
    void applyReverseAddress(nextLat, nextLon, false, rollbackCoords);
  };

  const handleManualPinMoveRef = useRef(handleManualPinMove);
  handleManualPinMoveRef.current = handleManualPinMove;

  // Initialize Leaflet map once
  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;

    const initialCenter = isPinned
      ? ([latitude, longitude] as [number, number])
      : ([...getTamilNaduDistrictCenter(district)] as [number, number]);
    const initialZoom = isPinned ? 15 : 12;

    const map = L.map(containerRef.current, {
      center: initialCenter,
      zoom: initialZoom,
      zoomControl: true,
      scrollWheelZoom: false,
    });

    L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
      maxZoom: 19,
      attribution: '&copy; OpenStreetMap contributors',
    }).addTo(map);

    map.on('click', (e: L.LeafletMouseEvent) => {
      const nextLat = Number(e.latlng.lat.toFixed(6));
      const nextLon = Number(e.latlng.lng.toFixed(6));
      handleManualPinMoveRef.current(nextLat, nextLon);
    });

    mapRef.current = map;

    const resizeObserver =
      typeof ResizeObserver !== 'undefined'
        ? new ResizeObserver(() => {
            map.invalidateSize({ animate: false });
          })
        : null;
    if (resizeObserver && containerRef.current) {
      resizeObserver.observe(containerRef.current);
    }

    const timerId = window.setTimeout(() => map.invalidateSize({ animate: false }), 120);

    return () => {
      stopGeoWatch();
      window.clearTimeout(timerId);
      resizeObserver?.disconnect();
      map.remove();
      mapRef.current = null;
      markerRef.current = null;
      accuracyCircleRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Re-center on Tamil Nadu District change when user has NOT pinned coordinates yet
  useEffect(() => {
    const map = mapRef.current;
    if (!map || isPinned) return;
    const center = getTamilNaduDistrictCenter(district);
    map.setView([center[0], center[1]], district ? 12 : 7, { animate: true });
  }, [district, isPinned]);

  // Sync draggable pin & accuracy circle whenever coordinates change
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    if (!isPinned || latitude == null || longitude == null) {
      if (markerRef.current) {
        markerRef.current.remove();
        markerRef.current = null;
      }
      if (accuracyCircleRef.current) {
        accuracyCircleRef.current.remove();
        accuracyCircleRef.current = null;
      }
      return;
    }

    const latlng: [number, number] = [latitude, longitude];
    if (!markerRef.current) {
      const marker = L.marker(latlng, {
        draggable: true,
        icon: createPinIcon('#126B43', '#FFFFFF', pinLabel),
      }).addTo(map);
      marker.bindTooltip(`${pinLabel} (Drag to adjust)`, { direction: 'top', offset: [0, -28] });
      marker.on('dragend', () => {
        const pos = marker.getLatLng();
        const nextLat = Number(pos.lat.toFixed(6));
        const nextLon = Number(pos.lng.toFixed(6));
        handleManualPinMoveRef.current(nextLat, nextLon);
      });
      markerRef.current = marker;
    } else {
      markerRef.current.setLatLng(latlng);
    }

    if (accuracyMeters && accuracyMeters > 0) {
      if (!accuracyCircleRef.current) {
        accuracyCircleRef.current = L.circle(latlng, {
          radius: accuracyMeters,
          color: '#126B43',
          fillColor: '#126B43',
          fillOpacity: 0.12,
          weight: 1.5,
        }).addTo(map);
      } else {
        accuracyCircleRef.current.setLatLng(latlng);
        accuracyCircleRef.current.setRadius(accuracyMeters);
      }
    } else if (accuracyCircleRef.current) {
      accuracyCircleRef.current.remove();
      accuracyCircleRef.current = null;
    }

    map.setView(latlng, Math.max(map.getZoom(), 15), { animate: true });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [latitude, longitude, isPinned, accuracyMeters]);

  const handleUseCurrentLocation = () => {
    if (typeof navigator === 'undefined' || !navigator.geolocation) {
      setGeoMessage({
        tone: 'error',
        text: 'Your browser does not support GPS location access. Click or search on the map instead.',
      });
      return;
    }

    stopGeoWatch();
    setSearchResults([]);
    setLocating(true);
    setGeoMessage({
      tone: 'info',
      text: 'Requesting accurate location from your browser… click Allow if prompted (refining GPS/Wi-Fi signal).',
    });

    let bestPosition: GeolocationPosition | null = null;
    let finished = false;

    const finalizeBestPosition = async () => {
      if (finished) return;
      finished = true;
      stopGeoWatch();

      if (!bestPosition) {
        setLocating(false);
        setGeoMessage({
          tone: 'error',
          text: 'Could not read current location. Click directly on the map or search your venue.',
        });
        return;
      }

      const nextLat = Number(bestPosition.coords.latitude.toFixed(6));
      const nextLon = Number(bestPosition.coords.longitude.toFixed(6));
      const acc = Math.round(bestPosition.coords.accuracy || 0);

      setResolvingAddress(true);
      const result = await reverseGeocodeCoordinates(nextLat, nextLon);
      setResolvingAddress(false);
      setLocating(false);

      if (result?.isOutsideTamilNadu) {
        setAccuracyMeters(null);
        if (!hasValidCoords(latitudeRef.current, longitudeRef.current)) {
          const center = getTamilNaduDistrictCenter(districtRef.current);
          mapRef.current?.setView([center[0], center[1]], districtRef.current ? 12 : 7, { animate: true });
        }
        const accLabel = acc > 0 ? ` (±${acc >= 1000 ? `${(acc / 1000).toFixed(1)} km` : `${acc} m`})` : '';
        setGeoMessage({
          tone: 'error',
          text: `Your browser returned an approximate ISP network location${accLabel} in ${result.stateName || 'a neighbouring state'} outside Tamil Nadu. Your map stays in ${districtRef.current || 'Tamil Nadu'} — please search your street in the search box above or click your exact spot on the map.`,
        });
        return;
      }

      if (acc > 15000) {
        setGeoMessage({
          tone: 'error',
          text: `Your browser only returned a coarse ISP network estimate (±${(acc / 1000).toFixed(1)} km), which is too imprecise to pin your exact street. Please search your locality in the search box above or click directly on the map.`,
        });
        return;
      }

      setAccuracyMeters(acc > 10 && acc <= 5000 ? acc : null);
      onChangeRef.current(nextLat, nextLon);

      const fallbackMsg =
        acc > 150
          ? `Current location pinned (±${acc} m desktop Wi-Fi estimate). Drag the green pin if needed and make sure your address box above is correct.`
          : `Current GPS location pinned (±${acc || 20} m accuracy). Please verify your address text box above is exact.`;

      await applyReverseAddress(nextLat, nextLon, false, null, result, fallbackMsg);
    };

    watchIdRef.current = navigator.geolocation.watchPosition(
      (position) => {
        if (finished) return;
        const incomingAcc =
          position.coords.accuracy && position.coords.accuracy > 0
            ? position.coords.accuracy
            : Number.MAX_SAFE_INTEGER;
        const bestAcc =
          bestPosition?.coords.accuracy && bestPosition.coords.accuracy > 0
            ? bestPosition.coords.accuracy
            : Number.MAX_SAFE_INTEGER;

        if (!bestPosition || incomingAcc < bestAcc) {
          bestPosition = position;
        }

        if (incomingAcc <= 120) {
          void finalizeBestPosition();
          return;
        }

        if (watchTimerRef.current === null) {
          watchTimerRef.current = window.setTimeout(() => {
            void finalizeBestPosition();
          }, 2800);
        }
      },
      (err) => {
        if (finished) return;
        if (bestPosition) {
          void finalizeBestPosition();
          return;
        }
        finished = true;
        stopGeoWatch();
        setLocating(false);
        let msg = 'Could not read current location. Click directly on the map or search your venue.';
        if (err.code === err.PERMISSION_DENIED) {
          msg =
            'Browser location permission was blocked. Enable location permission near the address bar to Allow, or click/search on the map.';
        } else if (err.code === err.TIMEOUT) {
          msg = 'Location request timed out. Try again or pick your exact spot on the map.';
        }
        setGeoMessage({ tone: 'error', text: msg });
      },
      {
        enableHighAccuracy: true,
        timeout: 14000,
        maximumAge: 0,
      },
    );
  };

  const handlePlaceSearch = async () => {
    if (searchText.trim().length < 3) {
      setGeoMessage({
        tone: 'info',
        text: 'Enter at least 3 characters (street, hall name, or area) to search.',
      });
      return;
    }
    setSearching(true);
    setGeoMessage(null);
    const hits = await searchTamilNaduPlaces(searchText, district);
    setSearching(false);
    setSearchResults(hits);
    if (hits.length === 0) {
      setGeoMessage({
        tone: 'info',
        text: 'No matching places found. Try a broader locality name or click directly on the map.',
      });
    }
  };

  const selectSearchHit = (hit: GeocodeSearchHit) => {
    if (hit.isOutsideTamilNadu) {
      setSearchResults([]);
      setGeoMessage({
        tone: 'error',
        text: `Search result falls in ${hit.stateName || 'another state'} outside Tamil Nadu. Please choose a location within Tamil Nadu.`,
      });
      return;
    }
    setAccuracyMeters(null);
    onChange(hit.latitude, hit.longitude);
    setSearchResults([]);
    setSearchText(hit.shortAddress);
    const detectedDist =
      hit.detectedDistrict ?? findNearestTamilNaduDistrict(hit.latitude, hit.longitude);
    applyDistrictFromMap(detectedDist);
    const currentTrimmed = (currentAddress ?? '').trim();
    const canReplace =
      currentTrimmed.length === 0 ||
      (lastAutoAddressRef.current.length > 0 && currentTrimmed === lastAutoAddressRef.current);
    if (onAddressDetected && canReplace) {
      lastAutoAddressRef.current = hit.shortAddress.trim();
      onAddressDetected(hit.shortAddress);
    }
    setGeoMessage({
      tone: 'success',
      text: `Map moved to searched place${detectedDist && !districtLocked ? ` (${detectedDist} District)` : ''}. Please make sure the address text box above is correct.`,
    });
  };

  return (
    <div className="rounded-xl border border-[#DCE4DF] bg-[#F8FAF8] p-3.5 space-y-3">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <p className="text-xs font-semibold text-[#182329] inline-flex items-center gap-1.5">
            <MapPin className="h-3.5 w-3.5 text-[#126B43]" />
            <span>{resolvedTitle}</span>
          </p>
          <p className="mt-0.5 text-[11px] text-[#64716D]">{resolvedSubtitle}</p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={handleUseCurrentLocation}
            disabled={locating}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#126B43] px-3 py-1.5 text-xs font-semibold text-white shadow-sm hover:bg-[#0E5837] disabled:opacity-60"
          >
            {locating ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <Crosshair className="h-3.5 w-3.5" />
            )}
            {locating
              ? tr('Locating...', 'இடம் தேடப்படுகிறது...')
              : tr('Use Current Location', 'தற்போதைய இடம் (Location)')}
          </button>

          {hasOrgSaved && orgSavedCoords && (
            <button
              type="button"
              onClick={() => {
                setAccuracyMeters(null);
                onChange(
                  Number(orgSavedCoords.latitude!.toFixed(6)),
                  Number(orgSavedCoords.longitude!.toFixed(6)),
                );
                setGeoMessage({
                  tone: 'success',
                  text: trText(
                    'Reset pickup pin to your saved Organisation location.',
                    'உங்கள் நிறுவனத்தின் சேமிக்கப்பட்ட Pin இடத்திற்கு மாற்றப்பட்டது.',
                  ),
                });
              }}
              className="inline-flex items-center gap-1 rounded-lg border border-[#D8DFDA] bg-white px-2.5 py-1.5 text-xs font-medium text-[#182329] hover:border-[#126B43]"
            >
              <RotateCcw className="h-3.5 w-3.5 text-[#126B43]" />
              {tr('Use Org Pin', 'நிறுவன Pin பயன்படுத்து')}
            </button>
          )}

          {isPinned && !textOnlyHelper && (
            <button
              type="button"
              onClick={() => {
                setAccuracyMeters(null);
                onChange(null, null);
                setGeoMessage(null);
              }}
              className="inline-flex items-center gap-1 rounded-lg border border-rose-200 bg-white px-2.5 py-1.5 text-xs font-medium text-rose-700 hover:bg-rose-50"
            >
              <Trash2 className="h-3.5 w-3.5" />
              {tr('Clear Pin', 'Pin நீக்கு')}
            </button>
          )}
        </div>
      </div>

      {/* Place Search Row */}
      <div className="relative">
        <div className="flex gap-2">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-2.5 top-2.5 h-3.5 w-3.5 text-[#7E8985]" />
            <input
              type="text"
              value={searchText}
              onChange={(e) => setSearchText(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  void handlePlaceSearch();
                }
              }}
              placeholder={tr(
                `Search street, hall or landmark${district ? ` in ${district}` : ''}...`,
                `${district ? `${district}-ல் ` : ''}தெரு, மண்டபம் அல்லது இடம் தேடுக...`,
              )}
              className="h-8 w-full rounded-lg border border-[#D8DFDA] bg-white pl-8 pr-3 text-xs text-[#182329] placeholder:text-[#8B9792] focus:border-[#126B43] focus:outline-none"
            />
          </div>
          <button
            type="button"
            onClick={() => void handlePlaceSearch()}
            disabled={searching}
            className="h-8 rounded-lg border border-[#D8DFDA] bg-white px-3 text-xs font-medium text-[#182329] hover:border-[#126B43] hover:text-[#126B43] disabled:opacity-60"
          >
            {searching ? tr('Searching...', 'தேடுகிறது...') : tr('Find', 'தேடு')}
          </button>
          {isPinned && latitude != null && longitude != null && onAddressDetected && (
            <button
              type="button"
              disabled={resolvingAddress}
              onClick={() => void applyReverseAddress(latitude, longitude, true)}
              className="h-8 rounded-lg border border-[#C6E6CC] bg-[#DFF2E3] px-3 text-xs font-semibold text-[#176B3C] hover:bg-[#CCEAD3] disabled:opacity-60"
            >
              {resolvingAddress
                ? tr('Reading...', 'படிக்கிறது...')
                : tr('Fill Address from Pin', 'Pin-லிருந்து முகவரி எடு')}
            </button>
          )}
        </div>

        {searchResults.length > 0 && (
          <div className="mt-1.5 max-h-44 overflow-y-auto rounded-lg border border-[#D8DFDA] bg-white shadow-md divide-y divide-[#F1F5F3]">
            {searchResults.map((hit, idx) => (
              <button
                key={`${hit.latitude}-${hit.longitude}-${idx}`}
                type="button"
                onClick={() => selectSearchHit(hit)}
                className="flex w-full items-start gap-2 px-3 py-2 text-left text-xs hover:bg-[#F2FAF5]"
              >
                <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#126B43]" />
                <div className="min-w-0">
                  <p className="font-semibold text-[#182329] truncate">{hit.shortAddress}</p>
                  <p className="text-[11px] text-[#64716D] truncate">{hit.displayName}</p>
                </div>
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Inline Feedback Banner */}
      {geoMessage && (
        <div
          className={`rounded-lg border px-3 py-2 text-[11px] leading-snug ${
            geoMessage.tone === 'error'
              ? 'border-rose-200 bg-rose-50 text-rose-800'
              : geoMessage.tone === 'success'
                ? 'border-[#C6E6CC] bg-[#F2FAF5] text-[#176B3C]'
                : 'border-[#DCE2DE] bg-white text-[#46524E]'
          }`}
        >
          {geoMessage.text}
        </div>
      )}

      {/* Leaflet Interactive Map Canvas */}
      <div className="pg-leaflet-wrapper rounded-lg border border-[#D8DFDA] overflow-hidden bg-[#EEF3EF]">
        <div ref={containerRef} className={`w-full ${heightClass}`} />
      </div>

      {/* Coordinate Status Footer */}
      {!textOnlyHelper && (
        <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-[#5B6763]">
          {isPinned && latitude != null && longitude != null ? (
            <span className="inline-flex items-center gap-1.5 font-medium text-[#176B3C]">
              <CheckCircle2 className="h-3.5 w-3.5" />
              {tr('Exact GPS Pin Active:', 'துல்லிய GPS Pin செயல்பாட்டில்:')}{' '}
              <span className="font-mono font-semibold">
                {latitude.toFixed(5)}, {longitude.toFixed(5)}
              </span>
            </span>
          ) : (
            <span>
              {tr('No exact GPS pin set yet — distance calculation uses', 'துல்லிய GPS Pin இன்னும் இல்லை —')}{' '}
              <strong>{district || tr('District', 'மாவட்டம்')}</strong>{' '}
              {tr('fallback.', 'மையம் பயன்படுத்தப்படும்.')}
            </span>
          )}
          <span className="text-[10.5px] text-[#7E8985]">
            {tr('Click anywhere on map or drag marker to adjust', 'Map-ல் எங்கும் தட்டவும் அல்லது Pin-ஐ இழுக்கவும்')}
          </span>
        </div>
      )}
    </div>
  );
};

interface DualPinRouteMapProps {
  primaryPin?: {
    latitude?: number | null;
    longitude?: number | null;
    label: string;
    color?: 'green' | 'blue';
  } | null;
  secondaryPin?: {
    latitude?: number | null;
    longitude?: number | null;
    label: string;
    color?: 'green' | 'blue';
  } | null;
  fallbackDistrict?: string | null;
  heightClass?: string;
  onRoadRouteLoaded?: (route: RoadRouteResult | null) => void;
  showDirectionsButton?: boolean;
}

export const DualPinRouteMap: React.FC<DualPinRouteMapProps> = (props) => {
  const hasPrimary = hasValidCoords(props.primaryPin?.latitude, props.primaryPin?.longitude);
  const hasSecondary = hasValidCoords(props.secondaryPin?.latitude, props.secondaryPin?.longitude);
  if (!hasPrimary && !hasSecondary) {
    return null;
  }
  return <DualPinRouteMapCanvas {...props} />;
};

const DualPinRouteMapCanvas: React.FC<DualPinRouteMapProps> = ({
  primaryPin,
  secondaryPin,
  fallbackDistrict,
  heightClass = 'h-56',
  onRoadRouteLoaded,
  showDirectionsButton = true,
}) => {
  const { tr } = useLanguage();
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<L.Map | null>(null);
  const layerGroupRef = useRef<L.LayerGroup | null>(null);
  const lastFittedKeyRef = useRef<string>('');
  const onRoadRouteLoadedRef = useRef(onRoadRouteLoaded);
  onRoadRouteLoadedRef.current = onRoadRouteLoaded;

  const hasPrimary = hasValidCoords(primaryPin?.latitude, primaryPin?.longitude);
  const hasSecondary = hasValidCoords(secondaryPin?.latitude, secondaryPin?.longitude);

  const primaryLat = hasPrimary ? primaryPin!.latitude! : null;
  const primaryLon = hasPrimary ? primaryPin!.longitude! : null;
  const primaryLabel = primaryPin?.label ?? '';
  const primaryColor = primaryPin?.color;
  const secondaryLat = hasSecondary ? secondaryPin!.latitude! : null;
  const secondaryLon = hasSecondary ? secondaryPin!.longitude! : null;
  const secondaryLabel = secondaryPin?.label ?? '';
  const secondaryColor = secondaryPin?.color;

  const [roadRoute, setRoadRoute] = useState<RoadRouteResult | null>(null);
  const [routeLoading, setRouteLoading] = useState(false);

  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;

    const fallback = getTamilNaduDistrictCenter(fallbackDistrict);
    const map = L.map(containerRef.current, {
      center: [fallback[0], fallback[1]],
      zoom: 12,
      zoomControl: true,
      scrollWheelZoom: false,
    });

    L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
      maxZoom: 19,
      attribution: '&copy; OpenStreetMap contributors',
    }).addTo(map);

    const group = L.layerGroup().addTo(map);
    mapRef.current = map;
    layerGroupRef.current = group;

    const resizeObserver =
      typeof ResizeObserver !== 'undefined'
        ? new ResizeObserver(() => {
            map.invalidateSize({ animate: false });
          })
        : null;
    if (resizeObserver && containerRef.current) {
      resizeObserver.observe(containerRef.current);
    }
    const timer = window.setTimeout(() => map.invalidateSize({ animate: false }), 120);

    return () => {
      window.clearTimeout(timer);
      resizeObserver?.disconnect();
      map.remove();
      mapRef.current = null;
      layerGroupRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (
      primaryLat == null ||
      primaryLon == null ||
      secondaryLat == null ||
      secondaryLon == null
    ) {
      setRoadRoute(null);
      setRouteLoading(false);
      onRoadRouteLoadedRef.current?.(null);
      return;
    }

    const controller = new AbortController();
    setRouteLoading(true);
    setRoadRoute(null);
    onRoadRouteLoadedRef.current?.(null);

    void fetchRoadRoute(primaryLat, primaryLon, secondaryLat, secondaryLon, controller.signal).then(
      (res) => {
        if (controller.signal.aborted) return;
        setRouteLoading(false);
        setRoadRoute(res);
        onRoadRouteLoadedRef.current?.(res);
      },
    );

    return () => {
      controller.abort();
    };
  }, [primaryLat, primaryLon, secondaryLat, secondaryLon]);

  useEffect(() => {
    const map = mapRef.current;
    const group = layerGroupRef.current;
    if (!map || !group) return;

    group.clearLayers();
    const boundsPoints: L.LatLngExpression[] = [];

    if (hasPrimary && primaryLat != null && primaryLon != null) {
      const pos: [number, number] = [primaryLat, primaryLon];
      boundsPoints.push(pos);
      const isBlue = primaryColor === 'blue';
      L.marker(pos, {
        icon: createPinIcon(isBlue ? '#1D4ED8' : '#126B43', '#FFFFFF', primaryLabel),
      })
        .bindTooltip(primaryLabel, { permanent: true, direction: 'top', offset: [0, -30] })
        .addTo(group);
    }

    if (hasSecondary && secondaryLat != null && secondaryLon != null) {
      const pos: [number, number] = [secondaryLat, secondaryLon];
      boundsPoints.push(pos);
      const isGreen = secondaryColor === 'green';
      L.marker(pos, {
        icon: createPinIcon(isGreen ? '#126B43' : '#1D4ED8', '#FFFFFF', secondaryLabel),
      })
        .bindTooltip(secondaryLabel, { permanent: true, direction: 'top', offset: [0, -30] })
        .addTo(group);
    }

    if (
      hasPrimary &&
      hasSecondary &&
      primaryLat != null &&
      primaryLon != null &&
      secondaryLat != null &&
      secondaryLon != null
    ) {
      if (roadRoute && roadRoute.coordinates.length >= 2) {
        L.polyline(roadRoute.coordinates, {
          color: '#126B43',
          weight: 4,
          opacity: 0.88,
        }).addTo(group);
        roadRoute.coordinates.forEach((pt) => boundsPoints.push(pt));
      } else {
        L.polyline(
          [
            [primaryLat, primaryLon],
            [secondaryLat, secondaryLon],
          ],
          {
            color: '#126B43',
            weight: 2.5,
            opacity: 0.7,
            dashArray: '6, 8',
          },
        ).addTo(group);
      }
    }

    const fitKey = `${primaryLat ?? ''},${primaryLon ?? ''}|${secondaryLat ?? ''},${secondaryLon ?? ''}|${roadRoute?.distanceKm ?? ''}|${fallbackDistrict ?? ''}`;
    if (lastFittedKeyRef.current !== fitKey) {
      lastFittedKeyRef.current = fitKey;
      if (boundsPoints.length >= 2) {
        map.fitBounds(L.latLngBounds(boundsPoints), { padding: [44, 44], maxZoom: 15 });
      } else if (boundsPoints.length === 1) {
        map.setView(boundsPoints[0], 15);
      } else {
        const fallback = getTamilNaduDistrictCenter(fallbackDistrict);
        map.setView([fallback[0], fallback[1]], 11);
      }
    }
  }, [
    hasPrimary,
    hasSecondary,
    primaryLat,
    primaryLon,
    primaryLabel,
    primaryColor,
    secondaryLat,
    secondaryLon,
    secondaryLabel,
    secondaryColor,
    fallbackDistrict,
    roadRoute,
  ]);

  const singleLat = primaryLat ?? secondaryLat;
  const singleLon = primaryLon ?? secondaryLon;
  const googleMapsUrl =
    hasPrimary && hasSecondary && primaryLat != null && primaryLon != null
      ? buildGoogleMapsDirectionsUrl(primaryLat, primaryLon, secondaryLat, secondaryLon)
      : singleLat != null && singleLon != null
        ? buildGoogleMapsDirectionsUrl(singleLat, singleLon)
        : null;

  return (
    <div className="space-y-2">
      <div className="pg-leaflet-wrapper rounded-xl border border-[#DCE4DF] overflow-hidden bg-[#EEF3EF]">
        <div ref={containerRef} className={`w-full ${heightClass}`} />
      </div>

      {showDirectionsButton && googleMapsUrl && (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-[#E5E9E6] bg-[#F8FAF8] px-3 py-2 text-[11px]">
          <div className="inline-flex items-center gap-1.5 text-[#46524E]">
            {hasPrimary && hasSecondary ? (
              routeLoading ? (
                <>
                  <Loader2 className="h-3.5 w-3.5 animate-spin text-[#126B43]" />
                  <span>{tr('Calculating actual driving road route...', 'சாலை வழித் தூரம் கணக்கிடப்படுகிறது...')}</span>
                </>
              ) : roadRoute ? (
                <>
                  <Route className="h-3.5 w-3.5 text-[#126B43]" />
                  <span>
                    {tr('Road route:', 'சாலை வழி:')}{' '}
                    <strong className="text-[#182329]">
                      {roadRoute.distanceKm} km (~{roadRoute.durationMinutes} {tr('min drive', 'நிமிட பயணம்')})
                    </strong>
                  </span>
                </>
              ) : (
                <>
                  <MapPin className="h-3.5 w-3.5 text-[#64716D]" />
                  <span>{tr('Dashed line shows straight-line distance', 'புள்ளிக்கோடு நேர்க்கோட்டுத் தூரத்தைக் காட்டுகிறது')}</span>
                </>
              )
            ) : (
              <>
                <MapPin className="h-3.5 w-3.5 text-[#126B43]" />
                <span>{tr('Pinned location coordinates', 'குறிக்கப்பட்ட GPS இடம்')}</span>
              </>
            )}
          </div>

          <a
            href={googleMapsUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 rounded-md border border-[#C6E6CC] bg-white px-2.5 py-1 font-semibold text-[#126B43] hover:bg-[#F2FAF5]"
          >
            <ExternalLink className="h-3 w-3" />
            {hasPrimary && hasSecondary
              ? tr('Open in Google Maps', 'Google Maps-ல் திற')
              : tr('View in Google Maps', 'Google Maps-ல் பார்க்க')}
          </a>
        </div>
      )}
    </div>
  );
};
