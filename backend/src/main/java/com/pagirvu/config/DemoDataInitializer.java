package com.pagirvu.config;

import com.pagirvu.entity.*;
import com.pagirvu.enums.*;
import com.pagirvu.repository.*;
import com.pagirvu.service.AuditLogService;
import com.pagirvu.service.DistrictService;
import com.pagirvu.storage.PrivateFileStorageService;
import com.pagirvu.util.AesEncryptionUtil;
import com.pagirvu.util.IstClock;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.core.annotation.Order;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.OffsetDateTime;
import java.util.Base64;

@Component
@Order(2)
@ConditionalOnProperty(name = "app.demo-seed.enabled", havingValue = "true")
public class DemoDataInitializer implements ApplicationRunner {

    private static final Logger log = LoggerFactory.getLogger(DemoDataInitializer.class);

    private static final byte[] SAMPLE_PNG_BYTES = Base64.getDecoder().decode(
            "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg=="
    );

    private final UserRepository userRepository;
    private final ProviderProfileRepository providerRepository;
    private final EventProviderDetailsRepository eventDetailsRepository;
    private final NgoProfileRepository ngoRepository;
    private final NgoPaymentDetailsRepository paymentDetailsRepository;
    private final VerificationDocumentRepository documentRepository;
    private final DonationRepository donationRepository;
    private final ResourceRequirementRepository requirementRepository;
    private final DonationRequestRepository requestRepository;
    private final DeliveryRepository deliveryRepository;
    private final DistributionRecordRepository distributionRepository;
    private final MoneyDonationRepository moneyRepository;
    private final DistrictService districtService;
    private final PasswordEncoder passwordEncoder;
    private final AesEncryptionUtil aesEncryptionUtil;
    private final PrivateFileStorageService storageService;
    private final AuditLogService auditLogService;

    public DemoDataInitializer(
            UserRepository userRepository,
            ProviderProfileRepository providerRepository,
            EventProviderDetailsRepository eventDetailsRepository,
            NgoProfileRepository ngoRepository,
            NgoPaymentDetailsRepository paymentDetailsRepository,
            VerificationDocumentRepository documentRepository,
            DonationRepository donationRepository,
            ResourceRequirementRepository requirementRepository,
            DonationRequestRepository requestRepository,
            DeliveryRepository deliveryRepository,
            DistributionRecordRepository distributionRepository,
            MoneyDonationRepository moneyRepository,
            DistrictService districtService,
            PasswordEncoder passwordEncoder,
            AesEncryptionUtil aesEncryptionUtil,
            PrivateFileStorageService storageService,
            AuditLogService auditLogService
    ) {
        this.userRepository = userRepository;
        this.providerRepository = providerRepository;
        this.eventDetailsRepository = eventDetailsRepository;
        this.ngoRepository = ngoRepository;
        this.paymentDetailsRepository = paymentDetailsRepository;
        this.documentRepository = documentRepository;
        this.donationRepository = donationRepository;
        this.requirementRepository = requirementRepository;
        this.requestRepository = requestRepository;
        this.deliveryRepository = deliveryRepository;
        this.distributionRepository = distributionRepository;
        this.moneyRepository = moneyRepository;
        this.districtService = districtService;
        this.passwordEncoder = passwordEncoder;
        this.aesEncryptionUtil = aesEncryptionUtil;
        this.storageService = storageService;
        this.auditLogService = auditLogService;
    }

