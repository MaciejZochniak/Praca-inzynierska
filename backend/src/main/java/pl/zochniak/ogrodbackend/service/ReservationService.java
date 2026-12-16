package pl.zochniak.ogrodbackend.service;

import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import pl.zochniak.ogrodbackend.dto.request.ReservationRequest;
import pl.zochniak.ogrodbackend.dto.response.ReservationResponse;
import pl.zochniak.ogrodbackend.entity.*;
import pl.zochniak.ogrodbackend.entity.enums.DeliveryType;
import pl.zochniak.ogrodbackend.entity.enums.PaymentStatus;
import pl.zochniak.ogrodbackend.entity.enums.ReservationStatus;
import pl.zochniak.ogrodbackend.entity.enums.Role;
import pl.zochniak.ogrodbackend.repository.*;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.temporal.ChronoUnit;
import java.util.Comparator;
import java.util.List;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
public class ReservationService {

    private static final BigDecimal DELIVERY_FEE = BigDecimal.valueOf(50);
    private static final List<ReservationStatus> ACTIVE_STATUSES = List.of(
            ReservationStatus.PENDING,
            ReservationStatus.CONFIRMED
    );

    private final ReservationsRepository reservationsRepository;
    private final ItemRepository itemRepository;
    private final UserRepository userRepository;
    private final DeliveryRepository deliveryRepository;
    private final PaymentsRepository paymentsRepository;

    private ReservationResponse mapToResponse(Reservations r) {
        Item item = r.getItemId();
        String clientName = r.getUser() != null
                ? (r.getUser().getFirstName() + " " + r.getUser().getLastName()).trim()
                : (r.getGuestName() != null ? r.getGuestName() : "Klient");
        String clientPhone = r.getUser() != null && r.getUser().getPhoneNumber() != null
                ? r.getUser().getPhoneNumber()
                : r.getGuestPhone();
        String clientEmail = r.getUser() != null
                ? r.getUser().getEmail()
                : r.getGuestEmail();

        String address = "Odbiór osobisty w punkcie";
        DeliveryType delType = DeliveryType.PICKUP;
        if (r.getDelivery() != null) {
            delType = r.getDelivery().getDeliveryType();
            if (delType == DeliveryType.DELIVERY) {
                String street = r.getDelivery().getStreet() != null ? r.getDelivery().getStreet() : "";
                String postal = r.getDelivery().getPostalCode() != null ? r.getDelivery().getPostalCode() : "";
                String city = r.getDelivery().getCity() != null ? r.getDelivery().getCity() : "";
                address = (street + ", " + postal + " " + city).replaceAll("^,\\s*", "").trim();
            }
        }

        User emp = r.getAssignedEmployee();
        String empName = emp != null
                ? ((emp.getFirstName() != null ? emp.getFirstName() : "") + " " + (emp.getLastName() != null ? emp.getLastName() : "")).trim()
                : "Nieprzypisany";

        String categoryName = (item != null && item.getCategory() != null)
                ? item.getCategory().getName()
                : "Inne";

        return ReservationResponse.builder()
                .id(r.getId())
                .reservationId(r.getId())
                .itemId(item != null ? item.getId() : null)
                .itemName(item != null ? item.getName() : "Zamówienie #" + r.getId())
                .categoryName(categoryName)
                .status(r.getStatus())
                .startDate(r.getStartTime())
                .endDate(r.getEndTime())
                .totalPrice(r.getTotalPrice())
                .deliveryType(delType)
                .paymentType(r.getPayment() != null ? r.getPayment().getPaymentType() : null)
                .clientName(clientName)
                .clientPhone(clientPhone)
                .clientEmail(clientEmail)
                .deliveryAddress(address)
                .customerNotes(r.getCustomerNotes())
                .assignedEmployeeId(emp != null ? emp.getId() : null)
                .assignedEmployeeName(empName)
                .build();
    }

    @Transactional(readOnly = true)
    public List<ReservationResponse> getReservationsByUserId(Long userId) {
        return reservationsRepository.findByUserId(userId).stream()
                .map(this::mapToResponse)
                .collect(Collectors.toList());
    }

