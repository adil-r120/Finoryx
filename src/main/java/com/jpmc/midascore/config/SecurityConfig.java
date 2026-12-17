package com.jpmc.midascore.config;

import com.jpmc.midascore.security.JwtService;
import com.jpmc.midascore.security.SecurityErrorHandler;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.HttpMethod;
import org.springframework.security.config.annotation.method.configuration.EnableMethodSecurity;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.annotation.web.configuration.EnableWebSecurity;
import org.springframework.security.config.http.SessionCreationPolicy;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.security.oauth2.server.resource.authentication.JwtAuthenticationConverter;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.security.web.header.writers.ReferrerPolicyHeaderWriter;

import java.util.List;

@Configuration
@EnableWebSecurity
@EnableMethodSecurity
public class SecurityConfig {

    @Bean
    public PasswordEncoder passwordEncoder(@Value("${security.bcrypt-strength:12}") int strength) {
        return new BCryptPasswordEncoder(strength);
    }

    @Bean
    public JwtAuthenticationConverter jwtAuthenticationConverter() {
        JwtAuthenticationConverter converter = new JwtAuthenticationConverter();
        converter.setJwtGrantedAuthoritiesConverter(jwt -> {
            String role = jwt.getClaimAsString("role");
            if (role == null || role.isBlank()) {
                return List.of();
            }
            return List.of(new SimpleGrantedAuthority("ROLE_" + role.trim().toUpperCase()));
        });
        return converter;
    }

    @Bean
    public SecurityFilterChain securityFilterChain(
            HttpSecurity http,
            JwtService jwtService,
            SecurityErrorHandler securityErrorHandler) throws Exception {
        http
                // Stateless Bearer JWT APIs do not use browser session cookies, so CSRF tokens are not applicable
                .csrf(csrf -> csrf.disable())
                .sessionManagement(sm -> sm.sessionCreationPolicy(SessionCreationPolicy.STATELESS))
                .exceptionHandling(ex -> ex
                        .authenticationEntryPoint(securityErrorHandler)
                        .accessDeniedHandler(securityErrorHandler))
                .headers(headers -> headers
                        .contentTypeOptions(opt -> {})
                        .frameOptions(frame -> frame.deny())
                        .referrerPolicy(ref -> ref.policy(ReferrerPolicyHeaderWriter.ReferrerPolicy.NO_REFERRER))
                        .cacheControl(cache -> {}))
                .authorizeHttpRequests(auth -> auth
                        // Public authentication endpoints & static dashboard shell
                        .requestMatchers(HttpMethod.POST, "/api/auth/register", "/api/auth/login", "/api/auth/refresh").permitAll()
                        .requestMatchers(HttpMethod.GET, "/", "/index.html", "/favicon.ico").permitAll()

                        // Authenticated user profile & logout
                        .requestMatchers("/api/auth/me", "/api/auth/logout", "/api/profile/**").authenticated()

                        // Customer / account-owner endpoints (ownership enforced in controller/service)
                        .requestMatchers("/api/accounts/me/**", "/api/transactions/me", "/api/transactions/transfer").hasAnyRole("CUSTOMER", "ADMIN")
                        .requestMatchers(HttpMethod.GET, "/balance").hasAnyRole("CUSTOMER", "ADMIN")
                        .requestMatchers(HttpMethod.POST, "/api/transactions").hasAnyRole("CUSTOMER", "ADMIN")

                        // Customer 360 profile & cash-flow (ADMIN or owning CUSTOMER; ANALYST denied)
                        .requestMatchers("/api/analytics/customers/*/profile", "/api/analytics/customers/*/cash-flow").hasAnyRole("CUSTOMER", "ADMIN")

                        // Aggregate analytics (ADMIN & ANALYST)
                        .requestMatchers(
                                "/api/analytics/overview",
                                "/api/analytics/business-overview",
                                "/api/analytics/transaction-patterns",
                                "/api/analytics/customer-insights",
                                "/api/analytics/model-performance",
                                "/api/analytics/business-insights",
                                "/api/analytics/transactions/**",
                                "/api/analytics/customers/segments",
                                "/api/analytics/customers/top",
                                "/api/analytics/fraud/**",
                                "/api/analytics/comparison"
                        ).hasAnyRole("ADMIN", "ANALYST")

                        // Admin-only endpoints
                        .requestMatchers("/api/admin/**").hasRole("ADMIN")
                        .requestMatchers("/api/users", "/api/users/seed").hasRole("ADMIN")
                        .requestMatchers("/api/transactions/history", "/api/transactions/attempts").hasRole("ADMIN")
                        .requestMatchers("/api/fraud/predictions", "/api/fraud/alerts", "/api/fraud/summary").hasRole("ADMIN")
                        .requestMatchers("/api/fraud/me/alerts", "/api/fraud/transactions/**").hasAnyRole("CUSTOMER", "ADMIN")

                        // Deny everything else by default
                        .anyRequest().authenticated())
                .oauth2ResourceServer(oauth2 -> oauth2
                        .authenticationEntryPoint(securityErrorHandler)
                        .jwt(jwt -> jwt
                                .decoder(jwtService.getJwtDecoder())
                                .jwtAuthenticationConverter(jwtAuthenticationConverter())));

        return http.build();
    }
}
