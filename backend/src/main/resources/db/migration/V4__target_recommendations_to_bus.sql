ALTER TABLE recommandations
    ADD COLUMN bus_id BIGINT REFERENCES bus(id);

CREATE INDEX idx_recommandations_bus_time
    ON recommandations(bus_id, date_creation DESC);
