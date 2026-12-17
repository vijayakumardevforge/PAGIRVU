package com.pagirvu.unit;

import com.pagirvu.dto.request.CreateFoodDonationRequest;
import com.pagirvu.dto.request.CreateGoodsDonationRequest;
import com.pagirvu.dto.response.DonationResponse;
import com.pagirvu.entity.District;
import com.pagirvu.entity.Donation;
import com.pagirvu.entity.ProviderProfile;
import com.pagirvu.entity.User;
import com.pagirvu.enums.*;
import com.pagirvu.exception.BadRequestException;
import com.pagirvu.mapper.DistrictMapper;
import com.pagirvu.mapper.DonationMapper;
import com.pagirvu.repository.DonationRepository;
import com.pagirvu.repository.NgoProfileRepository;
import com.pagirvu.service.*;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.time.LocalDate;
import java.time.OffsetDateTime;
import java.time.ZoneOffset;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class FoodDonationUnitTest {

    @Mock
    private DonationRepository donationRepository;
    @Mock
    private NgoProfileRepository ngoProfileRepository;
    @Mock
    private ProviderService providerService;
    @Mock
    private DistrictService districtService;
    @Mock
    private AuditLogService auditLogService;

    private FoodDonationService foodDonationService;
    private GoodsDonationService goodsDonationService;
    private UUID providerUserId;
    private ProviderProfile provider;
    private District chennai;

    @BeforeEach
    void setUp() {
        DonationMapper mapper = new DonationMapper(new DistrictMapper());
        foodDonationService = new FoodDonationService(
                donationRepository, ngoProfileRepository, providerService, districtService, auditLogService, mapper
        );
        goodsDonationService = new GoodsDonationService(
                donationRepository, ngoProfileRepository, providerService, districtService, auditLogService, mapper
        );

        providerUserId = UUID.randomUUID();
        User user = new User();
        user.setId(providerUserId);
        user.setEmail("kitchen@pagirvu.demo");

        chennai = new District();
        chennai.setId(UUID.randomUUID());
        chennai.setDistrictName("Chennai");
        chennai.setDistrictCode("TN-CHE");

        provider = new ProviderProfile();
        provider.setId(UUID.randomUUID());
        provider.setUser(user);
        provider.setProviderName("Annapoorna Kitchen");
        provider.setOffersFood(true);
        provider.setOffersGoods(true);
        provider.setDistrict(chennai);
        provider.setVerificationStatus(VerificationStatus.VERIFIED);
    }

    @Test
    void rejectsKgOrLitersUnitsOnFoodDonations() {
        when(providerService.getProviderEntityByUserId(providerUserId)).thenReturn(provider);

        CreateFoodDonationRequest kgRequest = validFoodRequest("KG", ServingMethod.INDIVIDUALLY_PACKED, null,
                OffsetDateTime.now(ZoneOffset.UTC).minusHours(1),
                OffsetDateTime.now(ZoneOffset.UTC).plusHours(5),
                true);

        assertThatThrownBy(() -> foodDonationService.createFoodDonation(providerUserId, kgRequest))
                .isInstanceOf(BadRequestException.class)
                .hasMessageContaining("KG or Liters");

        CreateFoodDonationRequest literRequest = validFoodRequest("LITERS", ServingMethod.INDIVIDUALLY_PACKED, null,
                OffsetDateTime.now(ZoneOffset.UTC).minusHours(1),
                OffsetDateTime.now(ZoneOffset.UTC).plusHours(5),
                true);

        assertThatThrownBy(() -> foodDonationService.createFoodDonation(providerUserId, literRequest))
                .isInstanceOf(BadRequestException.class)
                .hasMessageContaining("KG or Liters");
    }

    @Test
    void rejectsExpiredFoodAndUnconfirmedUnservedFood() {
        when(providerService.getProviderEntityByUserId(providerUserId)).thenReturn(provider);

        CreateFoodDonationRequest expired = validFoodRequest("SERVINGS", ServingMethod.TRUST_SERVES, null,
                OffsetDateTime.now(ZoneOffset.UTC).minusHours(5),
                OffsetDateTime.now(ZoneOffset.UTC).minusMinutes(10),
                true);

        assertThatThrownBy(() -> foodDonationService.createFoodDonation(providerUserId, expired))
                .isInstanceOf(BadRequestException.class)
                .hasMessageContaining("Expired food");

        CreateFoodDonationRequest unconfirmed = validFoodRequest("SERVINGS", ServingMethod.TRUST_SERVES, null,
                OffsetDateTime.now(ZoneOffset.UTC).minusHours(1),
                OffsetDateTime.now(ZoneOffset.UTC).plusHours(4),
                false);

        assertThatThrownBy(() -> foodDonationService.createFoodDonation(providerUserId, unconfirmed))
                .isInstanceOf(BadRequestException.class)
                .hasMessageContaining("unserved food");
    }

    @Test
    void requiresOtherServingDescriptionWhenServingMethodIsOther() {
        when(providerService.getProviderEntityByUserId(providerUserId)).thenReturn(provider);

        CreateFoodDonationRequest missingOtherDesc = validFoodRequest("SERVINGS", ServingMethod.OTHER, "  ",
                OffsetDateTime.now(ZoneOffset.UTC).minusHours(1),
                OffsetDateTime.now(ZoneOffset.UTC).plusHours(4),
                true);

        assertThatThrownBy(() -> foodDonationService.createFoodDonation(providerUserId, missingOtherDesc))
                .isInstanceOf(BadRequestException.class)
                .hasMessageContaining("OTHER");
    }

    @Test
    void createsGoodsDonationWithKgOrBoxesWithoutDistanceCalculation() {
        when(providerService.getProviderEntityByUserId(providerUserId)).thenReturn(provider);
        when(districtService.resolveDistrict(chennai.getId(), null)).thenReturn(chennai);
        when(donationRepository.save(any(Donation.class))).thenAnswer(inv -> {
            Donation d = inv.getArgument(0);
            d.setId(UUID.randomUUID());
            return d;
        });

        CreateGoodsDonationRequest req = new CreateGoodsDonationRequest(
                "Winter Blankets Pack",
                "Unused cotton blankets folded in cartons",
                GoodsCategory.BLANKETS,
                GoodsCondition.NEW,
                40,
                GoodsUnit.BOXES,
                LocalDate.now().plusDays(1),
                null,
                chennai.getId(),
                null,
                "T Nagar, Chennai",
                null
        );

        DonationResponse res = goodsDonationService.createGoodsDonation(providerUserId, req);
        assertThat(res.donationType()).isEqualTo(DonationType.GOODS);
        assertThat(res.goodsDetails()).isNotNull();
        assertThat(res.goodsDetails().quantityUnit()).isEqualTo(GoodsUnit.BOXES);
        assertThat(res.distanceInfo()).isNull();
        assertThat(res.latitude()).isNull();
        assertThat(res.longitude()).isNull();
        assertThat(GoodsCondition.values()).containsExactly(GoodsCondition.NEW, GoodsCondition.USED);
    }

    @Test
    void createsUsedGoodsDonationSuccessfully() {
        when(providerService.getProviderEntityByUserId(providerUserId)).thenReturn(provider);
        when(districtService.resolveDistrict(chennai.getId(), null)).thenReturn(chennai);
        when(donationRepository.save(any(Donation.class))).thenAnswer(inv -> {
            Donation d = inv.getArgument(0);
            d.setId(UUID.randomUUID());
            return d;
        });

        CreateGoodsDonationRequest req = new CreateGoodsDonationRequest(
                "Pre-loved Study Books",
                "Clean school textbooks ready for reuse",
                GoodsCategory.BOOKS,
                GoodsCondition.USED,
                25,
                GoodsUnit.PIECES,
                LocalDate.now().plusDays(1),
                null,
                chennai.getId(),
                null,
                "T Nagar, Chennai",
                null
        );

        DonationResponse res = goodsDonationService.createGoodsDonation(providerUserId, req);
        assertThat(res.goodsDetails()).isNotNull();
        assertThat(res.goodsDetails().itemCondition()).isEqualTo(GoodsCondition.USED);
    }

    private CreateFoodDonationRequest validFoodRequest(
            String unit,
            ServingMethod servingMethod,
            String otherDesc,
            OffsetDateTime prep,
            OffsetDateTime bestBefore,
            boolean confirmed
    ) {
        return new CreateFoodDonationRequest(
                "Vegetable Biryani Packs",
                "Freshly prepared untouched rice meals packed in food-grade foil containers.",
                FoodType.SURPLUS,
                MealCategory.LUNCH,
                "Sealed aluminium trays maintained above 65C",
                servingMethod,
                otherDesc,
                120,
                unit,
                prep,
                bestBefore,
                null,
                "Keep covered until distribution",
                "No nut allergens added",
                confirmed,
                chennai.getId(),
                null,
                "Guindy Industrial Estate, Chennai",
                13.0067,
                80.2206,
                null,
                false,
                null
        );
    }
}
