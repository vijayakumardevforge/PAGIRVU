package com.pagirvu;

import com.pagirvu.util.IstClock;
import jakarta.annotation.PostConstruct;
import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;

@SpringBootApplication
public class PagirvuBackendApplication {

	@PostConstruct
	public void initTimeZone() {
		IstClock.ensureDefaultTimeZone();
	}

	public static void main(String[] args) {
		IstClock.ensureDefaultTimeZone();
		SpringApplication.run(PagirvuBackendApplication.class, args);
	}

}
