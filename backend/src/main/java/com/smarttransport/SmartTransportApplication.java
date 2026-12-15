package com.smarttransport;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.scheduling.annotation.EnableScheduling;

@SpringBootApplication
@EnableScheduling
public class SmartTransportApplication {

    public static void main(String[] args) {
        SpringApplication.run(SmartTransportApplication.class, args);
    }
}
