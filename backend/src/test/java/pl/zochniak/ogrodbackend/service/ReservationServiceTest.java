package pl.zochniak.ogrodbackend.service;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import pl.zochniak.ogrodbackend.dto.request.ReservationRequest;
import pl.zochniak.ogrodbackend.dto.response.ReservationResponse;
import pl.zochniak.ogrodbackend.entity.*;
import pl.zochniak.ogrodbackend.entity.enums.*;
import pl.zochniak.ogrodbackend.exception.FieldValidationException;
import pl.zochniak.ogrodbackend.repository.*;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.*;
import java.util.concurrent.*;
import java.util.concurrent.atomic.AtomicInteger;
import java.util.concurrent.atomic.AtomicLong;
import java.util.concurrent.locks.ReentrantLock;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class ReservationServiceTest {

    @Mock
    private ReservationsRepository reservationsRepository;
    @Mock
    private ItemRepository itemRepository;
    @Mock
    private UserRepository userRepository;
    @Mock
    private DeliveryRepository deliveryRepository;
    @Mock
    private PaymentsRepository paymentsRepository;

    @InjectMocks
    private ReservationService reservationService;

    private Item equipmentItem(Long id, BigDecimal price, int qty) {
        return Item.builder()
                .id(id)
                .category(Category.builder().id(1L).name("Kosiarki").description("Maszyny ogrodowe").build())
                .name("Kosiarka spalinowa z napędem")
                .price(price)
                .quantity(qty)
                .isAvailable(true)
                .build();
    }

    private Item serviceItem(Long id, BigDecimal price) {
        return Item.builder()
                .id(id)
                .category(Category.builder().id(10L).name("Usługi").description("Usługi ogrodnicze").build())
                .name("Usługa: Wertykulacja i aeracja trawnika")
                .price(price)
                .quantity(3)
                .isAvailable(true)
                .build();
    }

    private ReservationRequest validGuestEquipmentRequest(Long itemId, LocalDate start, LocalDate end, DeliveryType delivery) {
        return ReservationRequest.builder()
                .itemId(itemId)
                .startDate(start.atTime(8, 0))
                .endDate(end.atTime(18, 0))
                .guestName("Jan Kowalski")
                .guestEmail("jan.kowalski@example.com")
                .guestPhone("600700800")
                .deliveryType(delivery)
                .street("Ogrodowa 12")
                .city("Warszawa")
                .postalCode("00-001")
                .paymentType(PaymentType.BLIK)
                .build();
    }

    private void stubSaveEcho() {
        AtomicLong seq = new AtomicLong(1);
        when(reservationsRepository.save(any(Reservations.class))).thenAnswer(inv -> {
            Reservations r = inv.getArgument(0);
            if (r.getId() == null) r.setId(seq.getAndIncrement());
            return r;
        });
        when(deliveryRepository.save(any(Delivery.class))).thenAnswer(inv -> inv.getArgument(0));
        when(paymentsRepository.save(any(Payments.class))).thenAnswer(inv -> inv.getArgument(0));
    }

    @Test
    void createEquipmentReservation_calculatesMultiDayCostWithDelivery() {
        Item mower = equipmentItem(1L, new BigDecimal("100.00"), 2);
        User worker = User.builder().id(2L).email("pracownik.sprzet@test.pl").firstName("Karolina").lastName("Test").role(Role.EMPLOYEE).build();
        LocalDate start = LocalDate.now().plusDays(2);
        LocalDate end = start.plusDays(2);

        when(itemRepository.findByIdWithLock(1L)).thenReturn(Optional.of(mower));
        when(reservationsRepository.findConflictingReservations(eq(1L), any(), any())).thenReturn(List.of());
        when(userRepository.findByRoleOrderByIdAsc(Role.EMPLOYEE)).thenReturn(List.of(worker));
        stubSaveEcho();

        ReservationResponse res = reservationService.createReservation(
                validGuestEquipmentRequest(1L, start, end, DeliveryType.DELIVERY)
        );

        assertEquals(0, new BigDecimal("350.00").compareTo(res.getTotalPrice()));
        assertEquals(ReservationStatus.PENDING, res.getStatus());
        assertEquals(DeliveryType.DELIVERY, res.getDeliveryType());
        assertEquals(PaymentType.BLIK, res.getPaymentType());
        verify(itemRepository).findByIdWithLock(1L);
        verify(paymentsRepository).save(any(Payments.class));
    }

    @Test
    void createEquipmentReservation_pickupHasZeroDeliveryFee() {
        Item mower = equipmentItem(1L, new BigDecimal("100.00"), 2);
        LocalDate start = LocalDate.now().plusDays(1);

        when(itemRepository.findByIdWithLock(1L)).thenReturn(Optional.of(mower));
        when(reservationsRepository.findConflictingReservations(eq(1L), any(), any())).thenReturn(List.of());
        when(userRepository.findByRoleOrderByIdAsc(Role.EMPLOYEE)).thenReturn(List.of());
        stubSaveEcho();

        ReservationRequest req = validGuestEquipmentRequest(1L, start, start, DeliveryType.PICKUP);
        req.setStreet(null);
        req.setCity(null);
        req.setPostalCode(null);

        ReservationResponse res = reservationService.createReservation(req);

        assertEquals(0, new BigDecimal("100.00").compareTo(res.getTotalPrice()));
        assertEquals(DeliveryType.PICKUP, res.getDeliveryType());
    }

    @Test
    void createEquipmentReservation_assignsLessBusyEquipmentWorker() {
        Item mower = equipmentItem(1L, new BigDecimal("100.00"), 3);
        User busy = User.builder().id(2L).email("pracownik.sprzet1@test.pl").firstName("A").lastName("Busy").role(Role.EMPLOYEE).build();
        User free = User.builder().id(41L).email("pracownik.sprzet2@test.pl").firstName("B").lastName("Free").role(Role.EMPLOYEE).build();
        LocalDate day = LocalDate.now().plusDays(3);

        when(itemRepository.findByIdWithLock(1L)).thenReturn(Optional.of(mower));
        when(reservationsRepository.findConflictingReservations(eq(1L), any(), any())).thenReturn(List.of());
        when(userRepository.findByRoleOrderByIdAsc(Role.EMPLOYEE)).thenReturn(List.of(busy, free));
        when(reservationsRepository.countByAssignedEmployee_IdAndStatusIn(eq(2L), any())).thenReturn(5L);
        when(reservationsRepository.countByAssignedEmployee_IdAndStatusIn(eq(41L), any())).thenReturn(1L);
        stubSaveEcho();

        ReservationResponse res = reservationService.createReservation(
                validGuestEquipmentRequest(1L, day, day, DeliveryType.PICKUP)
        );

        assertEquals(41L, res.getAssignedEmployeeId());
    }

    @Test
    void createEquipmentReservation_throwsConflictWhenStockFull() {
        Item mower = equipmentItem(1L, new BigDecimal("100.00"), 1);
        LocalDate day = LocalDate.now().plusDays(2);
        Reservations existing = Reservations.builder().id(99L).itemId(mower).status(ReservationStatus.CONFIRMED).build();

        when(itemRepository.findByIdWithLock(1L)).thenReturn(Optional.of(mower));
        when(reservationsRepository.findConflictingReservations(eq(1L), any(), any())).thenReturn(List.of(existing));

        assertThrows(IllegalStateException.class, () ->
                reservationService.createReservation(validGuestEquipmentRequest(1L, day, day, DeliveryType.PICKUP)));
        verify(reservationsRepository, never()).save(any());
    }

    @Test
    void createReservation_rejectsUnavailableItem() {
        Item item = equipmentItem(1L, new BigDecimal("100.00"), 3);
        item.setIsAvailable(false);
        LocalDate day = LocalDate.now().plusDays(2);

        when(itemRepository.findByIdWithLock(1L)).thenReturn(Optional.of(item));

        IllegalArgumentException ex = assertThrows(IllegalArgumentException.class, () ->
                reservationService.createReservation(validGuestEquipmentRequest(1L, day, day, DeliveryType.PICKUP)));
        assertTrue(ex.getMessage().toLowerCase().contains("niedostępna"));
    }

    @Test
    void createReservation_validatesNullItemIdAndInvalidDatesAndGuestContact() {
        ReservationRequest nullItem = ReservationRequest.builder().build();
        assertThrows(FieldValidationException.class, () -> reservationService.createReservation(nullItem));

        Item mower = equipmentItem(1L, new BigDecimal("100.00"), 3);
        when(itemRepository.findByIdWithLock(1L)).thenReturn(Optional.of(mower));

        ReservationRequest invalid = ReservationRequest.builder()
                .itemId(1L)
                .startDate(LocalDate.now().minusDays(1).atTime(8, 0))
                .endDate(LocalDate.now().minusDays(1).atTime(8, 0))
                .deliveryType(DeliveryType.DELIVERY)
                .build();

        FieldValidationException ex = assertThrows(FieldValidationException.class,
                () -> reservationService.createReservation(invalid));
        assertTrue(ex.getFieldErrors().containsKey("startDate"));
        assertTrue(ex.getFieldErrors().containsKey("endDate"));
        assertTrue(ex.getFieldErrors().containsKey("guestName"));
        assertTrue(ex.getFieldErrors().containsKey("guestEmail"));
        assertTrue(ex.getFieldErrors().containsKey("guestPhone"));
        assertTrue(ex.getFieldErrors().containsKey("street"));
        assertTrue(ex.getFieldErrors().containsKey("city"));
        assertTrue(ex.getFieldErrors().containsKey("postalCode"));
    }

    @Test
    void createServiceReservation_addsConsultationPrefixSkipsPaymentAndLocksEmployees() {
        Item srv = serviceItem(11L, new BigDecimal("350.00"));
        User specialist = User.builder().id(3L).email("pracownik.uslugi1@test.pl").firstName("Michał").lastName("Ogrodnik").role(Role.EMPLOYEE).build();
        LocalDate day = LocalDate.now().plusDays(4);

        when(itemRepository.findByIdWithLock(11L)).thenReturn(Optional.of(srv));
        when(userRepository.findByRoleOrderByIdAscWithLock(Role.EMPLOYEE)).thenReturn(List.of(specialist));
        when(reservationsRepository.findEmployeeConflicts(eq(3L), any(), any())).thenReturn(List.of());
        when(reservationsRepository.save(any(Reservations.class))).thenAnswer(inv -> {
            Reservations r = inv.getArgument(0);
            r.setId(50L);
            return r;
        });
        when(deliveryRepository.save(any(Delivery.class))).thenAnswer(inv -> inv.getArgument(0));

        ReservationRequest req = ReservationRequest.builder()
                .itemId(11L)
                .startDate(day.atTime(10, 0))
                .endDate(day.atTime(10, 30))
                .guestName("Anna Nowak")
                .guestEmail("anna@example.com")
                .guestPhone("500600700")
                .street("Zielona 5")
                .city("Kraków")
                .postalCode("30-001")
                .customerNotes("Działka 400 m2")
                .paymentType(PaymentType.BLIK)
                .build();

        ReservationResponse res = reservationService.createReservation(req);

        assertTrue(res.getCustomerNotes().startsWith("KONSULTACJA TELEFONICZNA"));
        assertEquals(3L, res.getAssignedEmployeeId());
        verify(userRepository).findByRoleOrderByIdAscWithLock(Role.EMPLOYEE);
        verify(userRepository, never()).findByRoleOrderByIdAsc(Role.EMPLOYEE);
        verify(paymentsRepository, never()).save(any());
    }

    @Test
    void concurrentEquipmentBooking_lastUnit_allowsOnlyOneWinner() throws Exception {
        Item mower = equipmentItem(1L, new BigDecimal("100.00"), 1);
        LocalDate day = LocalDate.now().plusDays(5);
        ReentrantLock itemLock = new ReentrantLock();
        List<Reservations> store = Collections.synchronizedList(new ArrayList<>());
        AtomicLong idGen = new AtomicLong(1);

        when(itemRepository.findByIdWithLock(1L)).thenAnswer(inv -> {
            itemLock.lock();
            return Optional.of(mower);
        });
        when(reservationsRepository.findConflictingReservations(eq(1L), any(), any())).thenAnswer(inv -> {
            LocalDateTime s = inv.getArgument(1);
            LocalDateTime e = inv.getArgument(2);
            return store.stream()
                    .filter(r -> r.getStartTime().isBefore(e) && r.getEndTime().isAfter(s))
                    .toList();
        });
        when(userRepository.findByRoleOrderByIdAsc(Role.EMPLOYEE)).thenReturn(List.of());
        when(reservationsRepository.save(any(Reservations.class))).thenAnswer(inv -> {
            Reservations r = inv.getArgument(0);
            r.setId(idGen.getAndIncrement());
            store.add(r);
            return r;
        });
        when(deliveryRepository.save(any(Delivery.class))).thenAnswer(inv -> inv.getArgument(0));
        when(paymentsRepository.save(any(Payments.class))).thenAnswer(inv -> inv.getArgument(0));

        CountDownLatch startGate = new CountDownLatch(1);
        AtomicInteger successes = new AtomicInteger();
        AtomicInteger conflicts = new AtomicInteger();

        ExecutorService pool = Executors.newFixedThreadPool(2);
        try {
            List<Future<?>> futures = List.of(
                    pool.submit(() -> runLocked(() -> {
                        startGate.await();
                        reservationService.createReservation(validGuestEquipmentRequest(1L, day, day, DeliveryType.PICKUP));
                    }, itemLock, successes, conflicts)),
                    pool.submit(() -> runLocked(() -> {
                        startGate.await();
                        reservationService.createReservation(validGuestEquipmentRequest(1L, day, day, DeliveryType.PICKUP));
                    }, itemLock, successes, conflicts))
            );
            startGate.countDown();
            for (Future<?> f : futures) f.get(5, TimeUnit.SECONDS);
        } finally {
            pool.shutdownNow();
        }

        assertEquals(1, successes.get(), "Dokładnie jeden klient powinien zarezerwować ostatnią sztukę");
        assertEquals(1, conflicts.get(), "Drugi równoczesny klient powinien dostać konflikt");
        assertEquals(1, store.size());
    }
    // Dwóch klientów zamawia różne usługi w tym samym momencie przy jednym wolnym pracowniku
    @Test
    void concurrentDifferentServiceBookings_sameSlot_singleEmployee_allowsOnlyOneWinner() throws Exception {
        Item s1 = serviceItem(10L, new BigDecimal("250.00"));
        Item s2 = serviceItem(11L, new BigDecimal("350.00"));
        User onlySpecialist = User.builder().id(3L).email("pracownik.uslugi1@test.pl").firstName("Jan").lastName("Pro").role(Role.EMPLOYEE).build();
        LocalDate day = LocalDate.now().plusDays(6);
        ReentrantLock employeeTableLock = new ReentrantLock();
        List<Reservations> store = Collections.synchronizedList(new ArrayList<>());
        AtomicLong idGen = new AtomicLong(1);

        when(itemRepository.findByIdWithLock(10L)).thenReturn(Optional.of(s1));
        when(itemRepository.findByIdWithLock(11L)).thenReturn(Optional.of(s2));
        when(userRepository.findByRoleOrderByIdAscWithLock(Role.EMPLOYEE)).thenAnswer(inv -> {
            employeeTableLock.lock();
            return List.of(onlySpecialist);
        });
        when(reservationsRepository.findEmployeeConflicts(eq(3L), any(), any())).thenAnswer(inv -> {
            LocalDateTime s = inv.getArgument(1);
            LocalDateTime e = inv.getArgument(2);
            return store.stream()
                    .filter(r -> r.getAssignedEmployee() != null && r.getAssignedEmployee().getId().equals(3L))
                    .filter(r -> r.getStartTime().isBefore(e) && r.getEndTime().isAfter(s))
                    .toList();
        });
        when(reservationsRepository.save(any(Reservations.class))).thenAnswer(inv -> {
            Reservations r = inv.getArgument(0);
            r.setId(idGen.getAndIncrement());
            store.add(r);
            return r;
        });
        when(deliveryRepository.save(any(Delivery.class))).thenAnswer(inv -> inv.getArgument(0));

        CountDownLatch startGate = new CountDownLatch(1);
        AtomicInteger successes = new AtomicInteger();
        AtomicInteger conflicts = new AtomicInteger();

        ExecutorService pool = Executors.newFixedThreadPool(2);
        try {
            ReservationRequest r1 = ReservationRequest.builder()
                    .itemId(10L).startDate(day.atTime(10, 0)).endDate(day.atTime(10, 30))
                    .guestName("Klient Jeden").guestEmail("k1@example.com").guestPhone("501100200")
                    .street("Polna 1").city("Warszawa").postalCode("00-001").build();
            ReservationRequest r2 = ReservationRequest.builder()
                    .itemId(11L).startDate(day.atTime(10, 0)).endDate(day.atTime(10, 30))
                    .guestName("Klient Dwa").guestEmail("k2@example.com").guestPhone("501100201")
                    .street("Polna 2").city("Warszawa").postalCode("00-001").build();

            List<Future<?>> futures = List.of(
                    pool.submit(() -> runLocked(() -> {
                        startGate.await();
                        reservationService.createReservation(r1);
                    }, employeeTableLock, successes, conflicts)),
                    pool.submit(() -> runLocked(() -> {
                        startGate.await();
                        reservationService.createReservation(r2);
                    }, employeeTableLock, successes, conflicts))
            );
            startGate.countDown();
            for (Future<?> f : futures) f.get(5, TimeUnit.SECONDS);
        } finally {
            pool.shutdownNow();
        }

        assertEquals(1, successes.get(), "Dokładnie jedna usługa powinna zostać przypisana pracownikowi");
        assertEquals(1, conflicts.get(), "Druga usługa powinna zostać odrzucona (brak wolnego specjalisty)");
        assertEquals(1, store.size());
    }

    @Test
    void completeConsultation_usesLockAndRejectsAlreadyClosed() {
        Reservations closed = Reservations.builder()
                .id(77L)
                .status(ReservationStatus.COMPLETED)
                .itemId(serviceItem(11L, new BigDecimal("350.00")))
                .build();

        when(reservationsRepository.findByIdWithLock(77L)).thenReturn(Optional.of(closed));

        assertThrows(IllegalStateException.class, () ->
                reservationService.completeConsultationAndScheduleService(
                        77L, new BigDecimal("500.00"), "1 dzień", "Ustalenia"
                ));
        verify(reservationsRepository).findByIdWithLock(77L);
        verify(reservationsRepository, never()).save(any());
    }

    @Test
    void completeConsultation_rejectsNullOrZeroAgreedPrice() {
        assertThrows(FieldValidationException.class, () ->
                reservationService.completeConsultationAndScheduleService(
                        77L, null, "1 dzień", "Ustalenia"
                ));
        assertThrows(FieldValidationException.class, () ->
                reservationService.completeConsultationAndScheduleService(
                        77L, BigDecimal.ZERO, "1 dzień", "Ustalenia"
                ));
        verify(reservationsRepository, never()).findByIdWithLock(any());
    }

    @Test
    void updateReservationStatus_reactivatingCancelledEquipmentChecksStock() {
        Item mower = equipmentItem(1L, new BigDecimal("100.00"), 1);
        LocalDateTime start = LocalDate.now().plusDays(3).atTime(8, 0);
        LocalDateTime end = LocalDate.now().plusDays(4).atTime(18, 0);
        Reservations cancelled = Reservations.builder()
                .id(10L)
                .itemId(mower)
                .startTime(start)
                .endTime(end)
                .status(ReservationStatus.CANCELLED)
                .build();
        Reservations activeOther = Reservations.builder()
                .id(11L)
                .itemId(mower)
                .startTime(start)
                .endTime(end)
                .status(ReservationStatus.CONFIRMED)
                .build();

        when(reservationsRepository.findByIdWithLock(10L)).thenReturn(Optional.of(cancelled));
        when(itemRepository.findByIdWithLock(1L)).thenReturn(Optional.of(mower));
        when(reservationsRepository.findConflictingReservations(1L, start, end)).thenReturn(List.of(activeOther));

        assertThrows(IllegalStateException.class, () ->
                reservationService.updateReservationStatus(10L, ReservationStatus.CONFIRMED));
        verify(reservationsRepository, never()).save(any());
    }

    @FunctionalInterface
    private interface ThrowingRunnable {
        void run() throws Exception;
    }

    private void runLocked(ThrowingRunnable task, ReentrantLock lock, AtomicInteger successes, AtomicInteger conflicts) {
        try {
            task.run();
            successes.incrementAndGet();
        } catch (IllegalStateException e) {
            conflicts.incrementAndGet();
        } catch (Exception e) {
            throw new RuntimeException(e);
        } finally {
            if (lock.isHeldByCurrentThread()) {
                lock.unlock();
            }
        }
    }
}
