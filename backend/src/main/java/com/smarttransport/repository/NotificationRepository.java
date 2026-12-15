package com.smarttransport.repository;

import com.smarttransport.model.Notification;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;

public interface NotificationRepository extends JpaRepository<Notification, Long> {
    List<Notification> findByVoyageurIdOrderByDateEnvoiDesc(Long voyageurId);
    boolean existsBySuiviIdAndBusIdAndType(Long suiviId, Long busId, com.smarttransport.model.TypeNotification type);
}
