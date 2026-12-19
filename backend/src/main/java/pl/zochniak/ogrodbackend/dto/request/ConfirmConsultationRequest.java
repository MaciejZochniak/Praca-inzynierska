package pl.zochniak.ogrodbackend.dto.request;

import jakarta.validation.constraints.DecimalMax;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import lombok.Data;

import java.math.BigDecimal;

@Data
public class ConfirmConsultationRequest {

    @NotNull(message = "Wpisz kwotę")
    @DecimalMin(value = "0.01", message = "Kwota musi być większa od 0")
    @DecimalMax(value = "99999999.99", message = "Kwota jest za wysoka")
    private BigDecimal agreedPrice;

    @NotBlank(message = "Wpisz czas realizacji")
    @Size(max = 100, message = "Czas realizacji jest za długi")
    private String estimatedDuration;

    @NotBlank(message = "Wpisz szczegóły ustaleń")
    @Size(max = 2000, message = "Opis jest za długi")
    private String details;
}
