package pl.zochniak.ogrodbackend.controller;
import pl.zochniak.ogrodbackend.dto.response.AnalyticsResponse;
import pl.zochniak.ogrodbackend.repository.AnalyticsRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import java.util.Comparator;
import java.util.List;
import java.util.stream.Collectors;

@RestController
@RequestMapping("/api/analytics")
@RequiredArgsConstructor
@CrossOrigin(origins = "*")
public class AnalyticsController {

    private final AnalyticsRepository analyticsRepository;

    @GetMapping
    public ResponseEntity<List<AnalyticsResponse>> getAllAnalytics() {
        List<AnalyticsResponse> response = analyticsRepository.findAll().stream()
                .map(a -> AnalyticsResponse.builder()
                        .id(a.getId())
                        .itemId(a.getItemId().getId())
                        .itemName(a.getItemId().getName())
                        .categoryName(a.getItemId().getCategory() != null
                                ? a.getItemId().getCategory().getName()
                                : "Ogólna")
                        .isService(a.getItemId().getId() >= 10)
                        .stockQuantity(a.getItemId().getQuantity())
                        .totalRentalHours(a.getTotalRentalHours())
                        .utilizationRate(a.getUtilizationRate())
                        .month(a.getMonth())
                        .forecastedDemand(a.getForecastedDemand())
                        .isForecast(a.getTotalRentalHours() == null)
                        .build())
                .sorted(Comparator.comparing(AnalyticsResponse::getMonth))
                .collect(Collectors.toList());

        return ResponseEntity.ok(response);
    }
}