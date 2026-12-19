package pl.zochniak.ogrodbackend.controller;

import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import pl.zochniak.ogrodbackend.config.AuthInterceptor;
import pl.zochniak.ogrodbackend.config.TokenService;
import pl.zochniak.ogrodbackend.dto.request.ConfirmConsultationRequest;
import pl.zochniak.ogrodbackend.dto.request.ReservationRequest;
import pl.zochniak.ogrodbackend.dto.response.ReservationResponse;
import pl.zochniak.ogrodbackend.entity.enums.ReservationStatus;
import pl.zochniak.ogrodbackend.entity.enums.Role;
import pl.zochniak.ogrodbackend.service.ReservationService;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;

@RestController
@RequestMapping("/api/reservations")
@RequiredArgsConstructor
public class ReservationController {

    private final ReservationService reservationService;

    @PostMapping
    public ResponseEntity<ReservationResponse> createReservation(
            @Valid @RequestBody ReservationRequest request,
            HttpServletRequest httpRequest
    ) {
        if (request.getUserId() != null) {
            TokenService.TokenPayload auth = (TokenService.TokenPayload) httpRequest.getAttribute(AuthInterceptor.ATTR_AUTH_USER);
            if (auth == null) {
                return ResponseEntity.status(HttpStatus.UNAUTHORIZED)
                        .body(ReservationResponse.builder()
                                .message("Sesja wygasła, zaloguj się ponownie")
                                .build());
            }
            if (!auth.userId().equals(request.getUserId()) && auth.role() != Role.ADMIN) {
                throw new SecurityException("Nie można utworzyć rezerwacji w imieniu innego użytkownika");
            }
        }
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
            @Valid @RequestBody ConfirmConsultationRequest request
    ) {
        BigDecimal agreedPrice = request.getAgreedPrice() != null ? request.getAgreedPrice() : BigDecimal.ZERO;
        String estimatedDuration = request.getEstimatedDuration() != null && !request.getEstimatedDuration().isBlank()
                ? request.getEstimatedDuration().trim()
                : "1 dzień";
        String details = request.getDetails() != null ? request.getDetails().trim() : "";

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
