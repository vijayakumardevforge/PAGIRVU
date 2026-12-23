import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import {
  ArrowDownToLine,
  BarChart3,
  Bell,
  Building2,
  ChevronDown,
  ClipboardList,
  Clock,
  FileCheck2,
  HeartHandshake,
  History,
  Inbox,
  IndianRupee,
  LayoutDashboard,
  LogOut,
  LucideIcon,
  Mail,
  Menu,
  Package,
  PackageCheck,
  RotateCcw,
  Search,
  Settings,
  ShieldCheck,
  ShoppingBag,
  Truck,
  UserCheck,
  Users,
  UtensilsCrossed,
  X,
} from 'lucide-react';
import { PAGIRVU_IMAGES } from '../../assets/images';
import { BrandLogo } from '../../components/common/BrandLogo';
import { LanguageToggleButton } from '../../components/common/LanguageToggleButton';
import { useDemoApp } from '../../context/DemoAppContext';
import { useLanguage } from '../../context/LanguageContext';
import { UserRole } from '../../types';
import {
  getFoodSentForRequest,
  getGoodsSentForRequest,
  getRoleLabel,
  isFoodExpired,
} from '../../utils/format';
import {
  BellNotificationItem,
  buildDonationBellNotifications,
} from '../../utils/donationNotifications';
import {
  formatIstDateLabel,
  formatIstTimeLabel,
  getServerNow,
} from '../../utils/serverTime';

interface NavItem {
  label: string;
  to: string;
  icon: LucideIcon;
  end?: boolean;
  badgeCount?: number;
}

interface NavGroup {
  heading: string;
  items: NavItem[];
}

interface SearchHit {
  id: string;
  title: string;
  subtitle: string;
  category: string;
  to: string;
}

type AlertItem = BellNotificationItem;

const TONE_DOT: Record<AlertItem['tone'], string> = {
  amber: 'bg-[#D97706]',
  sky: 'bg-[#0284C7]',
  forest: 'bg-[#126B43]',
  rose: 'bg-[#B83D35]',
};

