package com.pagirvu.util;

import com.pagirvu.dto.request.RecordVisitorEntryRequest;
import org.springframework.util.StringUtils;

import java.util.Locale;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

/**
 * Resolves a human-readable, stable device name (distinguishing different mobile hardware
 * behind the same IP while keeping browser minor updates from splitting the same device).
 */
public final class VisitorDeviceParser {

    private static final Pattern ANDROID_VERSION_PATTERN = Pattern.compile("Android\\s+([0-9]+(?:\\.[0-9]+)?)", Pattern.CASE_INSENSITIVE);
    private static final Pattern ANDROID_MODEL_PATTERN = Pattern.compile("Android[^;)]*;\\s*([^;)]+?)\\s*(?:Build/|MIUI/|\\))", Pattern.CASE_INSENSITIVE);
    private static final Pattern IOS_VERSION_PATTERN = Pattern.compile("(?:iPhone|CPU)\\s+OS\\s+([0-9_]+)", Pattern.CASE_INSENSITIVE);
    private static final Pattern MAC_VERSION_PATTERN = Pattern.compile("Mac OS X\\s+([0-9_]+)", Pattern.CASE_INSENSITIVE);

    private static final Pattern EDGE_PATTERN = Pattern.compile("(?:Edg|EdgA|EdgiOS)/([0-9]+)");
    private static final Pattern SAMSUNG_BROWSER_PATTERN = Pattern.compile("SamsungBrowser/([0-9]+)");
    private static final Pattern OPERA_PATTERN = Pattern.compile("(?:OPR|Opera)/([0-9]+)");
    private static final Pattern FIREFOX_PATTERN = Pattern.compile("(?:Firefox|FxiOS)/([0-9]+)");
    private static final Pattern CHROME_PATTERN = Pattern.compile("(?:Chrome|CriOS)/([0-9]+)");
    private static final Pattern SAFARI_VERSION_PATTERN = Pattern.compile("Version/([0-9]+(?:\\.[0-9]+)?)");

    public record ParsedDevice(
            String deviceName,
            String deviceType,
            String osName,
            String browserName,
            String rawUserAgent
    ) {
    }

    private VisitorDeviceParser() {
    }

    public static boolean isAutomatedHealthCheck(String userAgent) {
        if (!StringUtils.hasText(userAgent)) {
            return false;
        }
        String lower = userAgent.toLowerCase(Locale.ROOT);
        return lower.contains("go-http-client")
                || lower.startsWith("render/")
                || lower.contains("kube-probe")
                || lower.contains("uptimerobot")
                || lower.contains("healthcheck");
    }

