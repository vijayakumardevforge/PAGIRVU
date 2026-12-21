import React, { useState } from 'react';
import { Info, MapPin, Navigation } from 'lucide-react';
import { useLanguage } from '../../context/LanguageContext';
import { Organisation } from '../../types';
import { estimateFoodDistanceBetweenDistricts } from '../../utils/tnDistricts';
import { RoadRouteResult } from '../../utils/geocoding';
import { Modal } from '../dialogs/Modal';
import { DualPinRouteMap } from '../maps/PagirvuMapComponents';

interface FoodDistanceInfoCardProps {
  providerName?: string;
  providerDistrict?: string | null;
  providerLocation?: string | null;
  providerLatitude?: number | null;
  providerLongitude?: number | null;
  ngoName?: string;
  ngoDistrict?: string | null;
  ngoLatitude?: number | null;
  ngoLongitude?: number | null;
  allowCrossDistrict?: boolean;
  maxTransportDistanceKm?: number | null;
  compact?: boolean;
  title?: string;
}

/**
 * Displays provider district, NGO district, exact/estimated km distance strictly for food donations,
 * with a clean popup modal and interactive map showing pinned locations when available.
 */
export const FoodDistanceInfoCard: React.FC<FoodDistanceInfoCardProps> = ({
  providerName = 'Food Provider',
  providerDistrict,
  providerLocation,
  providerLatitude = null,
  providerLongitude = null,
  ngoName = 'Trust / NGO',
  ngoDistrict,
  ngoLatitude = null,
  ngoLongitude = null,
  allowCrossDistrict = false,
  maxTransportDistanceKm = null,
  compact = false,
  title,
}) => {
  const { tr } = useLanguage();
  const [popupOpen, setPopupOpen] = useState(false);
  const [roadRoute, setRoadRoute] = useState<RoadRouteResult | null>(null);
  const resolvedTitle = title ?? tr('Location & Distance (Food Donation)', 'இடம் & தூரம் (உணவு நன்கொடை)');
  const estimate = estimateFoodDistanceBetweenDistricts(
    providerDistrict ?? providerLocation,
    ngoDistrict,
    {
      providerLat: providerLatitude,
      providerLon: providerLongitude,
      ngoLat: ngoLatitude,
      ngoLon: ngoLongitude,
    },
  );

  const hasExact = estimate.distanceSource === 'EXACT_GPS';
  const sameDistrictLabel = tr('Same district', 'அதே மாவட்டம்');
  const distanceLabel =
    estimate.distanceKm === null
      ? tr('Distance unavailable', 'தூரம் கிடைக்கவில்லை')
      : hasExact
        ? `${estimate.distanceKm} km${estimate.isSameDistrict ? ` (${sameDistrictLabel})` : ''}`
        : estimate.isSameDistrict
          ? `~0 km (${sameDistrictLabel})`
          : `~${estimate.distanceKm} km`;

  return (
    <>
      <div
        className={`rounded-lg border ${
          estimate.isSameDistrict
            ? 'border-[#C6E6CC] bg-[#F2FAF5]'
            : 'border-[#DCE2DE] bg-[#F7F8F6]'
        } ${compact ? 'px-3 py-2 text-xs' : 'p-3.5 text-xs'} space-y-1.5`}
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-1.5 font-semibold text-[#182329]">
            <Navigation className="h-3.5 w-3.5 shrink-0 text-[#126B43]" />
            <span>{distanceLabel}</span>
            <span
              className={`rounded-full border px-2 py-0.5 text-[10px] font-semibold ${
                estimate.isSameDistrict
                  ? 'border-[#C6E6CC] bg-[#DFF2E3] text-[#176B3C]'
                  : allowCrossDistrict && maxTransportDistanceKm
                    ? 'border-[#C8DFF5] bg-[#E3EFFB] text-[#285D99]'
                    : 'border-[#E5E9E6] bg-white text-[#5B6763]'
              }`}
            >
              {estimate.isSameDistrict
                ? tr('Same District Priority', 'அதே மாவட்ட முன்னுரிமை')
                : allowCrossDistrict && maxTransportDistanceKm
                  ? tr(
                      `Within ${maxTransportDistanceKm} km Donor Limit`,
                      `${maxTransportDistanceKm} km Donor வரம்புக்குள்`,
                    )
                  : tr('Same District Only', 'அதே மாவட்டம் மட்டும்')}
            </span>
            {hasExact && (
              <span className="rounded-full border border-[#C6E6CC] bg-white px-2 py-0.5 text-[10px] font-medium text-[#176B3C]">
                {tr('Exact Pin Distance', 'துல்லிய GPS Pin தூரம்')}
              </span>
            )}
          </div>

          <button
            type="button"
            onClick={() => setPopupOpen(true)}
            className="inline-flex items-center gap-1 rounded-md border border-[#D8DFDA] bg-white px-2 py-1 text-[11px] font-medium text-[#182329] hover:border-[#126B43] hover:text-[#126B43]"
          >
            <Info className="h-3 w-3" /> {tr('Distance Info', 'தூர விவரம்')}
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px] text-[#46524E]">
          <span>
            {tr('Provider District:', 'Provider மாவட்டம்:')}{' '}
            <strong className="text-[#182329]">{estimate.providerDistrict}</strong>
          </span>
          <span>
            {tr('NGO District:', 'NGO மாவட்டம்:')}{' '}
            <strong className="text-[#182329]">{estimate.ngoDistrict}</strong>
          </span>
        </div>
      </div>

      <Modal
        open={popupOpen}
        onClose={() => setPopupOpen(false)}
        title={resolvedTitle}
        subtitle={tr(
          'Food donations are coordinated by Tamil Nadu district proximity',
          'உணவு நன்கொடைகள் தமிழ்நாடு மாவட்ட அருகாமை அடிப்படையில் ஒருங்கிணைக்கப்படுகின்றன',
        )}
        maxWidth="md"
      >
        <div className="space-y-4 text-xs">
          <div className="grid grid-cols-1 gap-3 rounded-xl border border-[#E5E9E6] bg-[#F7F8F6] p-4 sm:grid-cols-2">
            <div>
              <span className="text-[11px] text-[#64716D]">Provider</span>
              <p className="font-semibold text-[#182329]">{providerName}</p>
              <p className="mt-1 inline-flex items-center gap-1 text-[#46524E]">
                <MapPin className="h-3.5 w-3.5 text-[#126B43]" />
                {tr('District:', 'மாவட்டம்:')} <strong>{estimate.providerDistrict}</strong>
              </p>
              {providerLocation && (
                <p className="mt-0.5 text-[11px] text-[#64716D]">
                  {tr('Pickup:', 'பெறும் இடம்:')} {providerLocation}
                </p>
              )}
            </div>

            <div>
              <span className="text-[11px] text-[#64716D]">Trust / NGO</span>
              <p className="font-semibold text-[#182329]">{ngoName}</p>
              <p className="mt-1 inline-flex items-center gap-1 text-[#46524E]">
                <MapPin className="h-3.5 w-3.5 text-[#126B43]" />
                {tr('District:', 'மாவட்டம்:')} <strong>{estimate.ngoDistrict}</strong>
              </p>
            </div>
          </div>

          <div className="rounded-xl border border-[#E5E9E6] bg-white p-4 space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-[#64716D]">
                {hasExact
                  ? tr('Exact Straight-Line Pin Distance', 'நேர்க்கோட்டு GPS Pin தூரம்')
                  : tr('District Center Estimate', 'மாவட்ட மைய மதிப்பீடு')}
              </span>
              <span className="text-sm font-bold text-[#126B43]">{distanceLabel}</span>
            </div>
            {hasExact && roadRoute && (
              <div className="flex items-center justify-between border-t border-[#F1F5F3] pt-2">
                <span className="text-[#64716D]">
                  {tr('Estimated Driving Distance (by Road)', 'சாலை வழியான தூரம் & நேரம்')}
                </span>
                <span className="text-sm font-bold text-[#182329]">
                  {roadRoute.distanceKm} km (~{roadRoute.durationMinutes} {tr('min', 'நிமிடம்')})
                </span>
              </div>
            )}
            <p className="leading-relaxed text-[#46524E]">
              {estimate.isSameDistrict
                ? tr(
                    'Both the food provider and the Trust/NGO are located in the same Tamil Nadu district. Same-district food donations are coordinated first to ensure food freshness.',
                    'உணவு Provider மற்றும் Trust / NGO இரண்டும் ஒரே மாவட்டத்தில் உள்ளன. உணவு தரத்தைப் பாதுகாக்க ஒரே மாவட்டத்திற்கு முன்னுரிமை அளிக்கப்படுகிறது.',
                  )
                : allowCrossDistrict && maxTransportDistanceKm
                  ? estimate.distanceKm !== null && estimate.distanceKm <= maxTransportDistanceKm
                    ? tr(
                        `The donor enabled cross-district food transport up to ${maxTransportDistanceKm} km from ${estimate.providerDistrict}. Because ${estimate.ngoDistrict} (${estimate.distanceKm} km) is within this limit, coordination is eligible.`,
                        `Donor ${estimate.providerDistrict} மாவட்டத்தில் இருந்து ${maxTransportDistanceKm} km வரை வழங்க அனுமதித்துள்ளார். ${estimate.ngoDistrict} (${estimate.distanceKm} km) இந்த வரம்புக்குள் உள்ளது.`,
                      )
                    : estimate.distanceKm !== null
                      ? tr(
                          `The donor enabled cross-district food transport up to ${maxTransportDistanceKm} km from ${estimate.providerDistrict}, whereas ${estimate.ngoDistrict} is ${estimate.distanceKm} km away (outside the configured transport radius).`,
                          `Donor ${maxTransportDistanceKm} km வரை மட்டுமே அனுமதித்துள்ளார்; ${estimate.ngoDistrict} ${estimate.distanceKm} km தூரத்தில் உள்ளது.`,
                        )
                      : tr(
                          `The donor enabled cross-district food transport up to ${maxTransportDistanceKm} km from ${estimate.providerDistrict}, and exact distance could not be computed without district coordinates.`,
                          `Donor ${maxTransportDistanceKm} km வரை அனுமதித்துள்ளார்; சரியான GPS தூரத்தைக் கணக்கிட முடியவில்லை.`,
                        )
                  : tr(
                      'This food listing is set to same-district coordination only to avoid long-distance perishability delays.',
                      'உணவு கெட்டுப்போகாமல் இருக்க இது ஒரே மாவட்டத்திற்கு மட்டுமே அமைக்கப்பட்டுள்ளது.',
                    )}
            </p>
            {hasExact && (
              <p className="text-[11px] text-[#64716D]">
                {roadRoute
                  ? tr(
                      'Eligibility uses straight-line pin distance; actual road distance & driving time follow drivable roads via OpenStreetMap.',
                      'தகுதி நேர்க்கோட்டு Pin தூரத்தைக் கணக்கிடுகிறது; சாலைத் தூரம் OpenStreetMap மூலம் காட்டப்படுகிறது.',
                    )
                  : tr(
                      'Computed from exact map coordinates via Haversine straight-line formula; actual road route distance is typically longer.',
                      'GPS Map புள்ளிகளிலிருந்து தூரம் கணக்கிடப்படுகிறது; சாலை வழித் தூரம் சற்று அதிகமாக இருக்கலாம்.',
                    )}
              </p>
            )}
          </div>

          {(providerLatitude != null || ngoLatitude != null) && (
            <div className="space-y-2">
              <p className="text-[11px] font-semibold text-[#182329]">
                {tr('Pinned Location Map', 'Map-ல் குறிக்கப்பட்ட இடங்கள்')} (
                {providerLatitude != null && ngoLatitude != null ? 'Pickup → Trust' : 'Map Pin'})
              </p>
              <DualPinRouteMap
                primaryPin={
                  providerLatitude != null && providerLongitude != null
                    ? {
                        latitude: providerLatitude,
                        longitude: providerLongitude,
                        label: `Pickup: ${providerName}`,
                        color: 'green',
                      }
                    : null
                }
                secondaryPin={
                  ngoLatitude != null && ngoLongitude != null
                    ? {
                        latitude: ngoLatitude,
                        longitude: ngoLongitude,
                        label: `NGO: ${ngoName}`,
                        color: 'blue',
                      }
                    : null
                }
                fallbackDistrict={providerDistrict ?? ngoDistrict}
                heightClass="h-56"
                onRoadRouteLoaded={setRoadRoute}
              />
            </div>
          )}
        </div>
      </Modal>
    </>
  );
};

interface ProviderDistrictProximityCardProps {
  providerName: string;
  providerDistrict: string;
  pickupLocation?: string;
  providerLatitude?: number | null;
  providerLongitude?: number | null;
  allowCrossDistrict?: boolean;
  maxTransportDistanceKm?: number | null;
  ngos: Organisation[];
}

/**
 * Shown to Food Providers when creating or viewing a food listing, ranking verified NGOs
 * by same-district matching and exact/estimated cross-district km range.
 */
export const ProviderDistrictProximityCard: React.FC<ProviderDistrictProximityCardProps> = ({
  providerName,
  providerDistrict,
  pickupLocation,
  providerLatitude = null,
  providerLongitude = null,
  allowCrossDistrict = false,
  maxTransportDistanceKm = null,
  ngos,
}) => {
  const { tr } = useLanguage();
  const [popupOpen, setPopupOpen] = useState(false);

  const ranked = ngos
    .map((ngo) => {
      const estimate = estimateFoodDistanceBetweenDistricts(providerDistrict, ngo.city, {
        providerLat: providerLatitude,
        providerLon: providerLongitude,
        ngoLat: ngo.latitude ?? null,
        ngoLon: ngo.longitude ?? null,
      });
      const withinLimit =
        estimate.isSameDistrict ||
        (allowCrossDistrict &&
          Boolean(maxTransportDistanceKm && maxTransportDistanceKm > 0) &&
          estimate.distanceKm !== null &&
          estimate.distanceKm <= (maxTransportDistanceKm ?? 0));
      return { ngo, estimate, withinLimit };
    })
    .sort((a, b) => {
      if (a.withinLimit !== b.withinLimit) {
        return a.withinLimit ? -1 : 1;
      }
      if (a.estimate.isSameDistrict !== b.estimate.isSameDistrict) {
        return a.estimate.isSameDistrict ? -1 : 1;
      }
      return (a.estimate.distanceKm ?? 9999) - (b.estimate.distanceKm ?? 9999);
    });

  const eligibleCount = ranked.filter((item) => item.withinLimit).length;
  const sameDistrictCount = ranked.filter((item) => item.estimate.isSameDistrict).length;
  const topPreview = ranked.slice(0, 4);

  return (
    <>
      <div className="rounded-xl border border-[#C6E6CC] bg-[#F2FAF5]/80 p-4 text-xs space-y-2.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Navigation className="h-4 w-4 text-[#126B43]" />
            <div>
              <p className="font-semibold text-[#182329]">
                {tr('Food Reach & Eligible NGOs', 'உணவு சென்று சேரும் தகுதியான NGOs')} ({providerDistrict})
              </p>
              <p className="text-[11px] text-[#46524E]">
                {tr(
                  `${sameDistrictCount} verified NGO(s) in ${providerDistrict} always see this listing.`,
                  `${providerDistrict} மாவட்டத்தில் உள்ள ${sameDistrictCount} Verified NGO-களுக்கு இந்தப் பதிவு உடனே தெரியும்.`,
                )}{' '}
                {allowCrossDistrict && maxTransportDistanceKm
                  ? tr(
                      `${eligibleCount - sameDistrictCount} additional NGO(s) in nearby districts within ${maxTransportDistanceKm} km will also see it.`,
                      `அருகிலுள்ள மாவட்டங்களில் ${maxTransportDistanceKm} km வரம்புக்குள் உள்ள ${eligibleCount - sameDistrictCount} NGO-களுக்கும் இது தெரியும்.`,
                    )
                  : tr(
                      'Other districts are hidden unless you enable cross-district transport above.',
                      'பிற மாவட்ட delivery தேர்வை இயக்காததால் பிற மாவட்டங்களுக்கு இது காட்டப்படாது.',
                    )}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setPopupOpen(true)}
            className="inline-flex items-center gap-1 rounded-lg border border-[#D8DFDA] bg-white px-3 py-1.5 text-xs font-semibold text-[#182329] hover:border-[#126B43] hover:text-[#126B43]"
          >
            <Info className="h-3.5 w-3.5" /> {tr('View Eligible NGOs', 'தகுதியான NGOs பார்க்க')}
          </button>
        </div>

        {topPreview.length > 0 && (
          <div className="flex flex-wrap gap-2 pt-0.5">
            {topPreview.map(({ ngo, estimate, withinLimit }) => (
              <span
                key={ngo.id}
                className={`inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1 text-[11px] ${
                  withinLimit
                    ? 'border-[#C6E6CC] bg-white text-[#182329]'
                    : 'border-[#E5E9E6] bg-[#F7F8F6] text-[#7E8985]'
                }`}
              >
                <span className="font-medium">{ngo.name}</span>
                <span className="text-[#64716D]">({estimate.ngoDistrict})</span>
                <strong className={withinLimit ? 'text-[#126B43]' : 'text-[#7E8985]'}>
                  {estimate.distanceSource === 'EXACT_GPS' && estimate.distanceKm !== null
                    ? `${estimate.distanceKm} km${estimate.isSameDistrict ? '' : withinLimit ? ' · Eligible' : ' · Excluded'}`
                    : estimate.isSameDistrict
                      ? '~0 km (Same district)'
                      : estimate.distanceKm !== null
                        ? `~${estimate.distanceKm} km${withinLimit ? ' · Eligible' : ' · Excluded'}`
                        : '—'}
                </strong>
              </span>
            ))}
          </div>
        )}
      </div>

      <Modal
        open={popupOpen}
        onClose={() => setPopupOpen(false)}
        title={tr('Food Donation — Eligible Trust Reach', 'உணவு நன்கொடை — தகுதியான Trust / NGO விவரம்')}
        subtitle={`Provider: ${providerName} • ${tr('District', 'மாவட்டம்')}: ${providerDistrict}`}
        maxWidth="lg"
      >
        <div className="space-y-4 text-xs">
          <div className="rounded-lg border border-[#E5E9E6] bg-[#F7F8F6] p-3.5 space-y-1">
            <p className="text-[#46524E]">
              <strong>{tr('Provider District:', 'Provider மாவட்டம்:')}</strong> {providerDistrict}
            </p>
            {pickupLocation && (
              <p className="text-[#64716D]">
                <strong>{tr('Pickup Location:', 'பெறும் இடம்:')}</strong> {pickupLocation}
              </p>
            )}
            <p className="pt-1 text-[#46524E]">
              {allowCrossDistrict && maxTransportDistanceKm
                ? tr(
                    `Trusts inside ${providerDistrict} plus nearby districts within ${maxTransportDistanceKm} km will see this food in their Available Food section.`,
                    `${providerDistrict} மற்றும் ${maxTransportDistanceKm} km வரம்புக்குள் உள்ள அருகிலுள்ள மாவட்ட Trusts-க்கு Available Food பகுதியில் இது தெரியும்.`,
                  )
                : tr(
                    `Restricted to ${providerDistrict} only. Only verified trusts inside ${providerDistrict} will see this food in Available Food.`,
                    `${providerDistrict} மாவட்டத்திற்குள் உள்ள Verified Trusts-க்கு மட்டுமே Available Food-ல் தெரியும்.`,
                  )}
            </p>
          </div>

          <div className="max-h-72 space-y-2 overflow-y-auto pr-1">
            {ranked.map(({ ngo, estimate, withinLimit }) => (
              <div
                key={ngo.id}
                className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-[#E5E9E6] bg-white p-3"
              >
                <div>
                  <p className="font-semibold text-[#182329]">{ngo.name}</p>
                  <p className="text-[11px] text-[#64716D]">
                    Provider: {estimate.providerDistrict} → NGO: {estimate.ngoDistrict}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <span className="font-bold text-[#126B43]">
                    {estimate.distanceSource === 'EXACT_GPS' && estimate.distanceKm !== null
                      ? `${estimate.distanceKm} km`
                      : estimate.isSameDistrict
                        ? '~0 km'
                        : estimate.distanceKm !== null
                          ? `~${estimate.distanceKm} km`
                          : 'N/A'}
                  </span>
                  <span
                    className={`rounded-full border px-2 py-0.5 text-[10px] font-semibold ${
                      estimate.isSameDistrict
                        ? 'border-[#C6E6CC] bg-[#DFF2E3] text-[#176B3C]'
                        : withinLimit
                          ? 'border-[#C8DFF5] bg-[#E3EFFB] text-[#285D99]'
                          : 'border-[#E5E9E6] bg-[#F7F8F6] text-[#64716D]'
                    }`}
                  >
                    {estimate.isSameDistrict
                      ? 'Same District Priority'
                      : withinLimit
                        ? 'Eligible (Within Range)'
                        : allowCrossDistrict
                          ? 'Outside Max km'
                          : 'Hidden (Other District)'}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </Modal>
    </>
  );
};