    @Transactional(readOnly = true)
    public List<ReservationResponse> getEmployeeSchedule(Long employeeId) {
        return reservationsRepository.findScheduleForEmployee(employeeId).stream()
                .map(this::mapToResponse)
                .collect(Collectors.toList());
    }

    @Transactional(readOnly = true)
    public List<ReservationResponse> getAllReservationsForAdmin() {
        return reservationsRepository.findAll().stream()
                .sorted(Comparator.comparing(Reservations::getStartTime, Comparator.nullsLast(Comparator.reverseOrder())))
                .map(this::mapToResponse)
                .collect(Collectors.toList());
    }

    @Transactional(readOnly = true)
    public List<ReservationResponse> getCurrentReservationsForAdmin() {
        return reservationsRepository.findAllCurrentForAdmin().stream()
                .map(this::mapToResponse)
                .collect(Collectors.toList());
    }

    @Transactional(readOnly = true)
    public List<ReservationResponse> getHistoryReservationsForAdmin(LocalDate from, LocalDate to) {
        if (from == null || to == null) {
            throw new IllegalArgumentException("Wymagany jest zakres dat (od i do).");
        }
        if (to.isBefore(from)) {
            throw new IllegalArgumentException("Data końcowa nie może być wcześniejsza niż data początkowa.");
        }
        LocalDateTime fromDateTime = from.atStartOfDay();
        LocalDateTime toDateTime = to.plusDays(1).atStartOfDay().minusNanos(1);
        return reservationsRepository.findHistoryForAdminBetween(fromDateTime, toDateTime).stream()
                .map(this::mapToResponse)
                .collect(Collectors.toList());
    }

    @Transactional(readOnly = true)
    public List<String> getAllEmployeeNames() {
        return userRepository.findByRoleOrderByIdAsc(Role.EMPLOYEE).stream()
                .map(u -> ((u.getFirstName() != null ? u.getFirstName() : "") + " "
                        + (u.getLastName() != null ? u.getLastName() : "")).trim())
                .filter(name -> !name.isEmpty())
                .collect(Collectors.toList());
    }

    @Transactional
    public ReservationResponse updateReservationStatus(Long reservationId, ReservationStatus newStatus) {
        Reservations res = reservationsRepository.findById(reservationId)
                .orElseThrow(() -> new IllegalArgumentException("Nie znaleziono rezerwacji o ID: " + reservationId));
        res.setStatus(newStatus);
        return mapToResponse(reservationsRepository.save(res));
    }

    @Transactional
    public ReservationResponse completeConsultationAndScheduleService(
            Long consultationId,
            BigDecimal agreedPrice,
            String estimatedDuration,
            String details
    ) {
        Reservations consultation = reservationsRepository.findById(consultationId)
                .orElseThrow(() -> new IllegalArgumentException("Nie znaleziono konsultacji o ID: " + consultationId));

        if (consultation.getStatus() == ReservationStatus.COMPLETED || consultation.getStatus() == ReservationStatus.CANCELLED) {
            throw new IllegalStateException("Ta konsultacja została już zamknięta.");
        }

        LocalDateTime now = LocalDateTime.now();

        consultation.setStatus(ReservationStatus.COMPLETED);
        consultation.setEndTime(now);
        String oldNotes = consultation.getCustomerNotes() != null ? consultation.getCustomerNotes() : "";
        consultation.setCustomerNotes(
                (oldNotes + " | Ustalono kwotę: " + agreedPrice + " zł, czas: " + estimatedDuration).trim()
        );
        reservationsRepository.save(consultation);

        String serviceNotes = "REALIZACJA USŁUGI | Szacowany czas: " + estimatedDuration
                + (details != null && !details.isBlank() ? " | Ustalenia: " + details : "")
                + (!oldNotes.isBlank() ? " | (" + oldNotes + ")" : "");

        Reservations serviceTask = Reservations.builder()
                .user(consultation.getUser())
                .assignedEmployee(consultation.getAssignedEmployee())
                .guestName(consultation.getGuestName())
                .guestEmail(consultation.getGuestEmail())
                .guestPhone(consultation.getGuestPhone())
                .itemId(consultation.getItemId())
                .startTime(now)
                .endTime(now.plusHours(8))
                .status(ReservationStatus.CONFIRMED)
                .totalPrice(agreedPrice != null ? agreedPrice : consultation.getTotalPrice())
                .customerNotes(serviceNotes)
                .build();

        Reservations savedTask = reservationsRepository.save(serviceTask);

        if (consultation.getDelivery() != null) {
            Delivery del = Delivery.builder()
                    .reservation(savedTask)
                    .deliveryType(consultation.getDelivery().getDeliveryType() != null
                            ? consultation.getDelivery().getDeliveryType()
                            : DeliveryType.DELIVERY)
                    .street(consultation.getDelivery().getStreet())
                    .city(consultation.getDelivery().getCity())
                    .postalCode(consultation.getDelivery().getPostalCode())
                    .cost(BigDecimal.ZERO)
                    .build();
            savedTask.setDelivery(deliveryRepository.save(del));
        }

        return mapToResponse(savedTask);
    }