function getInitials(name?: string): string {
  if (!name) return 'PG';
  const parts = name.trim().split(/\s+/);
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

const LiveDigitalClock: React.FC = () => {
  const [now, setNow] = useState(() => getServerNow());

  useEffect(() => {
    const id = window.setInterval(() => setNow(getServerNow()), 1000);
    return () => window.clearInterval(id);
  }, []);

  const timeLabel = formatIstTimeLabel(now);
  const dateTooltip = `${formatIstDateLabel(now)} • Indian Standard Time (UTC+05:30)`;

  return (
    <div
      title={dateTooltip}
      className="hidden sm:inline-flex h-9 items-center gap-1.5 rounded-lg border border-[#E5E9E6] bg-[#F7F8F6] px-2.5 text-[12px] font-semibold tabular-nums text-[#182329]"
    >
      <Clock className="h-3.5 w-3.5 text-[#126B43]" aria-hidden="true" />
      <span>{timeLabel}</span>
      <span className="rounded bg-[#E5EFE8] px-1 py-0.5 text-[10px] font-bold text-[#126B43]">
        IST
      </span>
    </div>
  );
};

export const DashboardLayout: React.FC = () => {
  const { state, currentUser, currentOrganisation, isSyncing, logoutSession, refreshWorkspace } =
    useDemoApp();
  const { language, tr } = useLanguage();
  const location = useLocation();
  const navigate = useNavigate();

  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [searchFocused, setSearchFocused] = useState(false);
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const [accountMenuOpen, setAccountMenuOpen] = useState(false);
  const [nowMs, setNowMs] = useState(() => getServerNow().getTime());
  const [seenNotifKeys, setSeenNotifKeys] = useState<string[]>([]);

  const searchRef = useRef<HTMLDivElement>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);
  const notifRef = useRef<HTMLDivElement>(null);
  const accountRef = useRef<HTMLDivElement>(null);
  const drawerTouchStartRef = useRef<{ x: number; y: number } | null>(null);

  useEffect(() => {
    const id = window.setInterval(() => setNowMs(getServerNow().getTime()), 30_000);
    return () => window.clearInterval(id);
  }, []);

  useEffect(() => {
    setMobileNavOpen(false);
    setNotificationsOpen(false);
    setAccountMenuOpen(false);
    setSearchFocused(false);
  }, [location.pathname]);

  useEffect(() => {
    if (!mobileNavOpen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const mediaQuery = window.matchMedia('(min-width: 1024px)');
    const handleViewportChange = (e: MediaQueryListEvent) => {
      if (e.matches) setMobileNavOpen(false);
    };
    mediaQuery.addEventListener('change', handleViewportChange);
    return () => {
      document.body.style.overflow = prevOverflow;
      mediaQuery.removeEventListener('change', handleViewportChange);
    };
  }, [mobileNavOpen]);

  useEffect(() => {
    const handleOutside = (e: MouseEvent) => {
      const target = e.target as Node;
      if (searchRef.current && !searchRef.current.contains(target)) {
        setSearchFocused(false);
      }
      if (notifRef.current && !notifRef.current.contains(target)) {
        setNotificationsOpen(false);
      }
      if (accountRef.current && !accountRef.current.contains(target)) {
        setAccountMenuOpen(false);
      }
    };
    const handleKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        searchInputRef.current?.focus();
        setSearchFocused(true);
      }
      if (e.key === 'Escape') {
        setSearchFocused(false);
        setNotificationsOpen(false);
        setAccountMenuOpen(false);
        setMobileNavOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    document.addEventListener('keydown', handleKey);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      document.removeEventListener('keydown', handleKey);
    };
  }, []);

  const role: UserRole = currentUser?.role ?? 'PROVIDER';

  const pendingOrgsCount = useMemo(
    () =>
      state.organisations.filter(
        (o) => o.verificationStatus === 'PENDING' && Boolean(o.submittedForReviewAt),
      ).length,
    [state.organisations],
  );

  const navConfig = useMemo((): {
    homePath: string;
    groups: NavGroup[];
    bottomItems: NavItem[];
  } => {
    if (role === 'MANAGER_OWNER') {
      return {
        homePath: '/manager',
        groups: [
          {
            heading: tr('Management', 'மேலாண்மை'),
            items: [
              { label: 'Dashboard', to: '/manager', icon: LayoutDashboard, end: true },
              {
                label: tr('Admin Management', 'Admin மேலாண்மை'),
                to: '/manager/admins',
                icon: ShieldCheck,
              },
              {
                label: tr('Organisations', 'நிறுவனங்கள்'),
                to: '/manager/organisations',
                icon: Building2,
                badgeCount: pendingOrgsCount || undefined,
              },
              {
                label: tr('Donation Overview', 'நன்கொடை விவரம்'),
                to: '/manager/donations',
                icon: Package,
              },
              { label: tr('Reports', 'அறிக்கைகள்'), to: '/manager/reports', icon: BarChart3 },
              { label: tr('Audit Logs', 'Audit பதிவுகள்'), to: '/manager/audit-logs', icon: History },
            ],
          },
        ],
        bottomItems: [{ label: tr('Settings', 'அமைப்புகள்'), to: '/manager/settings', icon: Settings }],
      };
    }

    if (role === 'ADMIN') {
      return {
        homePath: '/admin',
        groups: [
          {
            heading: tr('Administration', 'நிர்வாகம்'),
            items: [
              { label: 'Dashboard', to: '/admin', icon: LayoutDashboard, end: true },
              {
                label: tr('Verification Queue', 'Verification வரிசை'),
                to: '/admin/verification',
                icon: FileCheck2,
                badgeCount: pendingOrgsCount || undefined,
              },
              {
                label: tr('All Organisations', 'அனைத்து நிறுவனங்கள்'),
                to: '/admin/organisations',
                icon: Building2,
              },
              { label: tr('Providers', 'Donors / Providers'), to: '/admin/providers', icon: Truck },
              { label: tr('NGOs', 'Trust / NGOs'), to: '/admin/ngos', icon: HeartHandshake },
            ],
          },
          {
            heading: tr('Monitoring', 'கண்காணிப்பு'),
            items: [
              {
                label: tr('Food Donations', 'உணவு நன்கொடைகள்'),
                to: '/admin/food-donations',
                icon: UtensilsCrossed,
              },
              {
                label: tr('Goods Donations', 'பொருள் நன்கொடைகள்'),
                to: '/admin/goods-donations',
                icon: Package,
              },
              {
                label: tr('Money Records', 'பணப் பதிவுகள்'),
                to: '/admin/money-records',
                icon: IndianRupee,
              },
              { label: tr('Reports', 'அறிக்கைகள்'), to: '/admin/reports', icon: BarChart3 },
              {
                label: tr('Audit History', 'Audit வரலாறு'),
                to: '/admin/audit-history',
                icon: History,
              },
              {
                label: tr('Inquiries', 'விசாரணைகள்'),
                to: '/admin/inquiries',
                icon: Mail,
                badgeCount: state.contactSubmissions.length || undefined,
              },
            ],
          },
        ],
        bottomItems: [{ label: 'Profile', to: '/admin/profile', icon: UserCheck }],
      };
    }

    if (role === 'PROVIDER') {
      const orgId = currentUser?.organisationId;
      const myFoodIds = new Set(
        state.foodDonations
          .filter((f) => f.providerOrganisationId === orgId)
          .map((f) => f.id),
      );
      const myGoodsIds = new Set(
        state.goodsDonations
          .filter((g) => g.providerOrganisationId === orgId)
          .map((g) => g.id),
      );
      const pendingReqCount =
        state.foodDonationRequests.filter(
          (r) =>
            myFoodIds.has(r.foodDonationId) &&
            (r.status === 'PENDING' || r.status === 'REVISION_PROPOSED'),
        ).length +
        state.goodsDonationRequests.filter(
          (r) =>
            myGoodsIds.has(r.goodsDonationId) &&
            (r.status === 'PENDING' || r.status === 'REVISION_PROPOSED'),
        ).length;

      return {
        homePath: '/provider',
        groups: [
          {
            heading: tr('Donations', 'நன்கொடைகள்'),
            items: [
              { label: 'Dashboard', to: '/provider', icon: LayoutDashboard, end: true },
              {
                label: tr('Food Donations', 'உணவு நன்கொடைகள்'),
                to: '/provider/food-donations',
                icon: UtensilsCrossed,
              },
              {
                label: tr('Goods Donations', 'பொருள் நன்கொடைகள்'),
                to: '/provider/goods-donations',
                icon: Package,
              },
              {
                label: tr('NGO Requirements', 'NGO தேவைகள்'),
                to: '/provider/requirements',
                icon: ClipboardList,
              },
            ],
          },
          {
            heading: tr('Fulfilment', 'நிறைவேற்றம்'),
            items: [
              {
                label: tr('Incoming Requests', 'வரும் கோரிக்கைகள்'),
                to: '/provider/requests',
                icon: Inbox,
                badgeCount: pendingReqCount || undefined,
              },
              { label: tr('Handovers', 'ஒப்படைப்புகள்'), to: '/provider/handovers', icon: Truck },
              { label: tr('Money Records', 'பணப் பதிவுகள்'), to: '/provider/money', icon: IndianRupee },
              {
                label: tr('Donation History', 'நன்கொடை வரலாறு'),
                to: '/provider/history',
                icon: History,
              },
            ],
          },
        ],
        bottomItems: [{ label: tr('Org Profile', 'நிறுவன Profile'), to: '/provider/profile', icon: Settings }],
      };
    }

    const ngoOrgId = currentUser?.organisationId;
    const pendingNgoActions =
      state.foodDonationRequests.filter(
        (r) =>
          r.ngoOrganisationId === ngoOrgId &&
          (r.status === 'REVISION_PROPOSED' ||
            (r.initiatedBy === 'PROVIDER' && r.status === 'PENDING')),
      ).length +
      state.goodsDonationRequests.filter(
        (r) =>
          r.ngoOrganisationId === ngoOrgId &&
          (r.status === 'REVISION_PROPOSED' ||
            (r.initiatedBy === 'PROVIDER' && r.status === 'PENDING')),
      ).length;

    return {
      homePath: '/ngo',
      groups: [
        {
          heading: tr('Discover & Needs', 'தேடல் & தேவைகள்'),
          items: [
            { label: 'Dashboard', to: '/ngo', icon: LayoutDashboard, end: true },
            { label: tr('Available Food', 'கிடைக்கும் உணவு'), to: '/ngo/available-food', icon: UtensilsCrossed },
            { label: tr('Available Goods', 'கிடைக்கும் பொருட்கள்'), to: '/ngo/available-goods', icon: Package },
            {
              label: tr('Food Requirements', 'உணவு தேவைகள்'),
              to: '/ngo/food-requirements',
              icon: ClipboardList,
            },
            {
              label: tr('Goods Requirements', 'பொருள் தேவைகள்'),
              to: '/ngo/goods-requirements',
              icon: ShoppingBag,
            },
          ],
        },
        {
          heading: tr('Fulfilment & Records', 'நிறைவேற்றம் & பதிவுகள்'),
          items: [
            { label: tr('My Requests', 'என் கோரிக்கைகள்'), to: '/ngo/requests', icon: Inbox },
            {
              label: tr('Incoming Offers', 'வரும் நன்கொடைகள்'),
              to: '/ngo/incoming-donations',
              icon: ArrowDownToLine,
              badgeCount: pendingNgoActions || undefined,
            },
            {
              label: tr('Receipt Confirmation', 'பெறுதல் உறுதி'),
              to: '/ngo/handover-confirmation',
              icon: PackageCheck,
            },
            { label: tr('Money Contributions', 'பண உதவிகள்'), to: '/ngo/money', icon: IndianRupee },
            { label: tr('Distribution', 'விநியோகம்'), to: '/ngo/distribution', icon: Users },
            { label: tr('Donation History', 'நன்கொடை வரலாறு'), to: '/ngo/history', icon: History },
          ],
        },
      ],
      bottomItems: [{ label: tr('Org Profile', 'நிறுவன Profile'), to: '/ngo/profile', icon: Settings }],
    };
  }, [role, pendingOrgsCount, currentUser, state, tr]);

  const allNavItems = useMemo(
    () => [...navConfig.groups.flatMap((g) => g.items), ...navConfig.bottomItems],
    [navConfig],
  );

  const currentPageLabel = useMemo(() => {
    const path = location.pathname;
    if (/\/admin\/organisations\/[^/]+/.test(path)) return tr('Organisation Profile', 'நிறுவன Profile');
    if (path.includes('/food-donations/new')) return tr('Publish Food Donation', 'உணவு நன்கொடை பதிவிடுக');
    if (path.includes('/goods-donations/new')) return tr('Publish Goods Donation', 'பொருள் நன்கொடை பதிவிடுக');
    if (/\/provider\/food-donations\/[^/]+/.test(path)) return tr('Food Donation Details', 'உணவு நன்கொடை விவரங்கள்');
    if (/\/provider\/goods-donations\/[^/]+/.test(path)) return tr('Goods Donation Details', 'பொருள் நன்கொடை விவரங்கள்');

    const exact = allNavItems.find((item) => item.to === path);
    if (exact) return exact.label;

    const prefix = allNavItems.find(
      (item) => !item.end && item.to !== navConfig.homePath && path.startsWith(item.to),
    );
    return prefix?.label ?? 'Dashboard';
  }, [allNavItems, location.pathname, navConfig.homePath, tr]);

  const searchResults = useMemo<SearchHit[]>(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return [];
    const hits: SearchHit[] = [];

    if (role === 'MANAGER_OWNER' || role === 'ADMIN') {
      state.organisations.forEach((org) => {
        if (
          org.name.toLowerCase().includes(q) ||
          org.city.toLowerCase().includes(q) ||
          org.registrationNumber.toLowerCase().includes(q)
        ) {
          hits.push({
            id: `org-${org.id}`,
            title: org.name,
            subtitle: `${org.organisationType} · ${org.verificationStatus} · ${org.city}`,
            category: 'Organisation',
            to:
              role === 'MANAGER_OWNER'
                ? '/manager/organisations'
                : `/admin/organisations/${org.id}`,
          });
        }
      });

      state.foodDonations.forEach((f) => {
        if (f.foodName.toLowerCase().includes(q) || f.location.toLowerCase().includes(q)) {
          hits.push({
            id: `food-${f.id}`,
            title: f.foodName,
            subtitle: `${f.totalQuantity} ${f.quantityUnit} · ${f.status}`,
            category: 'Food',
            to: role === 'MANAGER_OWNER' ? '/manager/donations' : '/admin/food-donations',
          });
        }
      });

      state.goodsDonations.forEach((g) => {
        if (g.itemName.toLowerCase().includes(q) || g.location.toLowerCase().includes(q)) {
          hits.push({
            id: `goods-${g.id}`,
            title: g.itemName,
            subtitle: `${g.totalQuantity} ${g.quantityUnit} · ${g.status}`,
            category: 'Goods',
            to: role === 'MANAGER_OWNER' ? '/manager/donations' : '/admin/goods-donations',
          });
        }
      });

      state.auditRecords.forEach((a) => {
        if (a.summary.toLowerCase().includes(q) || a.actorName.toLowerCase().includes(q)) {
          hits.push({
            id: `aud-${a.id}`,
            title: a.actorName,
            subtitle: a.summary,
            category: 'Log',
            to: role === 'MANAGER_OWNER' ? '/manager/audit-logs' : '/admin/audit-history',
          });
        }
      });

      if (role === 'ADMIN') {
        state.contactSubmissions.forEach((c) => {
          if (
            c.name.toLowerCase().includes(q) ||
            c.email.toLowerCase().includes(q) ||
            c.subject.toLowerCase().includes(q) ||
            c.organisationName.toLowerCase().includes(q)
          ) {
            hits.push({
              id: `inq-${c.id}`,
              title: c.subject,
              subtitle: `${c.name} · ${c.email}`,
              category: 'Inquiry',
              to: '/admin/inquiries',
            });
          }
        });
      }
    } else if (role === 'PROVIDER') {
      const orgId = currentUser?.organisationId;
      state.foodDonations
        .filter((f) => f.providerOrganisationId === orgId)
        .forEach((f) => {
          if (f.foodName.toLowerCase().includes(q) || f.location.toLowerCase().includes(q)) {
            hits.push({
              id: `pf-${f.id}`,
              title: f.foodName,
              subtitle: `${f.totalQuantity} ${f.quantityUnit} · ${isFoodExpired(f) ? 'EXPIRED' : f.status}`,
              category: 'My Food',
              to: `/provider/food-donations/${f.id}`,
            });
          }
        });
      state.goodsDonations
        .filter((g) => g.providerOrganisationId === orgId)
        .forEach((g) => {
          if (g.itemName.toLowerCase().includes(q) || g.location.toLowerCase().includes(q)) {
            hits.push({
              id: `pg-${g.id}`,
              title: g.itemName,
              subtitle: `${g.totalQuantity} ${g.quantityUnit} · ${g.status}`,
              category: 'My Goods',
              to: `/provider/goods-donations/${g.id}`,
            });
          }
        });
      state.foodRequirements.forEach((req) => {
        if (req.title.toLowerCase().includes(q) || req.location.toLowerCase().includes(q)) {
          hits.push({
            id: `pfr-${req.id}`,
            title: req.title,
            subtitle: `NGO need · ${req.requiredQuantity} ${req.quantityUnit}`,
            category: 'NGO Requirement',
            to: '/provider/requirements',
          });
        }
      });
      state.goodsRequirements.forEach((req) => {
        if (req.itemName.toLowerCase().includes(q) || req.location.toLowerCase().includes(q)) {
          hits.push({
            id: `pgr-${req.id}`,
            title: req.itemName,
            subtitle: `NGO need · ${req.requiredQuantity} ${req.quantityUnit}`,
            category: 'NGO Requirement',
            to: '/provider/requirements',
          });
        }
      });
    } else {
      const ngoOrgId = currentUser?.organisationId;
      state.foodDonations
        .filter((f) => f.status !== 'CLOSED' && !isFoodExpired(f))
        .forEach((f) => {
          if (f.foodName.toLowerCase().includes(q) || f.location.toLowerCase().includes(q)) {
            hits.push({
              id: `nf-${f.id}`,
              title: f.foodName,
              subtitle: `${f.remainingServings ?? f.totalQuantity} ${f.quantityUnit} · ${f.status}`,
              category: 'Food Offer',
              to: '/ngo/available-food',
            });
          }
        });
      state.goodsDonations
        .filter((g) => g.status !== 'CLOSED')
        .forEach((g) => {
          if (g.itemName.toLowerCase().includes(q) || g.location.toLowerCase().includes(q)) {
            hits.push({
              id: `ng-${g.id}`,
              title: g.itemName,
              subtitle: `${g.remainingQuantity ?? g.totalQuantity} ${g.quantityUnit} · ${g.status}`,
              category: 'Goods Offer',
              to: '/ngo/available-goods',
            });
          }
        });
      state.foodRequirements
        .filter((req) => req.ngoOrganisationId === ngoOrgId)
        .forEach((req) => {
          if (req.title.toLowerCase().includes(q) || req.location.toLowerCase().includes(q)) {
            hits.push({
              id: `nfr-${req.id}`,
              title: req.title,
              subtitle: `My food need · ${req.requiredQuantity} ${req.quantityUnit}`,
              category: 'My Requirement',
              to: '/ngo/food-requirements',
            });
          }
        });
      state.goodsRequirements
        .filter((req) => req.ngoOrganisationId === ngoOrgId)
        .forEach((req) => {
          if (req.itemName.toLowerCase().includes(q) || req.location.toLowerCase().includes(q)) {
            hits.push({
              id: `ngr-${req.id}`,
              title: req.itemName,
              subtitle: `My goods need · ${req.requiredQuantity} ${req.quantityUnit}`,
              category: 'My Requirement',
              to: '/ngo/goods-requirements',
            });
          }
        });
    }

    allNavItems.forEach((nav) => {
      if (nav.label.toLowerCase().includes(q)) {
        hits.push({
          id: `nav-${nav.to}`,
          title: nav.label,
          subtitle: 'Go to section',
          category: 'Navigation',
          to: nav.to,
        });
      }
    });

    return hits.slice(0, 8);
  }, [searchQuery, role, state, currentUser, allNavItems]);

  const notifications = useMemo<AlertItem[]>(() => {
    const items: AlertItem[] = [];
    if (role === 'MANAGER_OWNER' || role === 'ADMIN') {
        state.organisations
        .filter((o) => o.verificationStatus === 'PENDING' && Boolean(o.submittedForReviewAt))
        .forEach((o) => {
          items.push({
            id: `notif-org-${o.id}`,
            title: tr(`${o.name} awaiting review`, `${o.name} — ஆய்வுக்காக நிலுவையில்`),
            detail: tr(
              `${o.organisationType} submitted documents for verification.`,
              `${o.organisationType} verification ஆவணங்களைச் சமர்ப்பித்துள்ளது.`,
            ),
            to: role === 'MANAGER_OWNER' ? '/manager/organisations' : '/admin/verification',
            tone: 'amber',
          });
        });
      state.moneyDonations
        .filter((m) => m.confirmationStatus === 'DISPUTED')
        .forEach((m) => {
          items.push({
            id: `notif-mon-${m.id}`,
            title: tr('Disputed money record', 'சர்ச்சைக்குரிய பணப் பதிவு'),
            detail: tr(
              `Reported amount ${m.currency} ${m.reportedAmount} flagged for discrepancy.`,
              `அறிவிக்கப்பட்ட தொகை ${m.currency} ${m.reportedAmount} வேறுபாடாகக் குறிக்கப்பட்டுள்ளது.`,
            ),
            to: role === 'MANAGER_OWNER' ? '/manager/donations' : '/admin/money-records',
            tone: 'rose',
          });
        });
      const foodDiscrepancies = state.foodHandovers.filter(
        (h) => h.confirmationStatus === 'DISCREPANCY_FLAGGED',
      ).length;
      const goodsDiscrepancies = state.goodsHandovers.filter(
        (h) => h.confirmationStatus === 'DISCREPANCY_FLAGGED',
      ).length;
      const discrepancyCount = foodDiscrepancies + goodsDiscrepancies;
      if (discrepancyCount > 0) {
        const discrepancyDest =
          role === 'MANAGER_OWNER'
            ? '/manager/donations'
            : goodsDiscrepancies > 0 && foodDiscrepancies === 0
              ? '/admin/goods-donations'
              : '/admin/food-donations';
        items.push({
          id: 'notif-disc',
          title: tr(
            `${discrepancyCount} handover discrepanc${discrepancyCount === 1 ? 'y' : 'ies'}`,
            `${discrepancyCount} ஒப்படைப்பு அளவு வேறுபாடு`,
          ),
          detail: tr(
            'Inspect donation monitoring logs for quantity differences.',
            'அளவு வேறுபாடுகளுக்கு நன்கொடை கண்காணிப்புப் பதிவுகளைப் பார்க்கவும்.',
          ),
          to: discrepancyDest,
          tone: 'rose',
        });
      }
    } else if (role === 'PROVIDER') {
      const orgId = currentUser?.organisationId;
      const myFoodIds = new Set(
        state.foodDonations
          .filter((f) => f.providerOrganisationId === orgId)
          .map((f) => f.id),
      );
      const myGoodsIds = new Set(
        state.goodsDonations
          .filter((g) => g.providerOrganisationId === orgId)
          .map((g) => g.id),
      );
      const reqsWaiting =
        state.foodDonationRequests.filter(
          (r) => myFoodIds.has(r.foodDonationId) && r.status === 'PENDING',
        ).length +
        state.goodsDonationRequests.filter(
          (r) => myGoodsIds.has(r.goodsDonationId) && r.status === 'PENDING',
        ).length;
      if (reqsWaiting > 0) {
        items.push({
          id: 'notif-prv-req',
          title: tr(
            `${reqsWaiting} incoming NGO request${reqsWaiting === 1 ? '' : 's'}`,
            `${reqsWaiting} புதிய NGO கோரிக்கைகள்`,
          ),
          detail: tr(
            'Review and accept, revise, or reject pending requests.',
            'நிலுவையில் உள்ள கோரிக்கைகளை ஏற்றுக்கொள்ளவும் அல்லது பரிசீலிக்கவும்.',
          ),
          to: '/provider/requests',
          tone: 'amber',
        });
      }
      const awaitingHandover =
        state.foodDonationRequests.filter(
          (r) =>
            myFoodIds.has(r.foodDonationId) &&
            r.status === 'ACCEPTED' &&
            (r.agreedQuantity ?? r.proposedQuantity) >
              getFoodSentForRequest(r.id, state.foodHandovers),
        ).length +
        state.goodsDonationRequests.filter(
          (r) =>
            myGoodsIds.has(r.goodsDonationId) &&
            r.status === 'ACCEPTED' &&
            (r.agreedQuantity ?? r.proposedQuantity) >
              getGoodsSentForRequest(r.id, state.goodsHandovers),
        ).length;
      if (awaitingHandover > 0) {
        items.push({
          id: 'notif-prv-ho',
          title: tr(
            `${awaitingHandover} approved batch${awaitingHandover === 1 ? '' : 'es'} awaiting handover`,
            `ஒப்படைப்புக்குத் தயாரான ${awaitingHandover} நன்கொடைகள்`,
          ),
          detail: tr(
            'Mark dispatch details once items are handed over.',
            'பொருட்கள் அனுப்பப்பட்டவுடன் ஒப்படைப்பு விவரங்களைப் பதிவு செய்க.',
          ),
          to: '/provider/handovers',
          tone: 'sky',
        });
      }
      items.push(
        ...buildDonationBellNotifications({
          role,
          state,
          currentOrgId: orgId,
          nowMs,
        }),
      );
    } else {
      const ngoOrgId = currentUser?.organisationId;
      const incomingCount =
        state.foodDonationRequests.filter(
          (r) =>
            r.ngoOrganisationId === ngoOrgId &&
            (r.status === 'REVISION_PROPOSED' ||
              (r.initiatedBy === 'PROVIDER' && r.status === 'PENDING')),
        ).length +
        state.goodsDonationRequests.filter(
          (r) =>
            r.ngoOrganisationId === ngoOrgId &&
            (r.status === 'REVISION_PROPOSED' ||
              (r.initiatedBy === 'PROVIDER' && r.status === 'PENDING')),
        ).length;
      if (incomingCount > 0) {
        items.push({
          id: 'notif-ngo-inc',
          title: tr(
            `${incomingCount} incoming provider offer${incomingCount === 1 ? '' : 's'}`,
            `${incomingCount} Provider நன்கொடை வழங்கல்கள்`,
          ),
          detail: tr(
            'Review quantities proposed against your published needs.',
            'உங்கள் தேவைகளுக்கு Provider வழங்கிய அளவுகளைப் பரிசீலிக்கவும்.',
          ),
          to: '/ngo/incoming-donations',
          tone: 'amber',
        });
      }
      const awaitingReceipt =
        state.foodHandovers.filter(
          (h) =>
            h.confirmationStatus === 'HANDED_OVER' &&
            state.foodDonationRequests.some(
              (r) => r.id === h.foodDonationRequestId && r.ngoOrganisationId === ngoOrgId,
            ),
        ).length +
        state.goodsHandovers.filter(
          (h) =>
            h.confirmationStatus === 'HANDED_OVER' &&
            state.goodsDonationRequests.some(
              (r) => r.id === h.goodsDonationRequestId && r.ngoOrganisationId === ngoOrgId,
            ),
        ).length;
      if (awaitingReceipt > 0) {
        items.push({
          id: 'notif-ngo-rcpt',
          title: tr(
            `${awaitingReceipt} handover${awaitingReceipt === 1 ? '' : 's'} to confirm`,
            `உறுதி செய்ய வேண்டிய ${awaitingReceipt} ஒப்படைப்புகள்`,
          ),
          detail: tr(
            'Record actual received quantity and condition.',
            'பெறப்பட்ட உண்மையான அளவு மற்றும் நிலையைப் பதிவு செய்க.',
          ),
          to: '/ngo/handover-confirmation',
          tone: 'sky',
        });
      }
      const pendingMoney = state.moneyDonations.filter(
        (m) => m.ngoOrganisationId === ngoOrgId && m.confirmationStatus === 'REPORTED',
      ).length;
      if (pendingMoney > 0) {
        items.push({
          id: 'notif-ngo-money',
          title: tr(
            `${pendingMoney} external money report${pendingMoney === 1 ? '' : 's'} to confirm`,
            `உறுதி செய்ய வேண்டிய ${pendingMoney} பண உதவிப் பதிவுகள்`,
          ),
          detail: tr(
            'Verify or dispute donor-reported direct bank/UPI amounts.',
            'Donor நேரடி Bank / UPI மூலம் அனுப்பிய தொகையை உறுதி செய்யவும்.',
          ),
          to: '/ngo/money',
          tone: 'forest',
        });
      }
      items.push(
        ...buildDonationBellNotifications({
          role,
          state,
          currentOrgId: ngoOrgId,
          nowMs,
        }),
      );
    }
    return items;
  }, [role, state, currentUser, nowMs, tr]);

  const notifStorageKey = currentUser?.id ? `pagirvu_seen_notifs_${currentUser.id}` : null;
  const getNotifKey = (n: AlertItem) => `${n.id}::${n.title}`;

  useEffect(() => {
    if (!notifStorageKey) {
      setSeenNotifKeys([]);
      return;
    }
    try {
      const raw = window.localStorage.getItem(notifStorageKey);
      const parsed = raw ? JSON.parse(raw) : [];
      setSeenNotifKeys(Array.isArray(parsed) ? parsed.filter((x): x is string => typeof x === 'string') : []);
    } catch {
      setSeenNotifKeys([]);
    }
  }, [notifStorageKey]);

  // Remove stale seen keys once workspace sync settles so future brand-new alerts re-trigger the badge
  useEffect(() => {
    if (!notifStorageKey || isSyncing || state.currentUserId !== currentUser?.id) return;
    const activeKeys = new Set(notifications.map(getNotifKey));
    setSeenNotifKeys((prev) => {
      const filtered = prev.filter((k) => activeKeys.has(k));
      if (filtered.length === prev.length) return prev;
      try {
        window.localStorage.setItem(notifStorageKey, JSON.stringify(filtered));
      } catch {
        // ignore storage quota errors
      }
      return filtered;
    });
  }, [notifStorageKey, isSyncing, state.currentUserId, currentUser?.id, notifications]);

  const seenSet = useMemo(() => new Set(seenNotifKeys), [seenNotifKeys]);
  const unreadNotifCount = useMemo(
    () => notifications.filter((n) => !seenSet.has(getNotifKey(n))).length,
    [notifications, seenSet],
  );

  const markAllNotificationsSeen = () => {
    if (!notifStorageKey || notifications.length === 0) return;
    const next = Array.from(new Set([...seenNotifKeys, ...notifications.map(getNotifKey)]));
    setSeenNotifKeys(next);
    try {
      window.localStorage.setItem(notifStorageKey, JSON.stringify(next));
    } catch {
      // ignore storage quota errors
    }
  };

  const handleLogout = async () => {
    await logoutSession();
    navigate('/login');
  };

  const renderSidebarContent = (compact: boolean, gradientPrefix: string) => (
    <div className="relative flex h-full flex-col overflow-hidden bg-[#073B35] text-[#F1F5F3]">
      {/* Subtle Bottom Wave Accent matching design reference */}
      <svg
        aria-hidden="true"
        viewBox="0 0 260 180"
        preserveAspectRatio="none"
        className="pointer-events-none select-none absolute inset-x-0 bottom-0 z-0 h-44 w-full"
      >
        <defs>
          <linearGradient id={`pgSidebarWaveA-${gradientPrefix}`} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#1D7A50" stopOpacity="0.34" />
            <stop offset="55%" stopColor="#2E9461" stopOpacity="0.24" />
            <stop offset="100%" stopColor="#073B35" stopOpacity="0.05" />
          </linearGradient>
          <linearGradient id={`pgSidebarWaveB-${gradientPrefix}`} x1="0" y1="1" x2="1" y2="0">
            <stop offset="0%" stopColor="#174E43" stopOpacity="0.55" />
            <stop offset="100%" stopColor="#45A96E" stopOpacity="0.16" />
          </linearGradient>
        </defs>
        <path
          d="M0,112 C48,88 94,132 146,110 C192,90 226,64 260,72 L260,180 L0,180 Z"
          fill={`url(#pgSidebarWaveA-${gradientPrefix})`}
        />
        <path
          d="M0,136 C56,154 114,92 178,108 C218,118 242,106 260,94 L260,180 L0,180 Z"
          fill={`url(#pgSidebarWaveB-${gradientPrefix})`}
        />
      </svg>

      <div className="relative z-10 flex h-full flex-col">
      <div
        className={`flex h-16 shrink-0 items-center border-b border-[#174E43] ${
          compact ? 'justify-center px-2' : 'justify-between px-5'
        }`}
      >
        <BrandLogo to={navConfig.homePath} dark compact={compact} />
        {!compact && (
          <button
            type="button"
            onClick={() => setMobileNavOpen(false)}
            tabIndex={mobileNavOpen ? 0 : -1}
            aria-label="Close navigation menu"
            className="rounded-lg p-1.5 text-[#D8E5DF] hover:bg-[#174E43] hover:text-white active:scale-95 transition-all duration-150 lg:hidden"
          >
            <X className="h-5 w-5" />
          </button>
        )}
      </div>

      {/* Role Context Display */}
      {!compact && (
        <div className="border-b border-[#174E43]/70 px-5 py-3">
          <div className="text-[11px] font-medium uppercase tracking-wider text-[#9BBFB6]">
            {tr('Active Workspace', 'செயலில் உள்ள பகுதி')}
          </div>
          <div className="mt-0.5 text-[14px] font-semibold text-[#F1F5F3]">
            {getRoleLabel(role, language)}
          </div>
        </div>
      )}

      <nav
        className={`flex-1 overflow-y-auto py-4 space-y-5 ${compact ? 'px-2.5' : 'px-3.5'}`}
        aria-label="Workspace navigation"
      >
        {navConfig.groups.map((group) => (
          <div key={group.heading}>
            {!compact && navConfig.groups.length > 1 && (
              <div className="mb-2 px-3 text-[11px] font-semibold uppercase tracking-[0.08em] text-[#9BBFB6]">
                {group.heading}
              </div>
            )}
            <div className="space-y-1">
              {group.items.map((item) => {
                const Icon = item.icon;
                return (
                  <NavLink
                    key={item.to}
                    to={item.to}
                    end={item.end}
                    title={compact ? item.label : undefined}
                    onClick={() => setMobileNavOpen(false)}
                    className={({ isActive }) =>
                      `flex items-center rounded-lg text-[14px] transition-all duration-150 active:scale-[0.98] ${
                        compact ? 'justify-center p-2.5' : 'justify-between gap-2.5 px-3 py-2.5'
                      } ${
                        isActive
                          ? 'bg-[#DDF3D7] font-semibold text-[#174B38] shadow-sm'
                          : 'font-medium text-[#F1F5F3]/90 hover:bg-[#174E43] hover:text-white'
                      }`
                    }
                  >
                    {({ isActive }) => (
                      <>
                        <span className="flex items-center gap-3 min-w-0">
                          <Icon
                            className={`h-[18px] w-[18px] shrink-0 ${
                              isActive ? 'text-[#174B38]' : 'text-[#B9D5CD]'
                            }`}
                          />
                          {!compact && (
                            <span
                              className={
                                language === 'ta'
                                  ? 'text-[13.5px] leading-snug break-words'
                                  : 'truncate'
                              }
                            >
                              {item.label}
                            </span>
                          )}
                        </span>
                        {!compact && item.badgeCount !== undefined && item.badgeCount > 0 && (
                          <span
                            className={`rounded-full px-2 py-0.5 text-[11px] font-semibold tabular-nums ${
                              isActive
                                ? 'bg-[#174B38] text-white'
                                : 'bg-[#174E43] text-[#DDF3D7]'
                            }`}
                          >
                            {item.badgeCount}
                          </span>
                        )}
                      </>
                    )}
                  </NavLink>
                );
              })}
            </div>
          </div>
        ))}
      </nav>

      <div
        className={`shrink-0 border-t border-[#174E43] space-y-1 ${
          compact ? 'p-2.5' : 'p-3.5'
        }`}
      >
        {navConfig.bottomItems.map((item) => {
          const Icon = item.icon;
          return (
            <NavLink
              key={item.to}
              to={item.to}
              title={compact ? item.label : undefined}
              onClick={() => setMobileNavOpen(false)}
              className={({ isActive }) =>
                `flex items-center rounded-lg text-[14px] transition-all duration-150 active:scale-[0.98] ${
                  compact ? 'justify-center p-2.5' : 'gap-3 px-3 py-2.5'
                } ${
                  isActive
                    ? 'bg-[#DDF3D7] font-semibold text-[#174B38]'
                    : 'font-medium text-[#F1F5F3]/90 hover:bg-[#174E43] hover:text-white'
                }`
              }
            >
              <Icon className="h-[18px] w-[18px] shrink-0" />
              {!compact && <span>{item.label}</span>}
            </NavLink>
          );
        })}

        <button
          type="button"
          onClick={handleLogout}
          title={compact ? tr('Logout', 'வெளியேறு (Logout)') : undefined}
          className={`flex w-full items-center rounded-lg text-[14px] font-medium text-[#F1F5F3]/90 hover:bg-[#174E43] hover:text-white transition-colors ${
            compact ? 'justify-center p-2.5' : 'gap-3 px-3 py-2.5'
          }`}
        >
          <LogOut className="h-[18px] w-[18px] shrink-0 text-[#B9D5CD]" />
          {!compact && <span>{tr('Logout', 'வெளியேறு (Logout)')}</span>}
        </button>
      </div>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-[#F7F8F6] text-[#182329]">
      {/* Fixed Desktop Sidebar */}
      <aside
        className={`hidden lg:fixed lg:inset-y-0 lg:left-0 lg:z-30 lg:flex lg:flex-col transition-all duration-200 ${
          sidebarCollapsed ? 'lg:w-[76px]' : 'lg:w-[260px]'
        }`}
      >
        {renderSidebarContent(sidebarCollapsed, 'desktop')}
      </aside>

      {/* Mobile & Tablet Drawer (always mounted on <lg for smooth GPU slide & backdrop fade) */}
      <div
        aria-hidden={!mobileNavOpen}
        className={`fixed inset-0 z-50 flex lg:hidden transition-[visibility] duration-300 ${
          mobileNavOpen ? 'visible pointer-events-auto' : 'invisible pointer-events-none'
        }`}
      >
        <div
          className={`fixed inset-0 bg-[#182329]/50 backdrop-blur-[2px] transition-opacity duration-300 ease-out ${
            mobileNavOpen ? 'opacity-100' : 'opacity-0'
          }`}
          onClick={() => setMobileNavOpen(false)}
          aria-hidden="true"
        />
        <aside
          onTouchStart={(e) => {
            const touch = e.touches[0];
            if (touch) {
              drawerTouchStartRef.current = { x: touch.clientX, y: touch.clientY };
            }
          }}
          onTouchEnd={(e) => {
            const start = drawerTouchStartRef.current;
            drawerTouchStartRef.current = null;
            const touch = e.changedTouches[0];
            if (!start || !touch) return;
            const dx = touch.clientX - start.x;
            const dy = Math.abs(touch.clientY - start.y);
            if (dx < -52 && Math.abs(dx) > dy * 1.2) {
              setMobileNavOpen(false);
            }
          }}
          className={`relative z-10 flex h-full w-[270px] max-w-[85vw] flex-col shadow-2xl transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] will-change-transform ${
            mobileNavOpen ? 'translate-x-0' : '-translate-x-full'
          }`}
        >
          {renderSidebarContent(false, 'mobile')}
        </aside>
      </div>

      {/* Main Content Area */}
      <div
        className={`flex min-h-screen flex-col transition-all duration-200 ${
          sidebarCollapsed ? 'lg:pl-[76px]' : 'lg:pl-[260px]'
        }`}
      >
        {/* Top Sticky Header */}
        <header className="sticky top-0 z-20 border-b border-[#E5E9E6] bg-white px-4 py-3 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between gap-4">
            <div className="flex items-center gap-3 min-w-0">
              {/* Mobile/Tablet Drawer Toggle */}
              <button
                type="button"
                onClick={() => setMobileNavOpen(true)}
                aria-label="Open navigation menu"
                aria-expanded={mobileNavOpen}
                className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-[#E5E9E6] bg-white text-[#182329] hover:bg-[#F7F8F6] active:scale-95 transition-all duration-150 lg:hidden"
              >
                <Menu className="h-5 w-5" />
              </button>

              {/* Desktop Sidebar Collapse Toggle */}
              <button
                type="button"
                onClick={() => setSidebarCollapsed((c) => !c)}
                aria-label={sidebarCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
                className="hidden lg:inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-[#E5E9E6] bg-white text-[#64716D] hover:bg-[#F7F8F6] hover:text-[#182329]"
              >
                <Menu className="h-4 w-4" />
              </button>

              <div className="min-w-0">
                <div className="text-[16px] sm:text-[18px] font-bold text-[#182329] truncate leading-tight">
                  {currentPageLabel}
                </div>
                <div className="flex items-center gap-1.5 text-[11px] sm:text-[12px] text-[#64716D] overflow-hidden whitespace-nowrap">
                  <Link to={navConfig.homePath} className="hover:text-[#126B43] shrink-0">
                    Pagirvu
                  </Link>
                  <span className="shrink-0">›</span>
                  <span className="shrink-0">{getRoleLabel(role, language)}</span>
                  <span className="shrink-0">›</span>
                  <span className="font-medium text-[#182329] truncate">{currentPageLabel}</span>
                </div>
              </div>
            </div>

            <div className="flex items-center gap-2 sm:gap-3 shrink-0">
              {/* Functional Global Search with Ctrl+K */}
              <div ref={searchRef} className="relative hidden md:block w-64 xl:w-80">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#64716D]" />
                <input
                  ref={searchInputRef}
                  type="text"
                  value={searchQuery}
                  onFocus={() => setSearchFocused(true)}
                  onChange={(e) => {
                    setSearchQuery(e.target.value);
                    setSearchFocused(true);
                  }}
                  placeholder={tr(
                    'Search organisations, donations, or logs...',
                    'நிறுவனங்கள், நன்கொடை...',
                  )}
                  aria-label="Global workspace search"
                  className="w-full rounded-lg border border-[#E5E9E6] bg-[#F7F8F6] py-1.5 pl-9 pr-16 text-[13px] text-[#182329] placeholder:text-[#7E8985] focus:border-[#126B43] focus:bg-white focus:outline-none"
                />
                {!searchQuery && !searchFocused && (
                  <kbd className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 rounded border border-[#D8DFDA] bg-white px-1.5 py-0.5 font-sans text-[10px] font-medium text-[#64716D]">
                    Ctrl + K
                  </kbd>
                )}
                {searchQuery && (
                  <button
                    type="button"
                    aria-label="Clear search"
                    onClick={() => setSearchQuery('')}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#64716D] hover:text-[#182329]"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                )}

                {searchFocused && searchQuery.trim() !== '' && (
                  <div className="absolute right-0 mt-2 w-80 rounded-[10px] border border-[#E5E9E6] bg-white p-2 shadow-[0_10px_28px_rgba(24,35,41,0.12)] z-40">
                    <div className="px-2 py-1 text-[11px] font-semibold uppercase tracking-wide text-[#64716D]">
                      {tr(`Search Results (${searchResults.length})`, `தேடல் முடிவுகள் (${searchResults.length})`)}
                    </div>
                    {searchResults.length === 0 ? (
                      <div className="px-3 py-4 text-center text-[12px] text-[#64716D]">
                        {tr('No matching records found in your workspace.', 'பொருத்தமான பதிவுகள் எதுவும் இல்லை.')}
                      </div>
                    ) : (
                      <div className="max-h-72 overflow-y-auto divide-y divide-[#F1F5F3]">
                        {searchResults.map((hit) => (
                          <button
                            key={hit.id}
                            type="button"
                            onClick={() => {
                              setSearchQuery('');
                              setSearchFocused(false);
                              navigate(hit.to);
                            }}
                            className="flex w-full items-start justify-between gap-2 rounded-md px-2.5 py-2 text-left hover:bg-[#F7F8F6]"
                          >
                            <div className="min-w-0">
                              <div className="text-[13px] font-semibold text-[#182329] truncate">
                                {hit.title}
                              </div>
                              <div className="text-[11px] text-[#64716D] truncate">
                                {hit.subtitle}
                              </div>
                            </div>
                            <span className="shrink-0 rounded bg-[#EEF2EE] px-1.5 py-0.5 text-[10px] font-semibold text-[#174B38]">
                              {hit.category}
                            </span>
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                )}
              </div>

              {/* Language Switcher (EN / தமிழ்) */}
              <LanguageToggleButton compact />

              {/* Live Digital Clock */}
              <LiveDigitalClock />

              {/* Functional Notifications Bell */}
              <div ref={notifRef} className="relative">
                <button
                  type="button"
                  onClick={() => {
                    const willOpen = !notificationsOpen;
                    setNotificationsOpen(willOpen);
                    setAccountMenuOpen(false);
                    if (willOpen) {
                      markAllNotificationsSeen();
                    }
                  }}
                  aria-label="Workspace notifications"
                  className="relative flex h-9 w-9 items-center justify-center rounded-lg border border-[#E5E9E6] bg-white text-[#182329] hover:bg-[#F7F8F6] transition-colors"
                >
                  <Bell className="h-[18px] w-[18px]" />
                  {unreadNotifCount > 0 && (
                    <span className="absolute -right-1 -top-1 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-[#B83D35] px-1 text-[10px] font-bold text-white">
                      {unreadNotifCount}
                    </span>
                  )}
                </button>

                {notificationsOpen && (
                  <div className="max-sm:fixed max-sm:inset-x-3 max-sm:top-[64px] max-sm:w-auto max-sm:animate-[pgMobileSheetIn_180ms_ease-out] sm:absolute sm:right-0 sm:mt-2 sm:w-80 rounded-[10px] border border-[#E5E9E6] bg-white p-2 shadow-[0_10px_28px_rgba(24,35,41,0.12)] z-40">
                    <div className="flex items-center justify-between border-b border-[#E5E9E6] px-2.5 py-2">
                      <span className="text-[13px] font-semibold text-[#182329]">
                        {tr('Actionable Notifications', 'முக்கிய அறிவிப்புகள்')}
                      </span>
                      <span className="text-[11px] font-medium text-[#64716D]">
                        {notifications.length}{' '}
                        {tr(`item${notifications.length === 1 ? '' : 's'}`, 'அறிவிப்பு')}
                      </span>
                    </div>
                    {notifications.length === 0 ? (
                      <div className="px-3 py-5 text-center text-[12px] text-[#64716D]">
                        {tr(
                          'All clear — no urgent actions pending right now.',
                          'எல்லாம் தயார் — அவசர நடவடிக்கைகள் எதுவும் இல்லை.',
                        )}
                      </div>
                    ) : (
                      <div className="mt-1 max-h-72 overflow-y-auto divide-y divide-[#F1F5F3]">
                        {notifications.map((n) => (
                          <button
                            key={n.id}
                            type="button"
                            onClick={() => {
                              setNotificationsOpen(false);
                              navigate(n.to);
                            }}
                            className="flex w-full items-start gap-2.5 rounded-md px-2.5 py-2.5 text-left hover:bg-[#F7F8F6]"
                          >
                            <span
                              className={`mt-1.5 h-2 w-2 shrink-0 rounded-full ${TONE_DOT[n.tone]}`}
                              aria-hidden="true"
                            />
                            <div className="min-w-0">
                              <div className="text-[13px] font-semibold text-[#182329]">{n.title}</div>
                              <div className="mt-0.5 text-[12px] text-[#64716D]">{n.detail}</div>
                            </div>
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                )}
              </div>

              {/* Account Avatar Dropdown */}
              <div ref={accountRef} className="relative">
                <button
                  type="button"
                  onClick={() => {
                    setAccountMenuOpen((o) => !o);
                    setNotificationsOpen(false);
                  }}
                  aria-label="Account menu"
                  className="flex items-center gap-2.5 rounded-lg border border-[#E5E9E6] bg-white px-2.5 py-1.5 hover:bg-[#F7F8F6] transition-colors"
                >
                  <div className="flex h-7 w-7 items-center justify-center rounded-full bg-[#174B38] text-[11px] font-bold text-[#DDF3D7]">
                    {getInitials(currentUser?.fullName)}
                  </div>
                  <div className="hidden sm:block text-left leading-tight">
                    <div className="text-[13px] font-semibold text-[#182329] max-w-[130px] truncate">
                      {currentUser?.fullName ?? 'Portal User'}
                    </div>
                    <div className="text-[11px] text-[#64716D]">{getRoleLabel(role, language)}</div>
                  </div>
                  <ChevronDown className="h-3.5 w-3.5 text-[#64716D]" />
                </button>

                {accountMenuOpen && (
                  <div className="absolute right-0 mt-2 w-64 max-sm:w-[min(17rem,calc(100vw-1.5rem))] max-sm:animate-[pgMobileSheetIn_180ms_ease-out] rounded-[10px] border border-[#E5E9E6] bg-white p-2 shadow-[0_10px_28px_rgba(24,35,41,0.12)] z-40">
                    <div className="border-b border-[#E5E9E6] px-2.5 py-2">
                      <div className="text-[13px] font-semibold text-[#182329]">
                        {currentUser?.fullName}
                      </div>
                      <div className="text-[11px] text-[#64716D] truncate">{currentUser?.email}</div>
                      {currentOrganisation && (
                        <div className="mt-1 text-[11px] font-medium text-[#126B43] truncate">
                          {currentOrganisation.name}
                        </div>
                      )}
                    </div>
                    <div className="py-1 space-y-0.5">
                      {navConfig.bottomItems.map((item) => {
                        const Icon = item.icon;
                        return (
                          <button
                            key={item.to}
                            type="button"
                            onClick={() => {
                              setAccountMenuOpen(false);
                              navigate(item.to);
                            }}
                            className="flex w-full items-center gap-2.5 rounded-md px-2.5 py-2 text-[13px] font-medium text-[#182329] hover:bg-[#F7F8F6]"
                          >
                            <Icon className="h-4 w-4 text-[#64716D]" />
                            {item.label}
                          </button>
                        );
                      })}
                      <button
                        type="button"
                        onClick={() => {
                          setAccountMenuOpen(false);
                          void refreshWorkspace();
                        }}
                        className="flex w-full items-center gap-2.5 rounded-md px-2.5 py-2 text-[13px] font-medium text-[#182329] hover:bg-[#F7F8F6]"
                      >
                        <RotateCcw className="h-4 w-4 text-[#64716D]" />
                        {tr('Refresh Workspace', 'பக்கத்தை புதுப்பிக்க')}
                      </button>
                    </div>
                    <div className="border-t border-[#E5E9E6] pt-1">
                      <button
                        type="button"
                        onClick={handleLogout}
                        className="flex w-full items-center gap-2.5 rounded-md px-2.5 py-2 text-[13px] font-semibold text-[#B83D35] hover:bg-[#FCE5E3]/50"
                      >
                        <LogOut className="h-4 w-4" />
                        {tr('Sign Out', 'வெளியேறு (Logout)')}
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        </header>

        {/* Page Body */}
        <div className="relative flex-1 overflow-x-hidden">
          {isSyncing && (
            <div
              aria-label="Syncing workspace"
              className="sticky top-0 z-30 h-0.5 w-full overflow-hidden bg-[#DFF2E3]"
            >
              <div className="h-full w-1/3 animate-pulse bg-[#126B43]" />
            </div>
          )}
          {/* Soft Green Ambient Corner Shade + Leaf Overlay */}
          <div
            aria-hidden="true"
            className="pointer-events-none select-none absolute right-0 top-0 z-0 h-48 w-[540px] max-w-full overflow-hidden"
          >
            <svg
              viewBox="0 0 540 192"
              preserveAspectRatio="none"
              className="absolute inset-0 h-full w-full"
            >
              <defs>
                <radialGradient id="pgCornerGreenGlow" cx="92%" cy="10%" r="82%">
                  <stop offset="0%" stopColor="#CEE7D2" stopOpacity="0.82" />
                  <stop offset="48%" stopColor="#DFF0E1" stopOpacity="0.48" />
                  <stop offset="100%" stopColor="#F7F8F6" stopOpacity="0" />
                </radialGradient>
                <linearGradient id="pgCornerWaveMist" x1="1" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#C4E2C9" stopOpacity="0.58" />
                  <stop offset="60%" stopColor="#E1F1E3" stopOpacity="0.28" />
                  <stop offset="100%" stopColor="#F7F8F6" stopOpacity="0" />
                </linearGradient>
              </defs>
              <rect width="540" height="192" fill="url(#pgCornerGreenGlow)" />
              <path
                d="M110,0 C195,52 290,94 405,62 C465,46 504,76 540,118 L540,0 Z"
                fill="url(#pgCornerWaveMist)"
              />
            </svg>
            <img
              src={PAGIRVU_IMAGES.cornerLeaf}
              alt=""
              draggable={false}
              className="pg-protected-media absolute right-0 -top-2 sm:-top-3 w-[280px] sm:w-[350px] lg:w-[400px] max-w-full h-auto object-contain object-right-top opacity-80"
            />
          </div>

          <main className="relative z-10 mx-auto w-full max-w-[1440px] px-3.5 py-4 sm:px-6 sm:py-6 lg:px-8">
            <Outlet />
          </main>
        </div>
      </div>
    </div>
  );
};
