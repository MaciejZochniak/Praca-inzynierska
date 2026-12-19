package pl.zochniak.ogrodbackend.controller;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import pl.zochniak.ogrodbackend.entity.Item;
import pl.zochniak.ogrodbackend.entity.Reservations;
import pl.zochniak.ogrodbackend.entity.enums.ReservationStatus;
import pl.zochniak.ogrodbackend.repository.AnalyticsRepository;
import pl.zochniak.ogrodbackend.repository.CategoryRepository;
import pl.zochniak.ogrodbackend.repository.ItemRepository;
import pl.zochniak.ogrodbackend.repository.ReservationsRepository;

import java.util.List;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class ItemControllerTest {

    @Mock
    private ItemRepository itemRepository;
    @Mock
    private CategoryRepository categoryRepository;
    @Mock
    private ReservationsRepository reservationsRepository;
    @Mock
    private AnalyticsRepository analyticsRepository;

    @InjectMocks
    private ItemController itemController;

    @Test
    void deleteItem_rejectsWhenActiveReservationsExist() {
        Item item = Item.builder().id(1L).name("Kosiarka").build();
        Reservations active = Reservations.builder().id(10L).status(ReservationStatus.CONFIRMED).build();

        when(itemRepository.findByIdWithLock(1L)).thenReturn(Optional.of(item));
        when(reservationsRepository.findByItemId_Id(1L)).thenReturn(List.of(active));

        IllegalStateException ex = assertThrows(IllegalStateException.class, () -> itemController.deleteItem(1L));
        assertTrue(ex.getMessage().contains("aktywne rezerwacje"));
        verify(analyticsRepository, never()).deleteByItemId_Id(any());
        verify(itemRepository, never()).deleteById(any());
    }

    @Test
    void deleteItem_rejectsWhenHistoricalReservationsExist() {
        Item item = Item.builder().id(1L).name("Kosiarka").build();
        Reservations completed = Reservations.builder().id(10L).status(ReservationStatus.COMPLETED).build();

        when(itemRepository.findByIdWithLock(1L)).thenReturn(Optional.of(item));
        when(reservationsRepository.findByItemId_Id(1L)).thenReturn(List.of(completed));

        IllegalStateException ex = assertThrows(IllegalStateException.class, () -> itemController.deleteItem(1L));
        assertTrue(ex.getMessage().contains("historię rezerwacji"));
        verify(analyticsRepository, never()).deleteByItemId_Id(any());
        verify(itemRepository, never()).deleteById(any());
    }

    @Test
    void deleteItem_deletesItemWhenNoReservationsExist() {
        Item item = Item.builder().id(99L).name("Nowa oferta").build();

        when(itemRepository.findByIdWithLock(99L)).thenReturn(Optional.of(item));
        when(reservationsRepository.findByItemId_Id(99L)).thenReturn(List.of());

        ResponseEntity<Void> res = itemController.deleteItem(99L);

        assertEquals(HttpStatus.NO_CONTENT, res.getStatusCode());
        verify(analyticsRepository).deleteByItemId_Id(99L);
        verify(itemRepository).deleteById(99L);
    }
}