    @Transactional(readOnly = true)
    public List<Reservations> getActiveReservationsForItem(Long itemId) {
        return reservationsRepository.findActiveByItemId(itemId);
    }

    @Transactional
    public ReservationResponse createReservation(ReservationRequest request) {
        if (request.getItemId() == null) {
            throw new IllegalArgumentException("Wymagane jest wskazanie pozycji oferty.");
        }
        if (request.getStartDate() == null || request.getEndDate() == null
                || !request.getEndDate().isAfter(request.getStartDate())) {
            throw new IllegalArgumentException("Data zakończenia musi być późniejsza niż data rozpoczęcia.");
        }

        Item item = itemRepository.findByIdWithLock(request.getItemId())
                .orElseThrow(() -> new IllegalArgumentException("Nie znaleziono oferty o ID: " + request.getItemId()));

        if (Boolean.FALSE.equals(item.getIsAvailable())) {
            throw new IllegalArgumentException("Wybrana oferta jest obecnie niedostępna.");
        }

        boolean service = item.isServiceItem();
        if (!service) {
            checkEquipmentStock(item, request.getStartDate(), request.getEndDate());
        }

        User assignedEmployee = assignEmployee(service, request.getStartDate(), request.getEndDate());
        BigDecimal deliveryCost = (!service && request.getDeliveryType() == DeliveryType.DELIVERY)
                ? DELIVERY_FEE
                : BigDecimal.ZERO;
        BigDecimal totalCost = calculateTotalCost(item, request.getStartDate(), request.getEndDate(), deliveryCost);

        User user = resolveCustomer(request);
        String notes = formatNotes(service, request.getCustomerNotes());

        Reservations reservation = Reservations.builder()
                .user(user)
                .assignedEmployee(assignedEmployee)
                .guestName(request.getGuestName())
                .guestEmail(request.getGuestEmail())
                .guestPhone(request.getGuestPhone())
                .itemId(item)
                .startTime(request.getStartDate())
                .endTime(request.getEndDate())
                .status(ReservationStatus.PENDING)
                .totalPrice(totalCost)
                .customerNotes(notes)
                .build();

        Reservations saved = reservationsRepository.save(reservation);
        saveDeliveryAndPayment(saved, request, service, deliveryCost, totalCost);

        ReservationResponse response = mapToResponse(saved);
        response.setMessage(service
                ? "Zgłoszenie konsultacji telefonicznej zostało przyjęte."
                : "Rezerwacja została utworzona.");
        return response;
    }

    private void checkEquipmentStock(Item item, LocalDateTime startDate, LocalDateTime endDate) {
        List<Reservations> conflicts = reservationsRepository.findConflictingReservations(
                item.getId(), startDate, endDate
        );
        int availableQuantity = item.getQuantity() != null ? item.getQuantity() : 1;
        if (conflicts.size() >= availableQuantity) {
            throw new IllegalStateException("Wybrany termin jest już zajęty (brak wolnych sztuk).");
        }
    }

