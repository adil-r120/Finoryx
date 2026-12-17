package com.jpmc.midascore.config;

import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

import java.time.Clock;

@Configuration
public class AnalyticsConfig {

    @Bean
    public Clock systemClock() {
        return Clock.systemUTC();
    }
}
