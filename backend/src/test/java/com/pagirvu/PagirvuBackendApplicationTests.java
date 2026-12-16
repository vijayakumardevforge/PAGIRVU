package com.pagirvu;

import com.pagirvu.repository.DistrictRepository;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.test.context.ActiveProfiles;

import static org.assertj.core.api.Assertions.assertThat;

@SpringBootTest
@ActiveProfiles("test")
class PagirvuBackendApplicationTests {

    @Autowired
    private DistrictRepository districtRepository;

    @Test
    void contextLoadsAndSeeds38TamilNaduDistricts() {
        assertThat(districtRepository.findAllByOrderByDistrictNameAsc()).hasSize(38);
    }
}