    private User assignEmployee(boolean service, LocalDateTime startDate, LocalDateTime endDate) {
        List<User> employees = userRepository.findByRoleOrderByIdAsc(Role.EMPLOYEE);
        if (employees.isEmpty()) {
            return null;
        }

        if (service) {
            List<User> serviceWorkers = employees.stream()
                    .filter(e -> e.getEmail() == null || !e.getEmail().toLowerCase().contains("sprzet"))
                    .toList();
            if (serviceWorkers.isEmpty()) serviceWorkers = employees;

            for (User candidate : serviceWorkers) {
                if (reservationsRepository.findEmployeeConflicts(candidate.getId(), startDate, endDate).isEmpty()) {
                    return candidate;
                }
            }
            throw new IllegalStateException("Brak wolnego specjalisty o wybranej godzinie. Wybierz inną godzinę lub dzień.");
        }

        List<User> equipmentWorkers = employees.stream()
                .filter(e -> e.getEmail() != null && e.getEmail().toLowerCase().contains("sprzet"))
                .toList();
        if (equipmentWorkers.isEmpty()) equipmentWorkers = employees;

        // Równomierny przydział: wybieramy pracownika sprzętowego z najmniejszą liczbą bieżących zleceń
        return equipmentWorkers.stream()
                .min(Comparator.comparingLong(w ->
                        reservationsRepository.countByAssignedEmployee_IdAndStatusIn(w.getId(), ACTIVE_STATUSES)))
                .orElse(equipmentWorkers.get(0));
    }

    private BigDecimal calculateTotalCost(Item item, LocalDateTime startDate, LocalDateTime endDate, BigDecimal deliveryCost) {
        long days = ChronoUnit.DAYS.between(startDate.toLocalDate(), endDate.toLocalDate()) + 1;
        if (days <= 0) days = 1;
        return item.getPrice().multiply(BigDecimal.valueOf(days)).add(deliveryCost);
    }

    private User resolveCustomer(ReservationRequest request) {
        User user = null;
        if (request.getUserId() != null) {
            user = userRepository.findById(request.getUserId())
                    .orElseThrow(() -> new IllegalArgumentException("Nie znaleziono konta użytkownika."));
        }
        if (user == null && (isBlank(request.getGuestName()) || isBlank(request.getGuestEmail()) || isBlank(request.getGuestPhone()))) {
            throw new IllegalArgumentException("Wymagane są dane kontaktowe.");
        }
        return user;
    }

    private String formatNotes(boolean service, String rawNotes) {
        if (!service) return rawNotes;
        if (rawNotes != null && rawNotes.startsWith("KONSULTACJA")) return rawNotes;
        return "KONSULTACJA TELEFONICZNA" + (rawNotes != null && !rawNotes.isBlank() ? " | " + rawNotes : "");
    }

    private void saveDeliveryAndPayment(
            Reservations saved,
            ReservationRequest request,
            boolean service,
            BigDecimal deliveryCost,
            BigDecimal totalCost
    ) {
        DeliveryType effectiveDeliveryType = request.getDeliveryType() != null
                ? request.getDeliveryType()
                : (service ? DeliveryType.DELIVERY : DeliveryType.PICKUP);

        Delivery delivery = Delivery.builder()
                .reservation(saved)
                .deliveryType(effectiveDeliveryType)
                .street(request.getStreet() != null ? request.getStreet() : "")
                .city(request.getCity() != null ? request.getCity() : "")
                .postalCode(request.getPostalCode() != null ? request.getPostalCode() : "")
                .cost(deliveryCost)
                .build();
        saved.setDelivery(deliveryRepository.save(delivery));

        if (!service && request.getPaymentType() != null) {
            Payments payment = Payments.builder()
                    .reservation(saved)
                    .paymentType(request.getPaymentType())
                    .amount(totalCost)
                    .status(PaymentStatus.PENDING)
                    .build();
            saved.setPayment(paymentsRepository.save(payment));
        }
    }

    private boolean isBlank(String s) {
        return s == null || s.isBlank();
    }
}
