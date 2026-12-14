package pl.zochniak.ogrodbackend.service;

import org.springframework.stereotype.Service;

import java.io.BufferedReader;
import java.io.File;
import java.io.InputStreamReader;
import java.nio.charset.StandardCharsets;
import java.time.Instant;
import java.time.temporal.ChronoUnit;
import java.util.concurrent.TimeUnit;
import java.util.concurrent.atomic.AtomicBoolean;
import java.util.concurrent.atomic.AtomicReference;
import java.util.stream.Collectors;

@Service
public class AnalyticsForecastService {

    private final AtomicBoolean running = new AtomicBoolean(false);
    private final AtomicReference<Instant> lastCalculatedAt = new AtomicReference<>(null);

    public void ensureFreshForecast(boolean force) {
        Instant last = lastCalculatedAt.get();
        if (!force && last != null && last.isAfter(Instant.now().minus(10, ChronoUnit.MINUTES))) {
            return;
        }
        recalculateForecast();
    }

    public String recalculateForecast() {
        if (!running.compareAndSet(false, true)) {
            return "Przeliczanie prognozy jest już w toku.";
        }

        try {
            File dockerScript = new File("/app/ml/forecast.py");
            File localScript = new File("../ml/forecast.py");
            File scriptFile = dockerScript.exists() ? dockerScript : localScript;

            if (!scriptFile.exists()) {
                throw new RuntimeException("Nie znaleziono skryptu predykcyjnego: " + scriptFile.getAbsolutePath());
            }

            ProcessBuilder pb = new ProcessBuilder("python3", scriptFile.getAbsolutePath());
            pb.redirectErrorStream(true);

            Process process = pb.start();
            String output;
            try (BufferedReader reader = new BufferedReader(
                    new InputStreamReader(process.getInputStream(), StandardCharsets.UTF_8))) {
                output = reader.lines().collect(Collectors.joining("\n"));
            }

            boolean finished = process.waitFor(60, TimeUnit.SECONDS);
            if (!finished) {
                process.destroyForcibly();
                throw new RuntimeException("Przekroczono limit czasu wykonywania skryptu ML (60 s).");
            }

            if (process.exitValue() != 0) {
                throw new RuntimeException("Błąd skryptu ML (kod " + process.exitValue() + "): " + output);
            }

            lastCalculatedAt.set(Instant.now());
            return output;
        } catch (Exception e) {
            throw new RuntimeException("Nie udało się zaktualizować prognozy: " + e.getMessage(), e);
        } finally {
            running.set(false);
        }
    }
}