import { PagirvuDemoState, UserRole } from '../types';
import {
  estimateFoodDistanceBetweenDistricts,
  resolveTamilNaduDistrict,
} from './tnDistricts';
import {
  getEffectiveFoodStatus,
  getFoodRemainingQuantity,
  getGoodsRemainingQuantity,
} from './format';

export interface BellNotificationItem {
  id: string;
  title: string;
  detail: string;
  to: string;
  tone: 'amber' | 'sky' | 'forest' | 'rose';
}

export const UNACCEPTED_ESCALATION_MS = 60 * 60 * 1000;

function resolveOrgDistrict(value?: string | null): string {
  if (!value) return '';
  return resolveTamilNaduDistrict(value) ?? value.trim();
}

function sameDistrictName(a?: string | null, b?: string | null): boolean {
  const da = resolveOrgDistrict(a).toLowerCase();
  const db = resolveOrgDistrict(b).toLowerCase();
  return Boolean(da && db && da === db);
}

function hasAnyAcceptedFood(
  donationId: string,
  status: string,
  requests: PagirvuDemoState['foodDonationRequests'],
): boolean {
  if (status === 'PARTIALLY_ALLOCATED' || status === 'FULLY_ALLOCATED') {
    return true;
  }
  return requests.some(
    (r) => r.foodDonationId === donationId && r.status === 'ACCEPTED',
  );
}

function hasAnyAcceptedGoods(
  donationId: string,
  status: string,
  requests: PagirvuDemoState['goodsDonationRequests'],
): boolean {
  if (status === 'PARTIALLY_ALLOCATED' || status === 'FULLY_ALLOCATED') {
    return true;
  }
  return requests.some(
    (r) => r.goodsDonationId === donationId && r.status === 'ACCEPTED',
  );
}

/**
 * Computes district-first and 60-minute unaccepted donation alerts strictly
 * for the top-right Notification Bell dropdown box.
 */
