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
import { trText } from '../context/LanguageContext';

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
            title: trText(
              `Your food was expired: ${f.foodName}`,
              `உங்கள் உணவு காலாவதியாகிவிட்டது: ${f.foodName}`,
            ),
            detail: trText(
              `No trust accepted this food before its best-before deadline (${remaining} ${f.quantityUnit} unaccepted).`,
              `காலாவதி நேரத்திற்குள் எந்த Trust / NGO-வும் இந்த உணவை ஏற்கவில்லை (${remaining} ${f.quantityUnit}).`,
            ),
            to: `/provider/food-donations/${f.id}`,
            tone: 'rose',
          });
          return;
        }
        const elapsedMs = nowMs - new Date(f.createdAt).getTime();
        if (elapsedMs < UNACCEPTED_ESCALATION_MS) return;

        const elapsedMin = Math.floor(elapsedMs / 60000);
        const srcDistrict =
          resolveOrgDistrict(f.district || f.location || currentOrg.city) ||
          trText('your district', 'உங்கள் மாவட்டம்');
        let detail: string;
        if (f.targetNgoId) {
          detail = trText(
            `Selected trust has not accepted yet (${elapsedMin} min since posting).`,
            `தேர்ந்தெடுக்கப்பட்ட Trust இன்னும் ஏற்கவில்லை (பதிவிட்டு ${elapsedMin} நிமிடம் ஆகிறது).`,
          );
        } else if (f.allowCrossDistrict && f.maxTransportDistanceKm) {
          detail = trText(
            `No ${srcDistrict} trust accepted within 60 min (${elapsedMin} min elapsed). Verified trusts within ${f.maxTransportDistanceKm} km have now been notified.`,
            `${srcDistrict} மாவட்ட Trust 60 நிமிடத்திற்குள் ஏற்கவில்லை (${elapsedMin} நிமிடம்). ${f.maxTransportDistanceKm} km சுற்றளவில் உள்ள Verified Trusts-க்கு இப்போது அறிவிப்பு அனுப்பப்பட்டுள்ளது.`,
          );
        } else {
          detail = trText(
            `No ${srcDistrict} trust accepted within 60 min (${elapsedMin} min elapsed). Only ${srcDistrict} trusts are notified because cross-district delivery is off.`,
            `${srcDistrict} மாவட்ட Trust 60 நிமிடத்திற்குள் ஏற்கவில்லை (${elapsedMin} நிமிடம்). பிற மாவட்ட delivery இல்லாததால் ${srcDistrict} Trusts-க்கு மட்டுமே அறிவிப்பு செல்லும்.`,
          );
        }
        items.push({
          id: `notif-prv-unacc-food-${f.id}`,
          title: trText(
            `Unaccepted Food (60+ min): ${f.foodName}`,
            `ஏற்கப்படாத உணவு (60+ நிமிடம்): ${f.foodName}`,
          ),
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
        const srcDistrict =
          resolveOrgDistrict(g.district || g.location || currentOrg.city) ||
          trText('your district', 'உங்கள் மாவட்டம்');
        const detail = g.targetNgoId
          ? trText(
              `Selected trust has not accepted yet (${elapsedMin} min since posting).`,
              `தேர்ந்தெடுக்கப்பட்ட Trust இன்னும் ஏற்கவில்லை (பதிவிட்டு ${elapsedMin} நிமிடம்).`,
            )
          : trText(
              `No ${srcDistrict} trust accepted within 60 min (${elapsedMin} min elapsed). Verified trusts in other districts have now been notified.`,
              `${srcDistrict} மாவட்ட Trust 60 நிமிடத்திற்குள் ஏற்கவில்லை (${elapsedMin} நிமிடம்). பிற மாவட்ட Verified Trusts-க்கும் அறிவிப்பு அனுப்பப்பட்டுள்ளது.`,
            );
        items.push({
          id: `notif-prv-unacc-goods-${g.id}`,
          title: trText(
            `Unaccepted Goods (60+ min): ${g.itemName}`,
            `ஏற்கப்படாத பொருட்கள் (60+ நிமிடம்): ${g.itemName}`,
          ),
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
        title: trText(
          `Direct Food Offer: ${f.foodName}`,
          `நேரடி உணவு வழங்கல்: ${f.foodName}`,
        ),
        detail: trText(
          `${remaining} ${f.quantityUnit} offered directly to your trust from ${donationDistrict || 'Verified Provider'}.`,
          `${donationDistrict || 'Verified Provider'} மூலம் உங்கள் Trust-க்கு நேரடியாக ${remaining} ${f.quantityUnit} வழங்கப்படுகிறது.`,
        ),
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
        title: trText(
          `New Food in ${donationDistrict || 'Your District'}: ${f.foodName}`,
          `${donationDistrict || 'உங்கள் மாவட்டத்தில்'} புதிய உணவு: ${f.foodName}`,
        ),
        detail: trText(
          `${remaining} ${f.quantityUnit} available now at ${f.location}.`,
          `${f.location} இடத்தில் ${remaining} ${f.quantityUnit} இப்போது கிடைக்கிறது.`,
        ),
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
      title: trText(
        `Cross-District Food (60+ min): ${f.foodName}`,
        `பிற மாவட்ட உணவு (60+ நிமிடம்): ${f.foodName}`,
      ),
      detail: trText(
        `Posted in ${donationDistrict} (~${distInfo.distanceKm} km away; donor delivers up to ${f.maxTransportDistanceKm} km). Still unaccepted after 60 min.`,
        `${donationDistrict} மாவட்டத்தில் பதிவிடப்பட்டது (~${distInfo.distanceKm} km தூரம்; Donor ${f.maxTransportDistanceKm} km வரை delivery செய்வார்). 60 நிமிடத்திற்குப் பிறகும் ஏற்கப்படவில்லை.`,
      ),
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
        title: trText(
          `Direct Goods Offer: ${g.itemName}`,
          `நேரடி பொருள் வழங்கல்: ${g.itemName}`,
        ),
        detail: trText(
          `${remaining} ${g.quantityUnit} offered directly to your trust from ${donationDistrict || 'Verified Provider'}.`,
          `${donationDistrict || 'Verified Provider'} மூலம் உங்கள் Trust-க்கு நேரடியாக ${remaining} ${g.quantityUnit} வழங்கப்படுகிறது.`,
        ),
        to: '/ngo/available-goods',
        tone: 'forest',
      });
      return;
    }

    const isSame = sameDistrictName(donationDistrict, ngoDistrict);
    if (isSame) {
      items.push({
        id: `notif-ngo-goods-local-${g.id}`,
        title: trText(
          `New Goods in ${donationDistrict || 'Your District'}: ${g.itemName}`,
          `${donationDistrict || 'உங்கள் மாவட்டத்தில்'} புதிய பொருட்கள்: ${g.itemName}`,
        ),
        detail: trText(
          `${remaining} ${g.quantityUnit} available now at ${g.location}.`,
          `${g.location} இடத்தில் ${remaining} ${g.quantityUnit} இப்போது கிடைக்கிறது.`,
        ),
        to: '/ngo/available-goods',
        tone: 'forest',
      });
      return;
    }

    const elapsedMs = nowMs - new Date(g.createdAt).getTime();
    if (elapsedMs < UNACCEPTED_ESCALATION_MS) return;

    items.push({
      id: `notif-ngo-goods-cross-${g.id}`,
      title: trText(
        `Goods Unclaimed (60+ min) in ${donationDistrict || 'Other District'}: ${g.itemName}`,
        `${donationDistrict || 'பிற மாவட்ட'} பொருட்கள் (60+ நிமிடம்): ${g.itemName}`,
      ),
      detail: trText(
        `${remaining} ${g.quantityUnit} in ${donationDistrict || 'nearby district'} has not been accepted after 60 min.`,
        `${donationDistrict || 'அருகிலுள்ள மாவட்டத்தில்'} ${remaining} ${g.quantityUnit} 60 நிமிடத்திற்குப் பிறகும் ஏற்கப்படவில்லை.`,
      ),
      to: '/ngo/available-goods',
      tone: 'amber',
    });
  });

  return items;
}
