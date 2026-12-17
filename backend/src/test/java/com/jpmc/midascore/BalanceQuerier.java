package com.jpmc.midascore;

import com.jpmc.midascore.entity.AppUser;
import com.jpmc.midascore.entity.UserRole;
import com.jpmc.midascore.foundation.Balance;
import com.jpmc.midascore.repository.AppUserRepository;
import com.jpmc.midascore.security.JwtService;
import org.springframework.boot.web.client.RestTemplateBuilder;
import org.springframework.http.HttpEntity;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpMethod;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;
import org.springframework.web.client.RestTemplate;

import java.time.Instant;

@Component
public class BalanceQuerier {
    private final RestTemplate restTemplate;
    private final AppUserRepository appUserRepository;
    private final JwtService jwtService;
    private final PasswordEncoder passwordEncoder;

    public BalanceQuerier(
            RestTemplateBuilder builder,
            AppUserRepository appUserRepository,
            JwtService jwtService,
            PasswordEncoder passwordEncoder) {
        this.restTemplate = builder.build();
        this.appUserRepository = appUserRepository;
        this.jwtService = jwtService;
        this.passwordEncoder = passwordEncoder;
    }

    public Balance query(Long userId) {
        AppUser admin = appUserRepository.findByUsernameIgnoreCase("task5_admin")
                .orElseGet(() -> appUserRepository.save(new AppUser(
                        "task5_admin",
                        "task5_admin@example.com",
                        passwordEncoder.encode("TestAdminPass123!"),
                        UserRole.ADMIN,
                        true,
                        null,
                        Instant.now()
                )));
        String token = jwtService.generateToken(admin);
        HttpHeaders headers = new HttpHeaders();
        headers.setBearerAuth(token);

        String url = "http://localhost:33400/balance?userId=" + userId;
        return restTemplate.exchange(url, HttpMethod.GET, new HttpEntity<>(headers), Balance.class).getBody();
    }
}