    @Override
    @Transactional
    public void run(ApplicationArguments args) {
        if (userRepository.existsByEmailIgnoreCase("cafeteria.tidel@pagirvu.demo")) {
            return;
        }

        User adminReviewer = userRepository.findByRoleOrderByCreatedAtDesc(UserRole.ADMIN)
                .stream().findFirst().orElse(null);

        District chennai = districtService.resolveDistrict(null, "Chennai");
        District chengalpattu = districtService.resolveDistrict(null, "Chengalpattu");
        District coimbatore = districtService.resolveDistrict(null, "Coimbatore");
        District madurai = districtService.resolveDistrict(null, "Madurai");
        District tirunelveli = districtService.resolveDistrict(null, "Tirunelveli");

        OffsetDateTime now = IstClock.now();
        LocalDate today = IstClock.today();
        String encodedDemoPass = passwordEncoder.encode("Demo@2026");

        // 1. Seed Providers (Donors)
        ProviderProfile tidelProvider = createProvider(
                "Senthil Nathan", "cafeteria.tidel@pagirvu.demo", "+919840011220", encodedDemoPass,
                "Tidel Park Cafeteria - Wing B", ProviderClassification.REGULAR, false,
                true, true, "FSSAI-TN-12419002001451", "Rajiv Gandhi Salai, Taramani, Chennai 600113",
                chennai, 12.9896, 80.2494, VerificationStatus.VERIFIED, null, adminReviewer, now.minusDays(5)
        );
        saveSampleProviderDoc(tidelProvider, DocumentType.FSSAI_LICENSE, "tidel_fssai_license.png",
                VerificationStatus.VERIFIED, adminReviewer, now.minusDays(5));

        ProviderProfile kovaiProvider = createProvider(
                "Prakash Sundaram", "csr@kovaigarments.demo", "+919842211009", encodedDemoPass,
                "Kovai Garments & Textiles", ProviderClassification.GOODS_ONLY, false,
                false, true, "UDYAM-TN-03-0041209", "82 Avinashi Road, Peelamedu, Coimbatore 641004",
                coimbatore, 11.0168, 76.9558, VerificationStatus.VERIFIED, null, adminReviewer, now.minusDays(4)
        );
        saveSampleProviderDoc(kovaiProvider, DocumentType.ORG_REGISTRATION, "kovai_udyam_cert.png",
                VerificationStatus.VERIFIED, adminReviewer, now.minusDays(4));

        ProviderProfile annapoornaProvider = createProvider(
                "Meenakshi Iyer", "events@annapoorna.demo", "+919843044551", encodedDemoPass,
                "Sri Annapoorna Event Caterers", ProviderClassification.REGULAR, false,
                true, false, "FSSAI-TN-22418019000812", "19 West Tower Street, Madurai 625001",
                madurai, 9.9252, 78.1198, VerificationStatus.VERIFIED, null, adminReviewer, now.minusDays(3)
        );
        saveSampleProviderDoc(annapoornaProvider, DocumentType.FSSAI_LICENSE, "annapoorna_fssai.png",
                VerificationStatus.VERIFIED, adminReviewer, now.minusDays(3));

        // Event-Based individual provider starts genuinely PENDING (never auto-verified)
        ProviderProfile eventPendingProvider = createProvider(
                "Karthik Rajan", "karthik.event@pagirvu.demo", "+919840567890", encodedDemoPass,
                "Karthik Rajan — Family Wedding Reception", ProviderClassification.EVENT_BASED, true,
                true, true, null, "45 LB Road, Adyar Marriage Hall, Chennai 600020",
                chennai, 13.0067, 80.2571, VerificationStatus.PENDING, null, null, now.minusHours(4)
        );
        EventProviderDetails evDetails = new EventProviderDetails();
        evDetails.setProvider(eventPendingProvider);
        evDetails.setOrganizerName("Karthik Rajan");
        evDetails.setEmail("karthik.event@pagirvu.demo");
        evDetails.setPhoneNumber("+919840567890");
        evDetails.setEventName("Family Wedding Reception");
        evDetails.setEventDate(today.plusDays(3));
        evDetails.setEventLocation("Adyar Marriage Hall, LB Road, Chennai");
        evDetails.setDistrict(chennai);
        evDetails.setIdentityDeclarationAccepted(true);
        eventDetailsRepository.save(evDetails);
        saveSampleProviderDoc(eventPendingProvider, DocumentType.AADHAAR_CARD, "karthik_aadhaar_masked.png",
                VerificationStatus.PENDING, null, null);
        saveSampleProviderDoc(eventPendingProvider, DocumentType.PROFILE_PHOTO, "karthik_profile_photo.png",
                VerificationStatus.PENDING, null, null);

        ProviderProfile nellaiUnderReview = createProvider(
                "Muthu Kumar", "hello@nellaibakery.demo", "+919443122334", encodedDemoPass,
                "Nellai Fresh Bakery", ProviderClassification.REGULAR, false,
                true, false, "FSSAI-TN-12422014000319", "11 Trivandrum Road, Palayamkottai, Tirunelveli",
                tirunelveli, 8.7139, 77.7567, VerificationStatus.UNDER_REVIEW, null, adminReviewer, now.minusDays(1)
        );
        saveSampleProviderDoc(nellaiUnderReview, DocumentType.FSSAI_LICENSE, "nellai_fssai_review.png",
                VerificationStatus.PENDING, null, null);

        createProvider(
                "Ananya Rao", "ops@starlightevents.demo", "+919840912312", encodedDemoPass,
                "Starlight Party Planners", ProviderClassification.EVENT_BASED, true,
                true, false, null, "14 Cathedral Road, Chennai 600086",
                chennai, 13.0499, 80.2546, VerificationStatus.REJECTED,
                "Uploaded identity document scan was unreadable. Please re-upload a clear Aadhaar or PAN card image.",
                adminReviewer, now.minusDays(2)
        );

        // 2. Seed NGOs (Trusts)
        NgoProfile annaiNgo = createNgo(
                "Selvamani D.", "trust@annaicharitable.demo", "+919840866778", encodedDemoPass,
                "Annai Charitable Trust", "Selvamani D.", "trust@annaicharitable.demo", "+919840866778",
                chengalpattu, "15 GST Road, Tambaram, Chengalpattu 600045", 12.9249, 80.1000,
                "TN/CHARITY/2015/00342", true, VerificationStatus.VERIFIED, null
        );
        createPaymentDetails(annaiNgo, "Canara Bank", "Tambaram", "Annai Charitable Trust",
                "0945101048291", "CNRB0000945", "annaicharitable@cnrb",
                "Direct bank transfer or cheque at the trust office.");
        saveSampleNgoDoc(annaiNgo, DocumentType.TRUST_NGO_REGISTRATION, "annai_trust_deed.png",
                VerificationStatus.VERIFIED, adminReviewer);

        NgoProfile anbuNgo = createNgo(
                "Lakshmi Narayanan", "care@anbuillam.demo", "+919840622334", encodedDemoPass,
                "Anbu Illam Children's Trust", "Lakshmi Narayanan", "care@anbuillam.demo", "+919840622334",
                chennai, "27 Luz Church Road, Mylapore, Chennai 600004", 13.0339, 80.2699,
                "TN/TRUST/2014/00891", true, VerificationStatus.VERIFIED, null
        );
        createPaymentDetails(anbuNgo, "Indian Bank", "Mylapore", "Anbu Illam Children's Trust",
                "648210944821", "IDIB000M048", "anbuillam@indianbank",
                "Contact +91 98406 22334 or email after direct remittance.");
        saveSampleNgoDoc(anbuNgo, DocumentType.TRUST_NGO_REGISTRATION, "anbu_illam_cert.png",
                VerificationStatus.VERIFIED, adminReviewer);

        // Kovai Karunai Home opts OUT of direct money donations (Food & Goods only)
        NgoProfile kovaiNgo = createNgo(
                "Arumugam K.", "support@kovaikarunai.demo", "+919842233445", encodedDemoPass,
                "Kovai Karunai Home", "Arumugam K.", "support@kovaikarunai.demo", "+919842233445",
                coimbatore, "58 Trichy Road, Singanallur, Coimbatore 641005", 11.0183, 76.9725,
                "NGO-DARPAN/TN/2019/0241890", false, VerificationStatus.VERIFIED, null
        );
        saveSampleNgoDoc(kovaiNgo, DocumentType.TRUST_NGO_REGISTRATION, "kovai_karunai_reg.png",
                VerificationStatus.VERIFIED, adminReviewer);

        NgoProfile vidyaPendingNgo = createNgo(
                "Kavitha Murugan", "info@vidyajyothi.demo", "+919843144556", encodedDemoPass,
                "Vidya Jyothi Rural Education Trust", "Kavitha Murugan", "info@vidyajyothi.demo", "+919843144556",
                madurai, "12 Bypass Road, Kalavasal, Madurai 625016", 9.9391, 78.1217,
                "TN/TRUST/2023/00912", false, VerificationStatus.PENDING, null
        );
        saveSampleNgoDoc(vidyaPendingNgo, DocumentType.TRUST_NGO_REGISTRATION, "vidya_jyothi_trust_reg.png",
                VerificationStatus.PENDING, null);

        // 3. Seed Food & Goods Donations (servings for Food, controlled units for Goods)
        Donation foodOffer1 = createFoodDonation(
                tidelProvider, null, "Corporate Lunch Surplus - Veg Pulao & Sambar",
                "Unserved buffet veg pulao, sambar, curd rice, and poriyal packed fresh in insulated steel vessels.",
                chennai, tidelProvider.getAddress(), tidelProvider.getLatitude(), tidelProvider.getLongitude(),
                FoodType.SURPLUS, MealCategory.LUNCH,
                "Hygienic stainless steel hot boxes sealed immediately after cafeteria service",
                ServingMethod.READY_TO_SERVE, 120, 120,
                now.minusMinutes(45), now.plusHours(5), now.plusHours(4), DonationStatus.AVAILABLE,
                false, null
        );

        createFoodDonation(
                tidelProvider, null, "Planned Evening Tiffin - Idli & Sambar Packs",
                "Freshly prepared individual tiffin meal boxes planned for children's evening dinner (eligible up to 60 km).",
                chennai, tidelProvider.getAddress(), tidelProvider.getLatitude(), tidelProvider.getLongitude(),
                FoodType.PLANNED, MealCategory.DINNER,
                "Individually packed food-grade biodegradable meal containers (3 idlis + sambar + chutney each)",
                ServingMethod.INDIVIDUALLY_PACKED, 80, 80,
                now.minusMinutes(20), now.plusHours(7), now.plusHours(6), DonationStatus.AVAILABLE,
                true, 60
        );

        createFoodDonation(
                annapoornaProvider, null, "Mid-Day Temple Feast Meals (Unserved)",
                "Freshly prepared unserved vegetarian meals available for local trust distribution in Madurai.",
                madurai, annapoornaProvider.getAddress(), annapoornaProvider.getLatitude(), annapoornaProvider.getLongitude(),
                FoodType.SURPLUS, MealCategory.LUNCH,
                "Bulk insulated containers; trust/NGO brings serving ladles and distribution bowls",
                ServingMethod.TRUST_SERVES, 150, 150,
                now.minusHours(1), now.plusHours(5), now.plusHours(4), DonationStatus.AVAILABLE,
                false, null
        );

        Donation goodsOffer1 = createGoodsDonation(
                kovaiProvider, null, "100% Cotton Single Blankets (Unused)",
                "Factory-fresh unbleached cotton blankets packed in moisture-sealed cardboard cartons.",
                coimbatore, kovaiProvider.getAddress(), GoodsCategory.BLANKETS, GoodsCondition.NEW,
                120, 120, GoodsUnit.PIECES, today.plusDays(2), DonationStatus.AVAILABLE
        );

        createGoodsDonation(
                tidelProvider, null, "Student Notebook & Stationery Kits",
                "Ruled notebooks, ballpoint pens, and geometry boxes bundled for school students.",
                chennai, tidelProvider.getAddress(), GoodsCategory.STATIONERY, GoodsCondition.NEW,
                85, 85, GoodsUnit.SETS, today.plusDays(4), DonationStatus.AVAILABLE
        );

        // 4. Seed Open NGO Requirements
        createRequirement(
                annaiNgo, DonationType.FOOD, "Weekend Lunch Support for Senior Residents",
                MealCategory.LUNCH, null, "Prepared nutritious vegetarian meals for 60 senior citizens at Tambaram home.",
                60, "SERVINGS", today.plusDays(1), annaiNgo.getAddress(), "Morning pickup vehicle available."
        );
        createRequirement(
                kovaiNgo, DonationType.GOODS, "Winter Cotton Blankets for Shelter Dorms",
                null, GoodsCategory.BLANKETS, "Single cotton blankets for 40 shelter residents in Coimbatore.",
                40, "PIECES", today.plusDays(3), kovaiNgo.getAddress(), "Can collect locally within Coimbatore district."
        );

        // 5. Seed 1 Completed Food Flow (Request -> Accepted -> Handover -> Confirmed Receipt -> Distribution)
        Donation completedFood = createFoodDonation(
                tidelProvider, annaiNgo, "Community Morning Breakfast - Pongal & Vada",
                "Prepared unserved breakfast portions delivered to Annai Charitable Trust.",
                chennai, tidelProvider.getAddress(), tidelProvider.getLatitude(), tidelProvider.getLongitude(),
                FoodType.PLANNED, MealCategory.BREAKFAST,
                "Individually packed insulated hot packs",
                ServingMethod.INDIVIDUALLY_PACKED, 90, 0,
                now.minusDays(1).minusHours(2), now.plusHours(4), now.minusDays(1), DonationStatus.COMPLETED,
                true, 60
        );

        DonationRequest completedReq = new DonationRequest();
        completedReq.setDonation(completedFood);
        completedReq.setNgo(annaiNgo);
        completedReq.setRequestedQuantity(90);
        completedReq.setRequestMessage("Collecting morning breakfast portions for Tambaram elderly shelter.");
        completedReq.setRequestStatus(RequestStatus.ACCEPTED);
        completedReq.setRespondedAt(now.minusDays(1));
        completedReq.setResponseMessage("Approved all 90 portions.");
        completedReq.setInitiatedBy("NGO");
        completedReq = requestRepository.save(completedReq);

        Delivery completedDelivery = new Delivery();
        completedDelivery.setDonationRequest(completedReq);
        completedDelivery.setBatchLabel("Batch #1 Morning Hot Packs");
        completedDelivery.setQuantitySent(90);
        completedDelivery.setQuantityReceived(90);
        completedDelivery.setConditionNote("All 90 packs received warm and hygienically sealed.");
        completedDelivery.setDiscrepancyFlagged(false);
        completedDelivery.setPickupContact("Senthil Nathan (+919840011220)");
        completedDelivery.setPickupScheduledAt(now.minusDays(1));
        completedDelivery.setActualPickupAt(now.minusDays(1));
        completedDelivery.setDeliveryCompletedAt(now.minusDays(1).plusMinutes(45));
        completedDelivery.setDeliveryStatus(DeliveryStatus.COMPLETED);
        completedDelivery.setDeliveryNotes("Delivered directly to Annai Charitable Trust kitchen desk.");
        completedDelivery = deliveryRepository.save(completedDelivery);

        DistributionRecord distRec = new DistributionRecord();
        distRec.setDelivery(completedDelivery);
        distRec.setNgo(annaiNgo);
        distRec.setDonationType(DonationType.FOOD);
        distRec.setDistributedQuantity(90);
        distRec.setDistributionDate(today.minusDays(1));
        distRec.setBeneficiarySummary("90 senior residents and caregivers at Tambaram shelter");
        distRec.setNotes("Served immediately on arrival.");
        distributionRepository.save(distRec);

        // 6. Seed Direct External Money Tracking records (1 confirmed, 1 reported)
        MoneyDonation m1 = new MoneyDonation();
        m1.setDonorProvider(tidelProvider);
        m1.setNgo(annaiNgo);
        m1.setReportedAmount(new BigDecimal("25000.00"));
        m1.setCurrency("INR");
        m1.setContributionDate(today.minusDays(2));
        m1.setReferenceNote("NEFT-CNRB-20261214-8841");
        m1.setDonorNote("Direct corporate CSR transfer to Canara Bank Tambaram account.");
        m1.setConfirmationStatus(MoneyConfirmationStatus.CONFIRMED);
        m1.setConfirmedAmount(new BigDecimal("25000.00"));
        m1.setNgoNote("Verified in trust Canara Bank statement. Official receipt issued.");
        m1.setConfirmedAt(now.minusDays(1));
        moneyRepository.save(m1);

        MoneyDonation m2 = new MoneyDonation();
        m2.setDonorProvider(kovaiProvider);
        m2.setNgo(anbuNgo);
        m2.setReportedAmount(new BigDecimal("10000.00"));
        m2.setCurrency("INR");
        m2.setContributionDate(today);
        m2.setReferenceNote("UPI-634918204112");
        m2.setDonorNote("Transferred directly to Anbu Illam UPI ID for winter milk fund.");
        m2.setConfirmationStatus(MoneyConfirmationStatus.REPORTED);
        moneyRepository.save(m2);

        // Audit logs summarizing seeded events cleanly
        auditLogService.logAction(adminReviewer, "DEMO_DATASET_SEEDED", "PLATFORM", "SEED-V1",
                "Loaded Tamil Nadu demo donors (6) and NGOs (4), including Pending verification queue items.");

        log.info("Seeded Pagirvu Tamil Nadu demo dataset into database (foodOffer1={}, goodsOffer1={})",
                foodOffer1.getId(), goodsOffer1.getId());
    }

