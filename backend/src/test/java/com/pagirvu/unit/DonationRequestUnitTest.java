package com.pagirvu.unit;

import com.pagirvu.dto.request.CreateDonationRequestDto;
import com.pagirvu.dto.request.RespondDonationRequestDto;
import com.pagirvu.dto.response.DonationRequestResponse;
import com.pagirvu.entity.*;
import com.pagirvu.enums.*;
import com.pagirvu.exception.ConflictException;
import com.pagirvu.mapper.DistrictMapper;
import com.pagirvu.mapper.DonationMapper;
import com.pagirvu.repository.*;
import com.pagirvu.service.AuditLogService;
import com.pagirvu.service.DonationRequestService;
import com.pagirvu.service.NgoService;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.time.OffsetDateTime;
import java.time.ZoneOffset;
import java.util.Optional;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyCollection;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class DonationRequestUnitTest {

    @Mock
    private DonationRepository donationRepository;
    @Mock
    private FoodDonationDetailsRepository foodDetailsRepository;
    @Mock
    private GoodsDonationDetailsRepository goodsDetailsRepository;
    @Mock
    private DonationRequestRepository requestRepository;
    @Mock
    private DeliveryRepository deliveryRepository;
    @Mock
    private NgoService ngoService;
    @Mock
    private AuditLogService auditLogService;

    private DonationRequestService requestService;
    private UUID providerUserId;
    private UUID ngoUserId;
    private Donation foodDonation;
    private FoodDonationDetails foodDetails;
    private NgoProfile ngo;

    @BeforeEach
    void setUp() {
        requestService = new DonationRequestService(
                donationRepository, foodDetailsRepository, goodsDetailsRepository,
                requestRepository, deliveryRepository, ngoService, auditLogService,
                new DonationMapper(new DistrictMapper())
        );

        providerUserId = UUID.randomUUID();
        ngoUserId = UUID.randomUUID();

        District chennai = new District();
        chennai.setId(UUID.randomUUID());
        chennai.setDistrictName("Chennai");
        chennai.setDistrictCode("TN-CHE");

        User providerUser = new User();
        providerUser.setId(providerUserId);
        providerUser.setPhoneNumber("+919840011223");

        ProviderProfile provider = new ProviderProfile();
        provider.setId(UUID.randomUUID());
        provider.setUser(providerUser);
        provider.setProviderName("City Caterers");
        provider.setDistrict(chennai);
        provider.setLatitude(13.0827);
        provider.setLongitude(80.2707);

        User ngoUser = new User();
        ngoUser.setId(ngoUserId);
        ngoUser.setAccountStatus(AccountStatus.ACTIVE);

        ngo = new NgoProfile();
        ngo.setId(UUID.randomUUID());
        ngo.setUser(ngoUser);
        ngo.setTrustName("Anbu Trust");
        ngo.setDistrict(chennai);
        ngo.setVerificationStatus(VerificationStatus.VERIFIED);
        ngo.setLatitude(13.0500);
        ngo.setLongitude(80.2500);

        foodDonation = new Donation();
        foodDonation.setId(UUID.randomUUID());
        foodDonation.setProvider(provider);
        foodDonation.setDistrict(chennai);
        foodDonation.setDonationType(DonationType.FOOD);
        foodDonation.setTitle("Cooked Meals");
        foodDonation.setDonationStatus(DonationStatus.AVAILABLE);

        foodDetails = new FoodDonationDetails();
        foodDetails.setId(UUID.randomUUID());
        foodDetails.setDonation(foodDonation);
        foodDetails.setServingsCount(100);
        foodDetails.setRemainingServings(50);
        foodDetails.setServingMethod(ServingMethod.INDIVIDUALLY_PACKED);
        foodDetails.setPreparationDatetime(OffsetDateTime.now(ZoneOffset.UTC).minusHours(1));
        foodDetails.setBestBeforeDatetime(OffsetDateTime.now(ZoneOffset.UTC).plusHours(5));
        foodDonation.setFoodDetails(foodDetails);
    }

    @Test
    void preventsDuplicateActiveRequestBySameNgo() {
        when(ngoService.getNgoEntityByUserId(ngoUserId)).thenReturn(ngo);
        when(donationRepository.findDonationTypeById(foodDonation.getId())).thenReturn(Optional.of(DonationType.FOOD));
        when(foodDetailsRepository.findByDonationIdForUpdate(foodDonation.getId())).thenReturn(Optional.of(foodDetails));
        when(donationRepository.findByIdForUpdate(foodDonation.getId())).thenReturn(Optional.of(foodDonation));
        when(requestRepository.existsByDonationIdAndNgoIdAndRequestStatusIn(
                eq(foodDonation.getId()), eq(ngo.getId()), anyCollection()
        )).thenReturn(true);

        assertThatThrownBy(() -> requestService.createRequest(
                foodDonation.getId(), ngoUserId, new CreateDonationRequestDto(20, "SERVINGS", "Need meals")
        ))
                .isInstanceOf(ConflictException.class)
                .hasMessageContaining("active request");
    }

    @Test
    void rejectsOverAllocationWhenAcceptingRequestExceedingRemainingServings() {
        DonationRequest excessiveReq = new DonationRequest();
        excessiveReq.setId(UUID.randomUUID());
        excessiveReq.setDonation(foodDonation);
        excessiveReq.setNgo(ngo);
        excessiveReq.setRequestedQuantity(75); // > 50 remaining
        excessiveReq.setRequestStatus(RequestStatus.PENDING);

        when(requestRepository.findDonationIdByRequestId(excessiveReq.getId())).thenReturn(Optional.of(foodDonation.getId()));
        when(donationRepository.findDonationTypeById(foodDonation.getId())).thenReturn(Optional.of(DonationType.FOOD));
        when(foodDetailsRepository.findByDonationIdForUpdate(foodDonation.getId())).thenReturn(Optional.of(foodDetails));
        when(donationRepository.findByIdForUpdate(foodDonation.getId())).thenReturn(Optional.of(foodDonation));
        when(requestRepository.findByIdForUpdate(excessiveReq.getId())).thenReturn(Optional.of(excessiveReq));

        assertThatThrownBy(() -> requestService.acceptRequest(
                excessiveReq.getId(), providerUserId, new RespondDonationRequestDto("Trying", null)
        ))
                .isInstanceOf(ConflictException.class)
                .hasMessageContaining("exceed remaining servings");

        assertThat(foodDetails.getRemainingServings()).isEqualTo(50);
    }

    @Test
    void decrementsRemainingServingsAtomicallyOnValidAcceptance() {
        DonationRequest validReq = new DonationRequest();
        validReq.setId(UUID.randomUUID());
        validReq.setDonation(foodDonation);
        validReq.setNgo(ngo);
        validReq.setRequestedQuantity(30);
        validReq.setRequestStatus(RequestStatus.PENDING);

        when(requestRepository.findDonationIdByRequestId(validReq.getId())).thenReturn(Optional.of(foodDonation.getId()));
        when(donationRepository.findDonationTypeById(foodDonation.getId())).thenReturn(Optional.of(DonationType.FOOD));
        when(foodDetailsRepository.findByDonationIdForUpdate(foodDonation.getId())).thenReturn(Optional.of(foodDetails));
        when(donationRepository.findByIdForUpdate(foodDonation.getId())).thenReturn(Optional.of(foodDonation));
        when(requestRepository.findByIdForUpdate(validReq.getId())).thenReturn(Optional.of(validReq));
        when(donationRepository.save(any(Donation.class))).thenAnswer(inv -> inv.getArgument(0));
        when(requestRepository.save(any(DonationRequest.class))).thenAnswer(inv -> inv.getArgument(0));
        when(deliveryRepository.findFirstByDonationRequestIdOrderByUpdatedAtDesc(validReq.getId())).thenReturn(Optional.empty());
        when(deliveryRepository.save(any(Delivery.class))).thenAnswer(inv -> {
            Delivery d = inv.getArgument(0);
            d.setId(UUID.randomUUID());
            return d;
        });

        DonationRequestResponse res = requestService.acceptRequest(
                validReq.getId(), providerUserId, new RespondDonationRequestDto("Confirmed pickup", "+919840011223")
        );

        assertThat(res.requestStatus()).isEqualTo(RequestStatus.ACCEPTED);
        assertThat(foodDetails.getRemainingServings()).isEqualTo(20);
        assertThat(res.distanceInfo()).isNotNull();
        assertThat(res.distanceInfo().distanceAvailable()).isTrue();
    }
}
