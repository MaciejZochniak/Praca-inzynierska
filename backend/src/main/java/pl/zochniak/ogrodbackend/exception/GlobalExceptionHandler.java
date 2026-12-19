package pl.zochniak.ogrodbackend.exception;

import lombok.extern.slf4j.Slf4j;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.dao.PessimisticLockingFailureException;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.http.converter.HttpMessageNotReadableException;
import org.springframework.validation.FieldError;
import org.springframework.web.bind.MethodArgumentNotValidException;
import org.springframework.web.bind.MissingServletRequestParameterException;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;
import org.springframework.web.method.annotation.MethodArgumentTypeMismatchException;

import java.util.LinkedHashMap;
import java.util.Map;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

@Slf4j
@RestControllerAdvice
public class GlobalExceptionHandler {

    private static final Pattern VARCHAR_LEN_PATTERN = Pattern.compile("character varying\\((\\d+)\\)");
    private static final Map<String, String> FIELD_LABELS = Map.ofEntries(
            Map.entry("itemId", "Pozycja oferty"),
            Map.entry("startDate", "Data rozpoczęcia"),
            Map.entry("endDate", "Data zakończenia"),
            Map.entry("guestName", "Imię i nazwisko"),
            Map.entry("guestEmail", "Adres e-mail"),
            Map.entry("guestPhone", "Numer telefonu"),
            Map.entry("deliveryType", "Sposób odbioru / dostawy"),
            Map.entry("street", "Ulica i numer domu"),
            Map.entry("city", "Miejscowość"),
            Map.entry("postalCode", "Kod pocztowy"),
            Map.entry("paymentType", "Metoda płatności"),
            Map.entry("paymentMethod", "Metoda płatności"),
            Map.entry("price", "Cena"),
            Map.entry("quantity", "Liczba sztuk"),
            Map.entry("agreedPrice", "Ustalona kwota"),
            Map.entry("estimatedDuration", "Przybliżony czas realizacji"),
            Map.entry("details", "Szczegóły ustalone z klientem"),
            Map.entry("from", "Data od"),
            Map.entry("to", "Data do"),
            Map.entry("status", "Status"),
            Map.entry("email", "Adres e-mail"),
            Map.entry("password", "Hasło"),
            Map.entry("firstName", "Imię"),
            Map.entry("lastName", "Nazwisko"),
            Map.entry("phoneNumber", "Numer telefonu")
    );

    @ExceptionHandler(FieldValidationException.class)
    public ResponseEntity<Map<String, Object>> handleFieldValidation(FieldValidationException e) {
        return ResponseEntity.badRequest().body(Map.of(
                "message", e.getMessage(),
                "errors", e.getFieldErrors()
        ));
    }

    @ExceptionHandler(IllegalArgumentException.class)
    public ResponseEntity<Map<String, String>> handleIllegalArgument(IllegalArgumentException e) {
        return ResponseEntity.badRequest().body(Map.of("message", e.getMessage()));
    }

    @ExceptionHandler(IllegalStateException.class)
    public ResponseEntity<Map<String, String>> handleIllegalState(IllegalStateException e) {
        return ResponseEntity.status(HttpStatus.CONFLICT).body(Map.of("message", e.getMessage()));
    }

    @ExceptionHandler(SecurityException.class)
    public ResponseEntity<Map<String, String>> handleSecurity(SecurityException e) {
        return ResponseEntity.status(HttpStatus.FORBIDDEN).body(Map.of("message", e.getMessage()));
    }

    @ExceptionHandler(MethodArgumentNotValidException.class)
    public ResponseEntity<Map<String, Object>> handleValidation(MethodArgumentNotValidException e) {
        Map<String, String> fieldErrors = new LinkedHashMap<>();
        for (FieldError err : e.getBindingResult().getFieldErrors()) {
            fieldErrors.putIfAbsent(err.getField(), err.getDefaultMessage());
        }
        String msg = fieldErrors.isEmpty()
                ? "Nieprawidłowe dane"
                : String.join(", ", fieldErrors.values());
        return ResponseEntity.badRequest().body(Map.of(
                "message", msg,
                "errors", fieldErrors
        ));
    }