    private ProviderProfile createProvider(
            String fullName, String email, String phone, String encodedPass,
            String providerName, ProviderClassification classification, boolean individualOrganizer,
            boolean offersFood, boolean offersGoods, String regNo, String address,
            District district, Double lat, Double lon,
            VerificationStatus verificationStatus, String rejectionReason, User reviewer, OffsetDateTime reviewedAt
    ) {
        User u = new User();
        u.setFullName(fullName);
        u.setEmail(email);
        u.setPhoneNumber(phone);
        u.setPasswordHash(encodedPass);
        u.setRole(UserRole.PROVIDER);
        u.setAccountStatus(AccountStatus.ACTIVE);
        u = userRepository.save(u);

        ProviderProfile p = new ProviderProfile();
        p.setUser(u);
        p.setProviderName(providerName);
        p.setProviderClassification(classification);
        p.setIndividualOrganizer(individualOrganizer);
        p.setOffersFood(offersFood);
        p.setOffersGoods(offersGoods);
        p.setRegistrationNumber(regNo);
        p.setContactEmail(email);
        p.setContactPhone(phone);
        p.setDistrict(district);
        p.setAddress(address);
        p.setLatitude(lat);
        p.setLongitude(lon);
        p.setVerificationStatus(verificationStatus);
        p.setRejectionReason(rejectionReason);
        p.setReviewedBy(verificationStatus == VerificationStatus.PENDING ? null : reviewer);
        p.setReviewedAt(verificationStatus == VerificationStatus.PENDING ? null : reviewedAt);
        p.setSubmittedForReviewAt(reviewedAt);
        return providerRepository.save(p);
    }