export function buildDonationBellNotifications(params: {
  role: UserRole;
  state: PagirvuDemoState;
  currentOrgId: string | null | undefined;
  nowMs?: number;
}): BellNotificationItem[] {
  const { role, state, currentOrgId, nowMs = Date.now() } = params;
  if (!currentOrgId) return [];

  const currentOrg = state.organisations.find((o) => o.id === currentOrgId);
  if (!currentOrg) return [];

  const items: BellNotificationItem[] = [];

  const nowDate = new Date(nowMs);

  if (role === 'PROVIDER') {
    // Notify Donor / Provider if an active donation remains unaccepted after 60 minutes,
    // or if a food listing expired before any trust accepted it
    state.foodDonations
      .filter((f) => f.providerOrganisationId === currentOrg.id)
      .forEach((f) => {
        const effectiveStatus = getEffectiveFoodStatus(f, state.foodDonationRequests, nowDate);
        const remaining = getFoodRemainingQuantity(f, state.foodDonationRequests);
        const accepted = hasAnyAcceptedFood(f.id, f.status, state.foodDonationRequests);
        if (accepted || remaining <= 0 || f.status === 'CLOSED') {
          return;
        }
        if (effectiveStatus === 'EXPIRED') {
          items.push({
            id: `notif-prv-exp-food-${f.id}`,
            title: `Your food was expired: ${f.foodName}`,
            detail: `No trust accepted this food before its best-before deadline (${remaining} ${f.quantityUnit} unaccepted).`,
            to: `/provider/food-donations/${f.id}`,
            tone: 'rose',
          });
          return;
        }
        const elapsedMs = nowMs - new Date(f.createdAt).getTime();
        if (elapsedMs < UNACCEPTED_ESCALATION_MS) return;

        const elapsedMin = Math.floor(elapsedMs / 60000);
        const srcDistrict = resolveOrgDistrict(f.district || f.location || currentOrg.city) || 'your district';
        let detail: string;
        if (f.targetNgoId) {
          detail = `Selected trust has not accepted yet (${elapsedMin} min since posting).`;
        } else if (f.allowCrossDistrict && f.maxTransportDistanceKm) {
          detail = `No ${srcDistrict} trust accepted within 60 min (${elapsedMin} min elapsed). Verified trusts within ${f.maxTransportDistanceKm} km have now been notified.`;
        } else {
          detail = `No ${srcDistrict} trust accepted within 60 min (${elapsedMin} min elapsed). Only ${srcDistrict} trusts are notified because cross-district delivery is off.`;
        }
        items.push({
          id: `notif-prv-unacc-food-${f.id}`,
          title: `Unaccepted Food (60+ min): ${f.foodName}`,
          detail,
          to: `/provider/food-donations/${f.id}`,
          tone: 'amber',
        });
      });

    state.goodsDonations
      .filter((g) => g.providerOrganisationId === currentOrg.id)
      .forEach((g) => {
        const remaining = getGoodsRemainingQuantity(g, state.goodsDonationRequests);
        const accepted = hasAnyAcceptedGoods(g.id, g.status, state.goodsDonationRequests);
        if (accepted || remaining <= 0 || g.status === 'CLOSED') {
          return;
        }
        const elapsedMs = nowMs - new Date(g.createdAt).getTime();
        if (elapsedMs < UNACCEPTED_ESCALATION_MS) return;

        const elapsedMin = Math.floor(elapsedMs / 60000);
        const srcDistrict = resolveOrgDistrict(g.district || g.location || currentOrg.city) || 'your district';
        const detail = g.targetNgoId
          ? `Selected trust has not accepted yet (${elapsedMin} min since posting).`
          : `No ${srcDistrict} trust accepted within 60 min (${elapsedMin} min elapsed). Verified trusts in other districts have now been notified.`;
        items.push({
          id: `notif-prv-unacc-goods-${g.id}`,
          title: `Unaccepted Goods (60+ min): ${g.itemName}`,
          detail,
          to: `/provider/goods-donations/${g.id}`,
          tone: 'amber',
        });
      });

    return items;
  }

  if (role !== 'NGO') return items;

  // Pending / unverified NGOs never receive active donation alerts
  if (
    currentOrg.verificationStatus !== 'APPROVED' ||
    currentOrg.organisationStatus !== 'ACTIVE'
  ) {
    return items;
  }

  const ngoDistrict = resolveOrgDistrict(currentOrg.city);

  // 1. Food donations: Same-district trusts immediately; cross-district trusts within donor's km ONLY after 60 min if unaccepted
  state.foodDonations.forEach((f) => {
    const effectiveStatus = getEffectiveFoodStatus(f, state.foodDonationRequests, nowDate);
    const remaining = getFoodRemainingQuantity(f, state.foodDonationRequests);
    const accepted = hasAnyAcceptedFood(f.id, f.status, state.foodDonationRequests);
    if (
      accepted ||
      remaining <= 0 ||
      effectiveStatus === 'EXPIRED' ||
      effectiveStatus === 'CLOSED'
    ) {
      return;
    }

    const providerOrg = state.organisations.find((o) => o.id === f.providerOrganisationId);
    const donationDistrict = resolveOrgDistrict(f.district || f.location || providerOrg?.city);

    if (f.targetNgoId) {
      if (f.targetNgoId !== currentOrg.id) return;
      items.push({
        id: `notif-ngo-food-dir-${f.id}`,
        title: `Direct Food Offer: ${f.foodName}`,
        detail: `${remaining} ${f.quantityUnit} offered directly to your trust from ${donationDistrict || 'Verified Provider'}.`,
        to: '/ngo/available-food',
        tone: 'forest',
      });
      return;
    }

    const distInfo = estimateFoodDistanceBetweenDistricts(donationDistrict, ngoDistrict, {
      providerLat: f.latitude ?? providerOrg?.latitude ?? null,
      providerLon: f.longitude ?? providerOrg?.longitude ?? null,
      ngoLat: currentOrg.latitude ?? null,
      ngoLon: currentOrg.longitude ?? null,
    });
    const isSame = distInfo.isSameDistrict || sameDistrictName(donationDistrict, ngoDistrict);

    if (isSame) {
      items.push({
        id: `notif-ngo-food-local-${f.id}`,
        title: `New Food in ${donationDistrict || 'Your District'}: ${f.foodName}`,
        detail: `${remaining} ${f.quantityUnit} available now at ${f.location}.`,
        to: '/ngo/available-food',
        tone: 'forest',
      });
      return;
    }

    // Strictly same-district food never notifies cross-district trusts, even after 60 min
    if (!f.allowCrossDistrict || !f.maxTransportDistanceKm || f.maxTransportDistanceKm <= 0) {
      return;
    }
    if (distInfo.distanceKm === null || distInfo.distanceKm > f.maxTransportDistanceKm) {
      return;
    }

    const elapsedMs = nowMs - new Date(f.createdAt).getTime();
    if (elapsedMs < UNACCEPTED_ESCALATION_MS) return;

    items.push({
      id: `notif-ngo-food-cross-${f.id}`,
      title: `Cross-District Food (60+ min): ${f.foodName}`,
      detail: `Posted in ${donationDistrict} (~${distInfo.distanceKm} km away; donor delivers up to ${f.maxTransportDistanceKm} km). Still unaccepted after 60 min.`,
      to: '/ngo/available-food',
      tone: 'amber',
    });
  });

  // 2. Goods donations: Same-district trusts immediately; other districts after 60 min if unaccepted (no km/distance)
  state.goodsDonations.forEach((g) => {
    const remaining = getGoodsRemainingQuantity(g, state.goodsDonationRequests);
    const accepted = hasAnyAcceptedGoods(g.id, g.status, state.goodsDonationRequests);
    if (accepted || remaining <= 0 || g.status === 'CLOSED') {
      return;
    }

    const providerOrg = state.organisations.find((o) => o.id === g.providerOrganisationId);
    const donationDistrict = resolveOrgDistrict(g.district || g.location || providerOrg?.city);

    if (g.targetNgoId) {
      if (g.targetNgoId !== currentOrg.id) return;
      items.push({
        id: `notif-ngo-goods-dir-${g.id}`,
        title: `Direct Goods Offer: ${g.itemName}`,
        detail: `${remaining} ${g.quantityUnit} offered directly to your trust from ${donationDistrict || 'Verified Provider'}.`,
        to: '/ngo/available-goods',
        tone: 'forest',
      });
      return;
    }

    const isSame = sameDistrictName(donationDistrict, ngoDistrict);
    if (isSame) {
      items.push({
        id: `notif-ngo-goods-local-${g.id}`,
        title: `New Goods in ${donationDistrict || 'Your District'}: ${g.itemName}`,
        detail: `${remaining} ${g.quantityUnit} available now at ${g.location}.`,
        to: '/ngo/available-goods',
        tone: 'forest',
      });
      return;
    }

    const elapsedMs = nowMs - new Date(g.createdAt).getTime();
    if (elapsedMs < UNACCEPTED_ESCALATION_MS) return;

    items.push({
      id: `notif-ngo-goods-cross-${g.id}`,
      title: `Goods Unclaimed (60+ min) in ${donationDistrict || 'Other District'}: ${g.itemName}`,
      detail: `${remaining} ${g.quantityUnit} in ${donationDistrict || 'nearby district'} has not been accepted after 60 min.`,
      to: '/ngo/available-goods',
      tone: 'amber',
    });
  });

  return items;
}
