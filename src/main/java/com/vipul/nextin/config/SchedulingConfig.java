package com.vipul.nextin.config;

import org.springframework.context.annotation.Configuration;
import org.springframework.scheduling.annotation.EnableScheduling;

// Turns on @Scheduled methods (used for the live-queue heartbeat).
@Configuration
@EnableScheduling
public class SchedulingConfig {
}
