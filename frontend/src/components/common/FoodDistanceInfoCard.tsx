import React, { useState } from 'react';
import { Info, MapPin, Navigation } from 'lucide-react';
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
  title = 'Location & Distance (Food Donation)',
}) => {
  const [popupOpen, setPopupOpen] = useState(false);
  const [roadRoute, setRoadRoute] = useState<RoadRouteResult | null>(null);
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
  const distanceLabel =
    estimate.distanceKm === null
      ? 'Distance unavailable'
      : hasExact
        ? `${estimate.distanceKm} km${estimate.isSameDistrict ? ' (Same district)' : ''}`
        : estimate.isSameDistrict
          ? '~0 km (Same district)'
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
                ? 'Same District Priority'
                : allowCrossDistrict && maxTransportDistanceKm
                  ? `Within ${maxTransportDistanceKm} km Donor Limit`
                  : 'Same District Only'}
            </span>
            {hasExact && (
              <span className="rounded-full border border-[#C6E6CC] bg-white px-2 py-0.5 text-[10px] font-medium text-[#176B3C]">
                Exact Pin Distance
              </span>
            )}
          </div>

          <button
            type="button"
            onClick={() => setPopupOpen(true)}
            className="inline-flex items-center gap-1 rounded-md border border-[#D8DFDA] bg-white px-2 py-1 text-[11px] font-medium text-[#182329] hover:border-[#126B43] hover:text-[#126B43]"
          >
            <Info className="h-3 w-3" /> Distance Info
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px] text-[#46524E]">
          <span>
            Provider District: <strong className="text-[#182329]">{estimate.providerDistrict}</strong>
          </span>
          <span>
            NGO District: <strong className="text-[#182329]">{estimate.ngoDistrict}</strong>
          </span>
        </div>
      </div>

      <Modal
        open={popupOpen}
        onClose={() => setPopupOpen(false)}
        title={title}
        subtitle="Food donations are coordinated by Tamil Nadu district proximity"
        maxWidth="md"
      >
        <div className="space-y-4 text-xs">
          <div className="grid grid-cols-1 gap-3 rounded-xl border border-[#E5E9E6] bg-[#F7F8F6] p-4 sm:grid-cols-2">
            <div>
              <span className="text-[11px] text-[#64716D]">Provider</span>
              <p className="font-semibold text-[#182329]">{providerName}</p>
              <p className="mt-1 inline-flex items-center gap-1 text-[#46524E]">
                <MapPin className="h-3.5 w-3.5 text-[#126B43]" />
                District: <strong>{estimate.providerDistrict}</strong>
              </p>
              {providerLocation && (
                <p className="mt-0.5 text-[11px] text-[#64716D]">Pickup: {providerLocation}</p>
              )}
            </div>

            <div>
              <span className="text-[11px] text-[#64716D]">Trust / NGO</span>
              <p className="font-semibold text-[#182329]">{ngoName}</p>
              <p className="mt-1 inline-flex items-center gap-1 text-[#46524E]">
                <MapPin className="h-3.5 w-3.5 text-[#126B43]" />
                District: <strong>{estimate.ngoDistrict}</strong>
              </p>
            </div>
          </div>

          <div className="rounded-xl border border-[#E5E9E6] bg-white p-4 space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-[#64716D]">
                {hasExact ? 'Exact Straight-Line Pin Distance' : 'District Center Estimate'}
              </span>
              <span className="text-sm font-bold text-[#126B43]">{distanceLabel}</span>
            </div>
            {hasExact && roadRoute && (
              <div className="flex items-center justify-between border-t border-[#F1F5F3] pt-2">
                <span className="text-[#64716D]">Estimated Driving Distance (by Road)</span>
                <span className="text-sm font-bold text-[#182329]">
                  {roadRoute.distanceKm} km (~{roadRoute.durationMinutes} min)
                </span>
              </div>
            )}
            <p className="leading-relaxed text-[#46524E]">
              {estimate.isSameDistrict
                ? 'Both the food provider and the Trust/NGO are located in the same Tamil Nadu district. Same-district food donations are coordinated first to ensure food freshness.'
                : allowCrossDistrict && maxTransportDistanceKm
                  ? estimate.distanceKm !== null && estimate.distanceKm <= maxTransportDistanceKm
                    ? `The donor enabled cross-district food transport up to ${maxTransportDistanceKm} km from ${estimate.providerDistrict}. Because ${estimate.ngoDistrict} (${estimate.distanceKm} km) is within this limit, coordination is eligible.`
                    : estimate.distanceKm !== null
                      ? `The donor enabled cross-district food transport up to ${maxTransportDistanceKm} km from ${estimate.providerDistrict}, whereas ${estimate.ngoDistrict} is ${estimate.distanceKm} km away (outside the configured transport radius).`
                      : `The donor enabled cross-district food transport up to ${maxTransportDistanceKm} km from ${estimate.providerDistrict}, and exact distance could not be computed without district coordinates.`
                  : 'This food listing is set to same-district coordination only to avoid long-distance perishability delays.'}
            </p>
            {hasExact && (
              <p className="text-[11px] text-[#64716D]">
                {roadRoute
                  ? 'Eligibility uses straight-line pin distance; actual road distance & driving time follow drivable roads via OpenStreetMap.'
                  : 'Computed from exact map coordinates via Haversine straight-line formula; actual road route distance is typically longer.'}
              </p>
            )}
          </div>

          {(providerLatitude != null || ngoLatitude != null) && (
            <div className="space-y-2">
              <p className="text-[11px] font-semibold text-[#182329]">
                Pinned Location Map ({providerLatitude != null && ngoLatitude != null ? 'Pickup → Trust' : 'Available Pin'})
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
                Food Reach &amp; Eligible NGOs ({providerDistrict})
              </p>
              <p className="text-[11px] text-[#46524E]">
                {sameDistrictCount} verified NGO(s) in <strong>{providerDistrict}</strong> always see
                this listing.{' '}
                {allowCrossDistrict && maxTransportDistanceKm
                  ? `${eligibleCount - sameDistrictCount} additional NGO(s) in nearby districts within ${maxTransportDistanceKm} km will also see it.`
                  : 'Other districts are hidden unless you enable cross-district transport above.'}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setPopupOpen(true)}
            className="inline-flex items-center gap-1 rounded-lg border border-[#D8DFDA] bg-white px-3 py-1.5 text-xs font-semibold text-[#182329] hover:border-[#126B43] hover:text-[#126B43]"
          >
            <Info className="h-3.5 w-3.5" /> View Eligible NGOs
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
        title="Food Donation — Eligible Trust Reach"
        subtitle={`Provider: ${providerName} • District: ${providerDistrict}`}
        maxWidth="lg"
      >
        <div className="space-y-4 text-xs">
          <div className="rounded-lg border border-[#E5E9E6] bg-[#F7F8F6] p-3.5 space-y-1">
            <p className="text-[#46524E]">
              <strong>Provider District:</strong> {providerDistrict}
            </p>
            {pickupLocation && (
              <p className="text-[#64716D]">
                <strong>Pickup Location:</strong> {pickupLocation}
              </p>
            )}
            <p className="pt-1 text-[#46524E]">
              {allowCrossDistrict && maxTransportDistanceKm
                ? `Trusts inside ${providerDistrict} plus nearby districts within ${maxTransportDistanceKm} km will see this food in their Available Food section.`
                : `Restricted to ${providerDistrict} only. Only verified trusts inside ${providerDistrict} will see this food in Available Food.`}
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
