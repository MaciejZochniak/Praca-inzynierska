package pl.zochniak.ogrodbackend.dto.response;

import lombok.Builder;
import lombok.Data;
import java.math.BigDecimal;

@Data
@Builder
public class AnalyticsResponse {
    private Long id;
    private Long itemId;
    private String itemName;
    private String categoryName;
    private boolean isService;
    private Integer stockQuantity;
    private BigDecimal totalRentalHours;
    private BigDecimal utilizationRate;
    private String month;
    private Integer forecastedDemand;
    private boolean isForecast;
}