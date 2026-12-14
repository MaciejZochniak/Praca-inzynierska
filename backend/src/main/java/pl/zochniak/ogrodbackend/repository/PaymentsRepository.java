package pl.zochniak.ogrodbackend.repository;

import org.springframework.data.jpa.repository.JpaRepository;
import pl.zochniak.ogrodbackend.entity.Payments;

public interface PaymentsRepository extends JpaRepository<Payments, Long> {
}
