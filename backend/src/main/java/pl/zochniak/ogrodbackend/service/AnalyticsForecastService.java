package pl.zochniak.ogrodbackend.service;

import lombok.RequiredArgsConstructor;
import org.springframework.boot.context.event.ApplicationReadyEvent;
import org.springframework.context.event.EventListener;
import org.springframework.core.io.ClassPathResource;
import org.springframework.jdbc.datasource.init.ResourceDatabasePopulator;
import org.springframework.stereotype.Service;
import pl.zochniak.ogrodbackend.repository.AnalyticsRepository;

import javax.sql.DataSource;
import java.io.BufferedReader;
import java.io.File;
import java.io.InputStreamReader;
import java.nio.charset.StandardCharsets;
import java.time.Instant;
import java.time.temporal.ChronoUnit;
import java.util.concurrent.TimeUnit;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
public class AnalyticsForecastService {

    private final AnalyticsRepository analyticsRepository;
    private final DataSource dataSource;

    private Instant lastCalculatedAt;

    /**
     * Ładuje startowe dane analityczne tylko wtedy, gdy tabela jest pusta.
     */
    @EventListener(ApplicationReadyEvent.class)
    public void seedAnalyticsIfEmpty() {
        if (analyticsRepository.count() == 0) {
            ClassPathResource script = new ClassPathResource("equipment_analytics.sql");
            if (script.exists()) {
                new ResourceDatabasePopulator(script).execute(dataSource);
            }
        }
    }

    public synchronized boolean ensureFreshForecast(boolean force) {
        if (!force && lastCalculatedAt != null
                && lastCalculatedAt.isAfter(Instant.now().minus(10, ChronoUnit.MINUTES))) {
            return false;
        }
        return recalculateForecast();
    }

    public synchronized boolean recalculateForecast() {
        File dockerScript = new File("/app/ml/forecast.py");
        File localScript = new File("../ml/forecast.py");
        File scriptFile = dockerScript.exists() ? dockerScript : localScript;

        if (!scriptFile.exists()) {
            throw new IllegalStateException("Nie znaleziono skryptu predykcyjnego: " + scriptFile.getAbsolutePath());
        }

        try {
            String pythonCmd = System.getProperty("os.name", "").toLowerCase().contains("win") ? "python" : "python3";
            ProcessBuilder pb = new ProcessBuilder(pythonCmd, scriptFile.getAbsolutePath());
            pb.redirectErrorStream(true);

            Process process = pb.start();
            String output;
            try (BufferedReader reader = new BufferedReader(
                    new InputStreamReader(process.getInputStream(), StandardCharsets.UTF_8))) {
                output = reader.lines().collect(Collectors.joining("\n"));
            }

            if (!process.waitFor(60, TimeUnit.SECONDS)) {
                process.destroyForcibly();
                throw new IllegalStateException("Przekroczono limit czasu wykonywania skryptu ML (60 s).");
            }
            if (process.exitValue() != 0) {
                throw new IllegalStateException("Błąd skryptu ML (kod " + process.exitValue() + "): " + output);
            }

            lastCalculatedAt = Instant.now();
            return true;
        } catch (IllegalStateException e) {
            throw e;
        } catch (Exception e) {
            throw new IllegalStateException("Nie udało się zaktualizować prognozy: " + e.getMessage(), e);
        }
    }
}