    @ExceptionHandler(HttpMessageNotReadableException.class)
    public ResponseEntity<Map<String, String>> handleUnreadableBody(HttpMessageNotReadableException e) {
        Throwable root = e.getMostSpecificCause();
        String raw = root != null && root.getMessage() != null ? root.getMessage() : "";
        String message = "Nieprawidłowy format danych";

        if (raw.contains("LocalDateTime") || raw.contains("LocalDate")) {
            message = "Nieprawidłowy format daty";
        } else if (raw.contains("BigDecimal") || raw.contains("Integer") || raw.contains("Long")) {
            message = "Nieprawidłowy format liczby";
        } else if (raw.contains("DeliveryType")) {
            message = "Nieprawidłowy sposób dostawy";
        } else if (raw.contains("PaymentType")) {
            message = "Nieprawidłowa metoda płatności";
        } else if (raw.contains("ReservationStatus")) {
            message = "Nieprawidłowy status";
        }
        return ResponseEntity.badRequest().body(Map.of("message", message));
    }

    @ExceptionHandler(MethodArgumentTypeMismatchException.class)
    public ResponseEntity<Map<String, String>> handleTypeMismatch(MethodArgumentTypeMismatchException e) {
        String name = FIELD_LABELS.getOrDefault(e.getName(), e.getName());
        return ResponseEntity.badRequest().body(Map.of(
                "message", "Nieprawidłowa wartość parametru „" + name + "”"
        ));
    }

    @ExceptionHandler(MissingServletRequestParameterException.class)
    public ResponseEntity<Map<String, String>> handleMissingParam(MissingServletRequestParameterException e) {
        String name = FIELD_LABELS.getOrDefault(e.getParameterName(), e.getParameterName());
        return ResponseEntity.badRequest().body(Map.of(
                "message", "Brak wymaganego parametru „" + name + "”"
        ));
    }

    @ExceptionHandler(DataIntegrityViolationException.class)
    public ResponseEntity<Map<String, String>> handleDataIntegrity(DataIntegrityViolationException e) {
        Throwable root = e.getMostSpecificCause();
        String raw = root != null && root.getMessage() != null ? root.getMessage() : "";
        log.warn("Data integrity violation: {}", raw);

        String message;
        String lower = raw.toLowerCase();
        if (lower.contains("value too long")) {
            Matcher m = VARCHAR_LEN_PATTERN.matcher(raw);
            if (m.find()) {
                message = "Za długa wartość (maks. " + m.group(1) + " znaków)";
            } else {
                message = "Za długa wartość pola";
            }
        } else if (lower.contains("duplicate key") || lower.contains("unique constraint")) {
            message = "Podana wartość już istnieje";
        } else if (lower.contains("not-null") || lower.contains("null value in column")) {
            message = "Brak wymaganego pola";
        } else if (lower.contains("foreign key")) {
            message = "Nie znaleziono powiązanego rekordu";
        } else {
            message = "Nieprawidłowe dane";
        }
        return ResponseEntity.badRequest().body(Map.of("message", message));
    }

    @ExceptionHandler(PessimisticLockingFailureException.class)
    public ResponseEntity<Map<String, String>> handleLockFailure(PessimisticLockingFailureException e) {
        log.warn("Concurrent lock failure: {}", e.getMessage());
        return ResponseEntity.status(HttpStatus.CONFLICT).body(Map.of(
                "message", "Trwa równoczesna modyfikacja tej oferty — spróbuj ponownie za chwilę"
        ));
    }

    @ExceptionHandler(Exception.class)
    public ResponseEntity<Map<String, String>> handleUnexpected(Exception e) {
        log.error("Unhandled exception", e);
        return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR).body(Map.of(
                "message", "Błąd serwera, spróbuj ponownie"
        ));
    }
}