    private NgoProfile createNgo(
            String fullName, String email, String phone, String encodedPass,
            String trustName, String contactPerson, String contactEmail, String contactPhone,
            District district, String address, Double lat, Double lon,
            String regDetails, boolean acceptsMoneyDonations,
            VerificationStatus verificationStatus, String rejectionReason
    ) {
        User u = new User();
        u.setFullName(fullName);
        u.setEmail(email);
        u.setPhoneNumber(phone);
        u.setPasswordHash(encodedPass);
        u.setRole(UserRole.NGO);
        u.setAccountStatus(AccountStatus.ACTIVE);
        u = userRepository.save(u);

        NgoProfile ngo = new NgoProfile();
        ngo.setUser(u);
        ngo.setTrustName(trustName);
        ngo.setContactPerson(contactPerson);
        ngo.setContactEmail(contactEmail);
        ngo.setContactPhone(contactPhone);
        ngo.setDistrict(district);
        ngo.setAddress(address);
        ngo.setLatitude(lat);
        ngo.setLongitude(lon);
        ngo.setRegistrationDetails(regDetails);
        ngo.setAcceptsMoneyDonations(acceptsMoneyDonations);
        ngo.setVerificationStatus(verificationStatus);
        ngo.setRejectionReason(rejectionReason);
        ngo.setSubmittedForReviewAt(IstClock.now());
        ngo.setReviewedAt(verificationStatus == VerificationStatus.PENDING ? null : IstClock.now());
        return ngoRepository.save(ngo);
    }

