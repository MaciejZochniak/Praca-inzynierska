package pl.zochniak.ogrodbackend.controller;

import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import pl.zochniak.ogrodbackend.dto.response.AnalyticsResponse;
import pl.zochniak.ogrodbackend.entity.Analytics;
import pl.zochniak.ogrodbackend.repository.AnalyticsRepository;
import pl.zochniak.ogrodbackend.service.AnalyticsForecastService;

import java.time.YearMonth;
import java.util.Comparator;
import java.util.List;
import java.util.stream.Collectors;

@RestController
@RequestMapping("/api/analytics")
@RequiredArgsConstructor
@CrossOrigin(origins = "*")
public class AnalyticsController {

    private final AnalyticsRepository analyticsRepository;
    private final AnalyticsForecastService analyticsForecastService;

    @GetMapping
    public ResponseEntity<List<AnalyticsResponse>> getAllAnalytics() {
        String nextMonthStr = YearMonth.now().plusMonths(1).toString();
        String plus12MonthStr = YearMonth.now().plusMonths(12).toString();

        List<Analytics> existing = analyticsRepository.findAll();
        boolean hasCurrentHorizon = existing.stream().anyMatch(a -> a.getTotalRentalHours() == null && nextMonthStr.equals(a.getMonth()))
                && existing.stream().anyMatch(a -> a.getTotalRentalHours() == null && plus12MonthStr.equals(a.getMonth()));

        analyticsForecastService.ensureFreshForecast(!hasCurrentHorizon);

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