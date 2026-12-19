package pl.zochniak.ogrodbackend.controller;

import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;
import pl.zochniak.ogrodbackend.dto.request.ItemRequest;
import pl.zochniak.ogrodbackend.entity.Category;
import pl.zochniak.ogrodbackend.entity.Item;
import pl.zochniak.ogrodbackend.entity.Reservations;
import pl.zochniak.ogrodbackend.entity.enums.ReservationStatus;
import pl.zochniak.ogrodbackend.exception.FieldValidationException;
import pl.zochniak.ogrodbackend.repository.AnalyticsRepository;
import pl.zochniak.ogrodbackend.repository.CategoryRepository;
import pl.zochniak.ogrodbackend.repository.ItemRepository;
import pl.zochniak.ogrodbackend.repository.ReservationsRepository;
import pl.zochniak.ogrodbackend.validation.ValidationUtils;

import java.util.List;

@RestController
@RequestMapping("/api/items")
@RequiredArgsConstructor
public class ItemController {

    private final ItemRepository itemRepository;
    private final CategoryRepository categoryRepository;
    private final ReservationsRepository reservationsRepository;
    private final AnalyticsRepository analyticsRepository;

    @GetMapping
    public List<Item> getAllItems() {
        return itemRepository.findAll();
    }

    @GetMapping("/categories")
    public List<Category> getAllCategories() {
        return categoryRepository.findAll();
    }

    @GetMapping("/{id}")
    public ResponseEntity<Item> getItemById(@PathVariable Long id) {
        return itemRepository.findById(id)
                .map(ResponseEntity::ok)
                .orElse(ResponseEntity.notFound().build());
    }

    private Category resolveOrCreateCategory(Long categoryId, String newCategoryName, boolean isService) {
        if (newCategoryName != null && !newCategoryName.trim().isEmpty()) {
            Category newCategory = Category.builder()
                    .name(newCategoryName.trim())
                    .description(isService ? "Kategoria usług ogrodniczych" : "Kategoria sprzętu ogrodniczego")
                    .build();
            return categoryRepository.save(newCategory);
        }

        if (categoryId != null) {
            return categoryRepository.findById(categoryId)
                    .orElseThrow(() -> new IllegalArgumentException("Nie znaleziono wybranej kategorii."));
        }
        throw new IllegalArgumentException("Wybierz kategorię lub wpisz nazwę nowej kategorii.");
    }

    private boolean isServiceCategory(Category category) {
        if (category == null) return false;
        String desc = category.getDescription() != null ? category.getDescription().toLowerCase() : "";
        long id = category.getId() != null ? category.getId() : 0L;
        return desc.contains("usług") || (id >= 10 && id < 50);
    }

    @PostMapping
    @Transactional
    public ResponseEntity<Item> createItem(@Valid @RequestBody ItemRequest request) {
        if (!ValidationUtils.isValidImageUrl(request.getImageUrl())) {
            throw new FieldValidationException("imageUrl", "Nieprawidłowy adres zdjęcia");
        }
        boolean isService = "SERVICE".equalsIgnoreCase(request.getItemType());
        Category category = resolveOrCreateCategory(request.getCategoryId(), request.getNewCategoryName(), isService);

        if (!isService && (request.getNewCategoryName() == null || request.getNewCategoryName().isBlank())) {
            isService = isServiceCategory(category);
        }

        String name = request.getName().trim();
        if (isService && !name.toLowerCase().startsWith("usługa:")) {
            name = "Usługa: " + name;
        }

        String brand = request.getBrand() != null && !request.getBrand().isBlank()
                ? request.getBrand().trim()
                : null;
        String description = request.getDescription() != null ? request.getDescription().trim() : "";
        int quantity = request.getQuantity() != null ? request.getQuantity() : 1;
        String imageUrl = request.getImageUrl() != null && !request.getImageUrl().isBlank()
                ? request.getImageUrl().trim()
                : "/images/kosiarka.jpg";

        Item item = Item.builder()
                .category(category)
                .name(name)
                .brand(brand)
                .description(description)
                .price(request.getPrice())
                .quantity(quantity)
                .isAvailable(request.getIsAvailable() != null ? request.getIsAvailable() : true)
                .imageUrl(imageUrl)
                .build();

        return ResponseEntity.status(HttpStatus.CREATED).body(itemRepository.save(item));
    }

    @PutMapping("/{id}")
    @Transactional
    public ResponseEntity<Item> updateItem(@PathVariable Long id, @Valid @RequestBody ItemRequest request) {
        if (!ValidationUtils.isValidImageUrl(request.getImageUrl())) {
            throw new FieldValidationException("imageUrl", "Nieprawidłowy adres zdjęcia");
        }
        Item item = itemRepository.findById(id)
                .orElseThrow(() -> new IllegalArgumentException("Nie znaleziono oferty o ID: " + id));

        boolean isService = "SERVICE".equalsIgnoreCase(request.getItemType()) || item.isServiceItem();

        if ((request.getNewCategoryName() != null && !request.getNewCategoryName().isBlank())
                || request.getCategoryId() != null) {
            Category category = resolveOrCreateCategory(request.getCategoryId(), request.getNewCategoryName(), isService);
            item.setCategory(category);
        }

        String name = request.getName().trim();
        if (isService && !name.toLowerCase().startsWith("usługa:")) {
            name = "Usługa: " + name;
        }
        item.setName(name);

        if (request.getBrand() != null) {
            item.setBrand(request.getBrand().isBlank() ? null : request.getBrand().trim());
        }
        if (request.getDescription() != null) {
            item.setDescription(request.getDescription().trim());
        }
        item.setPrice(request.getPrice());
        if (request.getQuantity() != null) {
            item.setQuantity(request.getQuantity());
        }
        if (request.getIsAvailable() != null) {
            item.setIsAvailable(request.getIsAvailable());
        }
        if (request.getImageUrl() != null && !request.getImageUrl().isBlank()) {
            item.setImageUrl(request.getImageUrl().trim());
        }

        return ResponseEntity.ok(itemRepository.save(item));
    }

    @DeleteMapping("/{id}")
    @Transactional
    public ResponseEntity<Void> deleteItem(@PathVariable Long id) {
        itemRepository.findByIdWithLock(id)
                .orElseThrow(() -> new IllegalArgumentException("Nie znaleziono oferty o ID: " + id));

        List<Reservations> related = reservationsRepository.findByItemId_Id(id);
        long activeCount = related.stream()
                .filter(r -> r.getStatus() == ReservationStatus.PENDING
                        || r.getStatus() == ReservationStatus.CONFIRMED)
                .count();
        if (activeCount > 0) {
            throw new IllegalStateException(
                    "Nie można usunąć oferty, ponieważ posiada aktywne rezerwacje (" + activeCount + "). Najpierw je anuluj lub zakończ."
            );
        }
        if (!related.isEmpty()) {
            throw new IllegalStateException(
                    "Nie można usunąć oferty, ponieważ posiada historię rezerwacji (" + related.size() + ") oraz powiązaną analitykę."
            );
        }

        analyticsRepository.deleteByItemId_Id(id);
        itemRepository.deleteById(id);
        return ResponseEntity.noContent().build();
    }
}
