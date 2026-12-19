package pl.zochniak.ogrodbackend.repository;

import jakarta.persistence.LockModeType;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;
import pl.zochniak.ogrodbackend.entity.Reservations;
import pl.zochniak.ogrodbackend.entity.enums.ReservationStatus;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

@Repository
public interface ReservationsRepository extends JpaRepository<Reservations, Long> {

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("SELECT r FROM Reservations r WHERE r.id = :id")
    Optional<Reservations> findByIdWithLock(@Param("id") Long id);

    List<Reservations> findByUserId(Long userId);

    List<Reservations> findByItemId_Id(Long itemId);

    long countByAssignedEmployee_IdAndStatusIn(Long employeeId, List<ReservationStatus> statuses);

    @Query("SELECT r FROM Reservations r " +
           "WHERE r.assignedEmployee.id = :employeeId " +
           "ORDER BY r.startTime DESC")
    List<Reservations> findScheduleForEmployee(@Param("employeeId") Long employeeId);

    @Query("SELECT r FROM Reservations r " +
           "WHERE r.assignedEmployee.id = :employeeId " +
           "AND r.status NOT IN (" +
           "  pl.zochniak.ogrodbackend.entity.enums.ReservationStatus.COMPLETED, " +
           "  pl.zochniak.ogrodbackend.entity.enums.ReservationStatus.CANCELLED" +
           ") " +
           "AND r.startTime < :endDate " +
           "AND r.endTime > :startDate")
    List<Reservations> findEmployeeConflicts(
            @Param("employeeId") Long employeeId,
            @Param("startDate") LocalDateTime startDate,
            @Param("endDate") LocalDateTime endDate
    );

    @Query("SELECT r FROM Reservations r " +
           "WHERE r.status <> pl.zochniak.ogrodbackend.entity.enums.ReservationStatus.COMPLETED " +
           "AND r.status <> pl.zochniak.ogrodbackend.entity.enums.ReservationStatus.CANCELLED " +
           "ORDER BY r.startTime DESC")
    List<Reservations> findAllCurrentForAdmin();

    @Query("SELECT r FROM Reservations r " +
           "WHERE r.status IN (" +
           "  pl.zochniak.ogrodbackend.entity.enums.ReservationStatus.COMPLETED, " +
           "  pl.zochniak.ogrodbackend.entity.enums.ReservationStatus.CANCELLED" +
           ") " +
           "AND r.startTime <= :to " +
           "AND r.endTime >= :from " +
           "ORDER BY r.startTime DESC")
    List<Reservations> findHistoryForAdminBetween(
            @Param("from") LocalDateTime from,
            @Param("to") LocalDateTime to
    );

    @Query("SELECT r FROM Reservations r " +
           "WHERE r.itemId.id = :itemId " +
           "AND r.status NOT IN (" +
           "  pl.zochniak.ogrodbackend.entity.enums.ReservationStatus.COMPLETED, " +
           "  pl.zochniak.ogrodbackend.entity.enums.ReservationStatus.CANCELLED" +
           ")")
    List<Reservations> findActiveByItemId(@Param("itemId") Long itemId);

    @Query("SELECT r FROM Reservations r " +
           "WHERE r.itemId.id = :itemId " +
           "AND r.status NOT IN (" +
           "  pl.zochniak.ogrodbackend.entity.enums.ReservationStatus.COMPLETED, " +
           "  pl.zochniak.ogrodbackend.entity.enums.ReservationStatus.CANCELLED" +
           ") " +
           "AND r.startTime < :endDate " +
           "AND r.endTime > :startDate")
    List<Reservations> findConflictingReservations(
            @Param("itemId") Long itemId,
            @Param("startDate") LocalDateTime startDate,
            @Param("endDate") LocalDateTime endDate
    );
}
