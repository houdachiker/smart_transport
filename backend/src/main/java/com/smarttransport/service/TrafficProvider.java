package com.smarttransport.service;

import java.time.ZonedDateTime;

public interface TrafficProvider {
    double circulationFactor(ZonedDateTime dateTime);
}
