package pl.zochniak.ogrodbackend.controller;

import lombok.RequiredArgsConstructor;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import pl.zochniak.ogrodbackend.dto.request.ReservationRequest;
import pl.zochniak.ogrodbackend.dto.response.ReservationResponse;
import pl.zochniak.ogrodbackend.entity.enums.ReservationStatus;
import pl.zochniak.ogrodbackend.service.ReservationService;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/reservations")
@RequiredArgsConstructor
@CrossOrigin(origins = "*")
public class ReservationController {

    private final ReservationService reservationService;

    @PostMapping
    public ResponseEntity<ReservationResponse> createReservation(@RequestBody ReservationRequest request) {
        ReservationResponse response = reservationService.createReservation(request);
        return ResponseEntity.status(HttpStatus.CREATED).body(response);
    }

    @GetMapping("/all")
    public ResponseEntity<List<ReservationResponse>> getAllReservationsForAdmin() {
        return ResponseEntity.ok(reservationService.getAllReservationsForAdmin());
    }

    @GetMapping("/admin/current")
    public ResponseEntity<List<ReservationResponse>> getCurrentReservationsForAdmin() {
        return ResponseEntity.ok(reservationService.getCurrentReservationsForAdmin());
    }

    @GetMapping("/admin/history")
    public ResponseEntity<List<ReservationResponse>> getHistoryReservationsForAdmin(
            @RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate from,
            @RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate to
    ) {
        return ResponseEntity.ok(reservationService.getHistoryReservationsForAdmin(from, to));
    }

    @GetMapping("/employees")
    public ResponseEntity<List<String>> getAllEmployeeNames() {
        return ResponseEntity.ok(reservationService.getAllEmployeeNames());
    }

    @GetMapping("/user/{userId}")
    public ResponseEntity<List<ReservationResponse>> getUserReservations(@PathVariable Long userId) {
        return ResponseEntity.ok(reservationService.getReservationsByUserId(userId));
    }

    @GetMapping("/schedule/{employeeId}")
    public ResponseEntity<List<ReservationResponse>> getEmployeeSchedule(@PathVariable Long employeeId) {
        return ResponseEntity.ok(reservationService.getEmployeeSchedule(employeeId));
    }

    @PatchMapping("/{reservationId}/status")
    public ResponseEntity<ReservationResponse> updateStatus(
            @PathVariable Long reservationId,
            @RequestParam ReservationStatus status
    ) {
        return ResponseEntity.ok(reservationService.updateReservationStatus(reservationId, status));
    }

    @PostMapping("/{consultationId}/confirm-consultation")
    public ResponseEntity<ReservationResponse> confirmConsultation(
            @PathVariable Long consultationId,
            @RequestBody Map<String, Object> body
    ) {
        BigDecimal agreedPrice = body.get("agreedPrice") != null
                ? new BigDecimal(body.get("agreedPrice").toString())
                : BigDecimal.ZERO;
        String estimatedDuration = body.get("estimatedDuration") != null
                ? body.get("estimatedDuration").toString()
                : "1 dzień";
        String details = body.get("details") != null
                ? body.get("details").toString()
                : "";

        return ResponseEntity.ok(
                reservationService.completeConsultationAndScheduleService(
                        consultationId, agreedPrice, estimatedDuration, details
                )
        );
    }

    @GetMapping("/item/{itemId}")
    public ResponseEntity<List<ReservationResponse>> getItemAvailability(@PathVariable Long itemId) {
        List<ReservationResponse> busySlots = reservationService.getActiveReservationsForItem(itemId)
                .stream()
                .map(r -> ReservationResponse.builder()
                        .reservationId(r.getId())
                        .startDate(r.getStartTime())
                        .endDate(r.getEndTime())
                        .status(r.getStatus())
                        .build())
                .toList();
        return ResponseEntity.ok(busySlots);
    }
}