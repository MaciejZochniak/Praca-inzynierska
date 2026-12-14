package pl.zochniak.ogrodbackend.dto.request;

import jakarta.validation.constraints.DecimalMin;
import lombok.Data;

import java.math.BigDecimal;

@Data
public class ConfirmConsultationRequest {

    @DecimalMin(value = "0.0", message = "Kwota nie może być ujemna.")
    private BigDecimal agreedPrice;

    private String estimatedDuration;

    private String details;
}