    private void createPaymentDetails(
            NgoProfile ngo, String bankName, String branchName, String holderName,
            String accountNumber, String ifscCode, String upiId, String instructions
    ) {
        NgoPaymentDetails pd = new NgoPaymentDetails();
        pd.setNgo(ngo);
        pd.setBankName(bankName);
        pd.setBranchName(branchName);
        pd.setAccountHolderName(holderName);
        pd.setAccountNumberEncrypted(aesEncryptionUtil.encrypt(accountNumber));
        pd.setIfscCode(ifscCode);
        pd.setUpiId(upiId);
        pd.setPaymentInstructions(instructions);
        paymentDetailsRepository.save(pd);
    }

    private void saveSampleProviderDoc(
            ProviderProfile provider, DocumentType docType, String filename,
            VerificationStatus status, User reviewer, OffsetDateTime reviewedAt
    ) {
        PrivateFileStorageService.StoredFileResult stored =
                storageService.storeSampleVerificationPng(provider.getId(), filename, SAMPLE_PNG_BYTES);
        VerificationDocument doc = new VerificationDocument();
        doc.setProvider(provider);
        doc.setDocumentType(docType);
        doc.setFileReference(stored.fileReference());
        doc.setOriginalFilename(stored.originalFilename());
        doc.setContentType(stored.contentType());
        doc.setFileSizeBytes(stored.fileSizeBytes());
        doc.setVerificationStatus(status);
        doc.setReviewedBy(reviewer);
        doc.setReviewedAt(reviewedAt);
        documentRepository.save(doc);
    }

