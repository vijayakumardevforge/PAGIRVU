export interface VisitorDevicePayload {
  model: string | null;
  platform: string | null;
  platformVersion: string | null;
  mobile: boolean | null;
  tablet: boolean | null;
  browser: string | null;
  browserVersion: string | null;
  screenResolution: string | null;
}

interface UaBrand {
  brand: string;
  version: string;
}

interface NavigatorWithUAData extends Navigator {
  userAgentData?: {
    mobile?: boolean;
    platform?: string;
    brands?: UaBrand[];
    getHighEntropyValues?: (hints: string[]) => Promise<{
      model?: string;
      platform?: string;
      platformVersion?: string;
      mobile?: boolean;
    }>;
  };
}

function pickPrimaryBrand(brands?: UaBrand[]): { name: string | null; version: string | null } {
  if (!Array.isArray(brands) || brands.length === 0) {
    return { name: null, version: null };
  }
  const preferred =
    brands.find((b) => /google chrome|microsoft edge|opera|samsung|brave|firefox/i.test(b.brand)) ??
    brands.find((b) => !/not[(:_ /)]?a/i.test(b.brand) && !/^chromium$/i.test(b.brand)) ??
    brands.find((b) => /^chromium$/i.test(b.brand));

  if (!preferred?.brand) {
    return { name: null, version: null };
  }

  let name = preferred.brand.trim();
  if (/google chrome/i.test(name)) name = 'Chrome';
  else if (/microsoft edge/i.test(name)) name = 'Edge';
  else if (/samsung/i.test(name)) name = 'Samsung Internet';

  return { name, version: preferred.version?.trim() || null };
}

export async function collectVisitorDevicePayload(): Promise<VisitorDevicePayload> {
  const ua = typeof navigator !== 'undefined' ? navigator.userAgent || '' : '';
  const uaLower = ua.toLowerCase();
  const uaIsAppleMobile = /iphone|ipad|ipod/.test(uaLower);
  const uaIsAndroid = uaLower.includes('android');
  const isTouchIpadDesktopUa =
    !uaIsAppleMobile &&
    typeof navigator !== 'undefined' &&
    navigator.platform === 'MacIntel' &&
    (navigator.maxTouchPoints ?? 0) > 1;

  const isTabletHint = uaLower.includes('ipad') || isTouchIpadDesktopUa;
  const isMobileHint = uaLower.includes('iphone') || (uaIsAndroid && uaLower.includes('mobile'));

  let model: string | null = null;
  let platform: string | null = isTouchIpadDesktopUa ? 'iPadOS' : null;
  let platformVersion: string | null = null;
  let mobile: boolean | null = isMobileHint ? true : null;
  let browser: string | null = null;
  let browserVersion: string | null = null;

  const nav = typeof navigator !== 'undefined' ? (navigator as NavigatorWithUAData) : undefined;
  const uaData = nav?.userAgentData;
  if (uaData) {
    const rawPlatform = uaData.platform?.trim() || '';
    const platformMatchesUa =
      !uaIsAppleMobile &&
      (!uaIsAndroid || rawPlatform.toLowerCase() === 'android');

    if (platformMatchesUa) {
      try {
        const high = uaData.getHighEntropyValues
          ? await uaData.getHighEntropyValues(['model', 'platform', 'platformVersion'])
          : null;
        const resolvedPlatform = (high?.platform || rawPlatform).trim();
        if (resolvedPlatform && (!uaIsAndroid || resolvedPlatform.toLowerCase() === 'android')) {
          platform = resolvedPlatform;
          platformVersion = high?.platformVersion?.trim() || null;
          model = high?.model?.trim() || null;
          if (typeof (high?.mobile ?? uaData.mobile) === 'boolean') {
            mobile = Boolean(high?.mobile ?? uaData.mobile);
          }
        }
      } catch {
        // Ignore high-entropy Client Hints errors silently
      }

      const brandInfo = pickPrimaryBrand(uaData.brands);
      browser = brandInfo.name;
      browserVersion = brandInfo.version;
    }
  }

  let screenResolution: string | null = null;
  if (typeof window !== 'undefined' && window.screen?.width && window.screen?.height) {
    const w = Math.round(window.screen.width);
    const h = Math.round(window.screen.height);
    if (w > 0 && h > 0) {
      // Normalize portrait dimensions on mobile/tablet so screen rotation does not look like a different device
      const mobileOrTablet = Boolean(mobile || isMobileHint || isTabletHint || uaIsAppleMobile || uaIsAndroid);
      screenResolution = mobileOrTablet ? `${Math.min(w, h)}x${Math.max(w, h)}` : `${w}x${h}`;
    }
  }

  return {
    model: model || null,
    platform: platform || null,
    platformVersion: platformVersion || null,
    mobile,
    tablet: isTabletHint ? true : null,
    browser,
    browserVersion,
    screenResolution,
  };
}
