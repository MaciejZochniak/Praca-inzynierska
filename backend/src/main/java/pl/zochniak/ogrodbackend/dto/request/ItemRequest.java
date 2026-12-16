package pl.zochniak.ogrodbackend.dto.request;

import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import lombok.Data;

import java.math.BigDecimal;

@Data
public class ItemRequest {

    private String itemType;

    private Long categoryId;

    private String newCategoryName;

    @NotBlank(message = "Nazwa oferty jest wymagana.")
    private String name;

    private String brand;

    private String description;

    @NotNull(message = "Cena jest wymagana.")
    @DecimalMin(value = "0.0", inclusive = false, message = "Cena musi być większa od zera.")
    private BigDecimal price;

    @Min(value = 1, message = "Liczba sztuk/ekip musi wynosić co najmniej 1.")
    private Integer quantity;

    private Boolean isAvailable;

    private String imageUrl;
}
