package pl.zochniak.ogrodbackend.repository;

import org.springframework.data.jpa.repository.JpaRepository;
import pl.zochniak.ogrodbackend.entity.Delivery;

public interface DeliveryRepository extends JpaRepository<Delivery, Long> {
}
