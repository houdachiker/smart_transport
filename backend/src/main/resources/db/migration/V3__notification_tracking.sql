ALTER TABLE notifications ADD COLUMN suivi_id BIGINT;
ALTER TABLE notifications ADD CONSTRAINT fk_notification_suivi
    FOREIGN KEY (suivi_id) REFERENCES suivis_trajet(id);
ALTER TABLE notifications ALTER COLUMN suivi_id SET NOT NULL;
CREATE UNIQUE INDEX uk_notification_dedup
    ON notifications(suivi_id, bus_id, type);
