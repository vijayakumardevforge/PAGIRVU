package com.pagirvu.dto.request;

import jakarta.validation.constraints.Size;

public record RecordVisitorEntryRequest(
        @Size(max = 120) String model,
        @Size(max = 60) String platform,
        @Size(max = 40) String platformVersion,
        Boolean mobile,
        Boolean tablet,
        @Size(max = 80) String browser,
        @Size(max = 40) String browserVersion,
        @Size(max = 32) String screenResolution
) {
}
