package com.pagirvu.util;

import java.time.LocalDate;
import java.time.OffsetDateTime;
import java.time.ZoneId;
import java.time.ZoneOffset;
import java.util.TimeZone;

/**
 * Centralised Indian Standard Time (IST, Asia/Kolkata, UTC+05:30) clock helper
 * so all backend timestamps, expiry checks, and date validations remain consistent across deployments.
 */
public final class IstClock {

    public static final String IST_ZONE_ID = "Asia/Kolkata";
    public static final ZoneId IST_ZONE = ZoneId.of(IST_ZONE_ID);
    public static final ZoneOffset IST_OFFSET = ZoneOffset.ofHoursMinutes(5, 30);

    private IstClock() {
    }

    public static void ensureDefaultTimeZone() {
        TimeZone.setDefault(TimeZone.getTimeZone(IST_ZONE));
    }

    public static OffsetDateTime now() {
        return OffsetDateTime.now(IST_ZONE);
    }

    public static LocalDate today() {
        return LocalDate.now(IST_ZONE);
    }
}