    public static ParsedDevice parse(String userAgentHeader, RecordVisitorEntryRequest hint) {
        String ua = StringUtils.hasText(userAgentHeader) ? userAgentHeader.trim() : "";
        String uaLower = ua.toLowerCase(Locale.ROOT);

        String screenRes = sanitizeScreenResolution(hint != null ? hint.screenResolution() : null);
        String clientModel = sanitizeModel(hint != null ? hint.model() : null);
        String clientPlatform = sanitizeSimple(hint != null ? hint.platform() : null, 60);
        String clientPlatformVersion = sanitizeSimple(hint != null ? hint.platformVersion() : null, 40);
        String clientBrowser = sanitizeSimple(hint != null ? hint.browser() : null, 60);
        String clientBrowserVer = sanitizeMajor(hint != null ? hint.browserVersion() : null);

        BrowserInfo browser = resolveBrowser(ua, clientBrowser, clientBrowserVer);

        boolean uaIsIphone = uaLower.contains("iphone");
        boolean uaIsIpad = uaLower.contains("ipad") || (hint != null && Boolean.TRUE.equals(hint.tablet()) && uaLower.contains("macintosh"));
        boolean uaIsAndroid = uaLower.contains("android") || "android".equalsIgnoreCase(clientPlatform);

        // 1. iPhone / iPad
        if (uaIsIphone || uaIsIpad) {
            String iosVer = extractIosVersion(ua);
            String iosMajor = extractMajorOnly(iosVer);
            String osDisplay = StringUtils.hasText(iosVer) ? (uaIsIpad ? "iPadOS " + iosVer : "iOS " + iosVer) : (uaIsIpad ? "iPadOS" : "iOS");
            String osShort = StringUtils.hasText(iosMajor) ? (uaIsIpad ? "iPadOS " + iosMajor : "iOS " + iosMajor) : (uaIsIpad ? "iPadOS" : "iOS");
            String hardware = uaIsIpad ? "iPad" : "iPhone";
            String deviceType = uaIsIpad ? "TABLET" : "MOBILE";

            StringBuilder name = new StringBuilder(hardware)
                    .append(" (").append(osShort)
                    .append(" · ").append(browser.shortName());
            if (StringUtils.hasText(screenRes)) {
                name.append(" · ").append(screenRes);
            }
            name.append(")");
            return new ParsedDevice(truncate(name.toString(), 255), deviceType, osDisplay, browser.fullName(), truncateNullable(ua, 1000));
        }

        // 2. Android Phone or Tablet
        if (uaIsAndroid) {
            String uaAndroidVer = extractRegex(ANDROID_VERSION_PATTERN, ua, 1);
            String clientAndroidMajor = extractMajorOnly(clientPlatformVersion);
            String androidMajor = StringUtils.hasText(clientAndroidMajor) && (!StringUtils.hasText(uaAndroidVer) || "10".equals(uaAndroidVer))
                    ? clientAndroidMajor
                    : extractMajorOnly(uaAndroidVer);
            String osDisplay = StringUtils.hasText(androidMajor) ? "Android " + androidMajor : "Android";

            String model = clientModel;
            if (!StringUtils.hasText(model)) {
                model = sanitizeModel(extractRegex(ANDROID_MODEL_PATTERN, ua, 1));
            }

            boolean isTablet = (hint != null && Boolean.TRUE.equals(hint.tablet()))
                    || (!uaLower.contains("mobile") && (hint == null || !Boolean.TRUE.equals(hint.mobile())));
            String deviceType = isTablet ? "TABLET" : "MOBILE";

            StringBuilder name = new StringBuilder();
            if (StringUtils.hasText(model)) {
                name.append(model);
                if (isTablet && !model.toLowerCase(Locale.ROOT).contains("tablet") && !model.toLowerCase(Locale.ROOT).contains("pad")) {
                    name.append(" Tablet");
                }
                name.append(" (").append(osDisplay).append(" · ").append(browser.shortName()).append(")");
            } else {
                name.append(isTablet ? "Android Tablet" : "Android Mobile")
                        .append(" (").append(osDisplay)
                        .append(" · ").append(browser.shortName());
                if (StringUtils.hasText(screenRes)) {
                    name.append(" · ").append(screenRes);
                }
                name.append(")");
            }
            return new ParsedDevice(truncate(name.toString(), 255), deviceType, osDisplay, browser.fullName(), truncateNullable(ua, 1000));
        }

        // 3. Desktop / Laptop (Windows / macOS / ChromeOS / Linux)
        if (uaLower.contains("windows") || "windows".equalsIgnoreCase(clientPlatform)) {
            String winVer = resolveWindowsVersion(clientPlatformVersion);
            String name = winVer + " PC • " + browser.shortName();
            return new ParsedDevice(truncate(name, 255), "DESKTOP", winVer, browser.fullName(), truncateNullable(ua, 1000));
        }

        if (uaLower.contains("macintosh") || uaLower.contains("mac os x") || "macos".equalsIgnoreCase(clientPlatform)) {
            String macVer = extractRegex(MAC_VERSION_PATTERN, ua, 1);
            String osDisplay = StringUtils.hasText(macVer) ? "macOS " + macVer.replace('_', '.') : "macOS";
            String name = "Mac • " + browser.shortName();
            return new ParsedDevice(truncate(name, 255), "DESKTOP", osDisplay, browser.fullName(), truncateNullable(ua, 1000));
        }

        if (uaLower.contains("cros") || "chrome os".equalsIgnoreCase(clientPlatform)) {
            String name = "Chromebook • " + browser.shortName();
            return new ParsedDevice(truncate(name, 255), "DESKTOP", "ChromeOS", browser.fullName(), truncateNullable(ua, 1000));
        }

        if (uaLower.contains("linux") || "linux".equalsIgnoreCase(clientPlatform)) {
            String name = "Linux PC • " + browser.shortName();
            return new ParsedDevice(truncate(name, 255), "DESKTOP", "Linux", browser.fullName(), truncateNullable(ua, 1000));
        }

        // 4. Generic mobile/API client fallback
        if (hint != null && Boolean.TRUE.equals(hint.mobile())) {
            String label = StringUtils.hasText(clientModel) ? clientModel : "Mobile Device";
            if (StringUtils.hasText(screenRes) && !StringUtils.hasText(clientModel)) {
                label += " (" + browser.shortName() + " · " + screenRes + ")";
            }
            return new ParsedDevice(truncate(label, 255), "MOBILE", clientPlatform, browser.fullName(), truncateNullable(ua, 1000));
        }

        String fallbackName = StringUtils.hasText(ua)
                ? (browser.isKnown() ? "Unknown Device • " + browser.shortName() : truncate(ua.split("\\s+")[0], 80))
                : "Unknown Client";
        return new ParsedDevice(truncate(fallbackName, 255), "OTHER", clientPlatform, browser.fullName(), truncateNullable(ua, 1000));
    }

