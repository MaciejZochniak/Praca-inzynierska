package pl.zochniak.ogrodbackend.dto.request;

import jakarta.validation.constraints.DecimalMax;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import lombok.Data;

import java.math.BigDecimal;

@Data
public class ItemRequest {

    private String itemType;

    private Long categoryId;

    @Size(max = 100, message = "Nazwa kategorii jest za długa")
    private String newCategoryName;

    @NotBlank(message = "Wpisz nazwę oferty")
    @Size(min = 2, max = 140, message = "Nieprawidłowa długość nazwy oferty")
    private String name;

    @Size(max = 100, message = "Nazwa marki jest za długa")
    private String brand;

    @Size(max = 3000, message = "Opis jest za długi")
    private String description;

    @NotNull(message = "Wpisz cenę")
    @DecimalMin(value = "0.0", inclusive = false, message = "Cena musi być większa od 0")
    @DecimalMax(value = "99999999.99", message = "Cena jest za wysoka")
    private BigDecimal price;

    @Min(value = 1, message = "Liczba sztuk musi być min. 1")
    private Integer quantity;

    private Boolean isAvailable;

    private String imageUrl;
}
