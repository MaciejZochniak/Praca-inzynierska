package pl.zochniak.ogrodbackend.repository;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;
import pl.zochniak.ogrodbackend.entity.Reservations;
import pl.zochniak.ogrodbackend.entity.enums.ReservationStatus;

import java.time.LocalDateTime;
import java.util.List;

@Repository
public interface ReservationsRepository extends JpaRepository<Reservations, Long> {

    List<Reservations> findByUserId(Long userId);

    List<Reservations> findByStatus(ReservationStatus status);

    List<Reservations> findByItemId_Id(Long itemId);

    @Query("SELECT r FROM Reservations r " +
           "WHERE r.assignedEmployee.id = :employeeId " +
           "ORDER BY r.startTime DESC")
    List<Reservations> findScheduleForEmployee(@Param("employeeId") Long employeeId);

    @Query("SELECT r FROM Reservations r " +
           "WHERE r.assignedEmployee.id = :employeeId " +
           "AND r.status <> pl.zochniak.ogrodbackend.entity.enums.ReservationStatus.CANCELLED " +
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
           "  pl.zochniak.ogrodbackend.entity.enums.ReservationStatus.CANCELLED, " +
           "  pl.zochniak.ogrodbackend.entity.enums.ReservationStatus.CONFIRMED" +
           ") " +
           "AND ((r.startTime >= :from AND r.startTime <= :to) " +
           "  OR (r.endTime >= :from AND r.endTime <= :to)) " +
           "ORDER BY r.startTime DESC")
    List<Reservations> findHistoryForAdminBetween(
            @Param("from") LocalDateTime from,
            @Param("to") LocalDateTime to
    );

    @Query("SELECT r FROM Reservations r " +
           "WHERE r.itemId.id = :itemId " +
           "AND r.status <> pl.zochniak.ogrodbackend.entity.enums.ReservationStatus.CANCELLED")
    List<Reservations> findActiveByItemId(@Param("itemId") Long itemId);

    @Query("SELECT r FROM Reservations r " +
           "WHERE r.itemId.id = :itemId " +
           "AND r.status <> pl.zochniak.ogrodbackend.entity.enums.ReservationStatus.CANCELLED " +
           "AND r.startTime < :endDate " +
           "AND r.endTime > :startDate")
    List<Reservations> findConflictingReservations(
            @Param("itemId") Long itemId,
            @Param("startDate") LocalDateTime startDate,
            @Param("endDate") LocalDateTime endDate
    );
}