    private record BrowserInfo(String shortName, String fullName, boolean isKnown) {
    }

    private static BrowserInfo resolveBrowser(String ua, String clientBrowser, String clientBrowserVer) {
        if (StringUtils.hasText(ua)) {
            String edge = extractRegex(EDGE_PATTERN, ua, 1);
            if (edge != null) return new BrowserInfo("Edge", "Edge " + edge, true);

            String samsung = extractRegex(SAMSUNG_BROWSER_PATTERN, ua, 1);
            if (samsung != null) return new BrowserInfo("Samsung Internet", "Samsung Internet " + samsung, true);

            String opera = extractRegex(OPERA_PATTERN, ua, 1);
            if (opera != null) return new BrowserInfo("Opera", "Opera " + opera, true);

            String firefox = extractRegex(FIREFOX_PATTERN, ua, 1);
            if (firefox != null) return new BrowserInfo("Firefox", "Firefox " + firefox, true);

            String chrome = extractRegex(CHROME_PATTERN, ua, 1);
            if (chrome != null) return new BrowserInfo("Chrome", "Chrome " + chrome, true);

            if (ua.toLowerCase(Locale.ROOT).contains("safari")) {
                String safari = extractRegex(SAFARI_VERSION_PATTERN, ua, 1);
                String full = safari != null ? "Safari " + safari : "Safari";
                return new BrowserInfo("Safari", full, true);
            }
        }

        if (StringUtils.hasText(clientBrowser)) {
            String full = StringUtils.hasText(clientBrowserVer) ? clientBrowser + " " + clientBrowserVer : clientBrowser;
            return new BrowserInfo(clientBrowser, full, true);
        }

        return new BrowserInfo("Browser", "Unknown", false);
    }

    private static String resolveWindowsVersion(String clientPlatformVersion) {
        String major = extractMajorOnly(clientPlatformVersion);
        if (StringUtils.hasText(major)) {
            try {
                int v = Integer.parseInt(major);
                if (v >= 13) return "Windows 11";
                if (v >= 1) return "Windows 10";
            } catch (NumberFormatException ignored) {
            }
        }
        return "Windows";
    }

    private static String extractIosVersion(String ua) {
        String raw = extractRegex(IOS_VERSION_PATTERN, ua, 1);
        return raw != null ? raw.replace('_', '.') : null;
    }

    private static String sanitizeModel(String rawModel) {
        if (!StringUtils.hasText(rawModel)) {
            return null;
        }
        String trimmed = rawModel.trim().replaceAll("\\s+", " ");
        // Ignore Chrome's UA-reduction placeholder 'K' and generic tokens
        if ("K".equalsIgnoreCase(trimmed)
                || "Linux".equalsIgnoreCase(trimmed)
                || "Android".equalsIgnoreCase(trimmed)
                || "Mobile".equalsIgnoreCase(trimmed)
                || trimmed.length() < 2) {
            return null;
        }
        if (trimmed.toLowerCase(Locale.ROOT).startsWith("wv")) {
            return null;
        }
        return trimmed.length() > 80 ? trimmed.substring(0, 80) : trimmed;
    }

    private static String sanitizeScreenResolution(String raw) {
        if (!StringUtils.hasText(raw)) {
            return null;
        }
        String cleaned = raw.trim();
        return cleaned.matches("[0-9]{2,5}x[0-9]{2,5}") ? cleaned : null;
    }

    private static String sanitizeSimple(String raw, int maxLen) {
        if (!StringUtils.hasText(raw)) {
            return null;
        }
        String cleaned = raw.trim().replaceAll("[\\r\\n]+", " ");
        return cleaned.length() > maxLen ? cleaned.substring(0, maxLen) : cleaned;
    }

    private static String sanitizeMajor(String raw) {
        return extractMajorOnly(sanitizeSimple(raw, 40));
    }

    private static String extractMajorOnly(String version) {
        if (!StringUtils.hasText(version)) {
            return null;
        }
        int dot = version.indexOf('.');
        String major = (dot > 0 ? version.substring(0, dot) : version).replaceAll("[^0-9]", "");
        return StringUtils.hasText(major) ? major : null;
    }

    private static String extractRegex(Pattern pattern, String input, int group) {
        if (!StringUtils.hasText(input)) {
            return null;
        }
        Matcher matcher = pattern.matcher(input);
        return matcher.find() ? matcher.group(group) : null;
    }

    private static String truncate(String val, int maxLen) {
        if (val == null) return "";
        return val.length() <= maxLen ? val : val.substring(0, maxLen);
    }

    private static String truncateNullable(String val, int maxLen) {
        if (!StringUtils.hasText(val)) return null;
        return val.length() <= maxLen ? val : val.substring(0, maxLen);
    }
}
