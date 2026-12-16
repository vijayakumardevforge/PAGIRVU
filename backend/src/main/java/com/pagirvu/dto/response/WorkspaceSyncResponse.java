package com.pagirvu.dto.response;

import java.util.List;

public record WorkspaceSyncResponse(
        UserSummaryResponse currentUser,
        List<UserSummaryResponse> users,
        List<ProviderProfileResponse> providers,
        List<NgoProfileResponse> ngos,
        List<NgoPaymentDetailsResponse> ngoPaymentDetails,
        List<VerificationDocumentResponse> verificationDocuments,
        List<DonationResponse> donations,
        List<RequirementResponse> requirements,
        List<DonationRequestResponse> requests,
        List<DeliveryResponse> deliveries,
        List<DistributionRecordResponse> distributions,
        List<MoneyDonationResponse> moneyDonations,
        List<AuditLogResponse> auditLogs,
        List<ContactMessageResponse> contactMessages
) {
}