    private void saveSampleNgoDoc(
            NgoProfile ngo, DocumentType docType, String filename,
            VerificationStatus status, User reviewer
    ) {
        PrivateFileStorageService.StoredFileResult stored =
                storageService.storeSampleVerificationPng(ngo.getId(), filename, SAMPLE_PNG_BYTES);
        VerificationDocument doc = new VerificationDocument();
        doc.setNgo(ngo);
        doc.setDocumentType(docType);
        doc.setFileReference(stored.fileReference());
        doc.setOriginalFilename(stored.originalFilename());
        doc.setContentType(stored.contentType());
        doc.setFileSizeBytes(stored.fileSizeBytes());
        doc.setVerificationStatus(status);
        doc.setReviewedBy(reviewer);
        doc.setReviewedAt(status == VerificationStatus.VERIFIED ? IstClock.now() : null);
        documentRepository.save(doc);
    }

    private Donation createFoodDonation(
            ProviderProfile provider, NgoProfile targetNgo, String title, String description,
            District district, String pickupAddress, Double lat, Double lon,
            FoodType foodType, MealCategory mealCategory, String prepPackagingDesc,
            ServingMethod servingMethod, int servingsCount, int remainingServings,
            OffsetDateTime prepAt, OffsetDateTime bestBeforeAt, OffsetDateTime availableUntil,
            DonationStatus status, boolean allowCrossDistrict, Integer maxTransportDistanceKm
    ) {
        Donation d = new Donation();
        d.setProvider(provider);
        d.setTargetNgo(targetNgo);
        d.setDonationType(DonationType.FOOD);
        d.setTitle(title);
        d.setDescription(description);
        d.setDistrict(district);
        d.setPickupAddress(pickupAddress);
        d.setLatitude(lat);
        d.setLongitude(lon);
        d.setDonationStatus(status);
        d.setAvailableUntil(availableUntil);

        FoodDonationDetails fd = new FoodDonationDetails();
        fd.setDonation(d);
        fd.setFoodType(foodType);
        fd.setMealCategory(mealCategory);
        fd.setPreparationPackagingDescription(prepPackagingDesc);
        fd.setServingMethod(servingMethod);
        fd.setServingsCount(servingsCount);
        fd.setRemainingServings(remainingServings);
        fd.setPreparationDatetime(prepAt);
        fd.setBestBeforeDatetime(bestBeforeAt);
        fd.setStorageInstructions("Keep covered and temperature-controlled until distribution.");
        fd.setUnservedHumanConsumableConfirmed(true);
        fd.setAllowCrossDistrict(allowCrossDistrict);
        fd.setMaxTransportDistanceKm(allowCrossDistrict ? maxTransportDistanceKm : null);
        d.setFoodDetails(fd);
        return donationRepository.save(d);
    }

