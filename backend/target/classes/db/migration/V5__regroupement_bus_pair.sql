ALTER TABLE alertes
    ADD COLUMN bus_second_id BIGINT REFERENCES bus(id),
    ADD COLUMN ecart_minutes DOUBLE PRECISION;