    private Donation createGoodsDonation(
            ProviderProfile provider, NgoProfile targetNgo, String title, String description,
            District district, String pickupAddress, GoodsCategory category, GoodsCondition condition,
            int totalQty, int remainingQty, GoodsUnit unit, LocalDate availabilityDate, DonationStatus status
    ) {
        Donation d = new Donation();
        d.setProvider(provider);
        d.setTargetNgo(targetNgo);
        d.setDonationType(DonationType.GOODS);
        d.setTitle(title);
        d.setDescription(description);
        d.setDistrict(district);
        d.setPickupAddress(pickupAddress);
        d.setDonationStatus(status);

        GoodsDonationDetails gd = new GoodsDonationDetails();
        gd.setDonation(d);
        gd.setCategory(category);
        gd.setItemCondition(condition);
        gd.setTotalQuantity(totalQty);
        gd.setRemainingQuantity(remainingQty);
        gd.setQuantityUnit(unit);
        gd.setAvailabilityDate(availabilityDate);
        d.setGoodsDetails(gd);
        return donationRepository.save(d);
    }

    private void createRequirement(
            NgoProfile ngo, DonationType type, String title,
            MealCategory mealCategory, GoodsCategory goodsCategory, String description,
            int qty, String unit, LocalDate reqDate, String location, String notes
    ) {
        ResourceRequirement req = new ResourceRequirement();
        req.setNgo(ngo);
        req.setDonationType(type);
        req.setTitle(title);
        req.setMealCategory(mealCategory);
        req.setGoodsCategory(goodsCategory);
        req.setDescription(description);
        req.setRequiredQuantity(qty);
        req.setQuantityUnit(unit);
        req.setRequiredDate(reqDate);
        req.setLocation(location);
        req.setNotes(notes);
        req.setStatus(RequirementStatus.OPEN);
        requirementRepository.save(req);
    }
}
