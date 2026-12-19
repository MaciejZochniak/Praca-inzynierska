package pl.zochniak.ogrodbackend.validation;

import java.util.Map;
import java.util.regex.Pattern;

public final class ValidationUtils {

    public static final Pattern EMAIL_PATTERN = Pattern.compile("^[^@\\s]+@[^@\\s]+\\.[^@\\s]+$");
    public static final Pattern PHONE_CHARS_PATTERN = Pattern.compile("^\\+?[0-9()\\s-]+$");
    public static final Pattern POSTAL_CODE_PATTERN = Pattern.compile("^\\d{2}-\\d{3}$");
    public static final Pattern PERSON_NAME_PATTERN = Pattern.compile("^\\p{L}+(?:[\\s-]\\p{L}+)*$");
    public static final Pattern STREET_PATTERN = Pattern.compile("^(?=.*\\p{L})(?=.*\\d)[\\p{L}\\d\\s.,/\\-]+$");
    public static final Pattern CITY_PATTERN = Pattern.compile("^\\p{L}+(?:[\\s-]\\p{L}+)*$");

    public static final int MAX_PHONE_LENGTH = 20;
    public static final int PL_PHONE_DIGITS = 9;
    public static final int MIN_INTL_PHONE_DIGITS = 10;
    public static final int MAX_INTL_PHONE_DIGITS = 15;
    public static final int MAX_EMAIL_USER_LENGTH = 100;
    public static final int MAX_EMAIL_GUEST_LENGTH = 150;
    public static final int MAX_NAME_LENGTH = 50;
    public static final int MAX_GUEST_NAME_LENGTH = 120;
    public static final int MAX_ADDRESS_LENGTH = 200;
    public static final int MAX_POSTAL_CODE_LENGTH = 10;
    public static final int MIN_PASSWORD_LENGTH = 6;
    public static final int MAX_PASSWORD_LENGTH = 100;

    private ValidationUtils() {
    }

    public static boolean isBlank(String value) {
        return value == null || value.isBlank();
    }

    public static String trimOrNull(String value) {
        return value == null ? null : value.trim();
    }

    public static void validateEmail(String raw, int maxLength, boolean required, String field, Map<String, String> errors) {
        String value = trimOrNull(raw);
        if (isBlank(value)) {
            if (required) {
                errors.put(field, "Wpisz adres e-mail");
            }
            return;
        }
        if (value.length() > maxLength) {
            errors.put(field, "Adres e-mail jest za długi");
            return;
        }
        if (!EMAIL_PATTERN.matcher(value).matches()) {
            errors.put(field, "Nieprawidłowy adres e-mail");
        }
    }

    public static void validatePhone(String raw, boolean required, String field, Map<String, String> errors) {
        String value = trimOrNull(raw);
        if (isBlank(value)) {
            if (required) {
                errors.put(field, "Wpisz numer telefonu");
            }
            return;
        }
        if (value.length() > MAX_PHONE_LENGTH || !PHONE_CHARS_PATTERN.matcher(value).matches()) {
            errors.put(field, "Nieprawidłowy numer telefonu");
            return;
        }
        String compact = value.replaceAll("[()\\s-]", "");
        if (compact.startsWith("+48")) {
            if (compact.substring(3).length() != PL_PHONE_DIGITS) {
                errors.put(field, "Nieprawidłowy numer telefonu");
            }
            return;
        }
        if (compact.startsWith("0048")) {
            if (compact.substring(4).length() != PL_PHONE_DIGITS) {
                errors.put(field, "Nieprawidłowy numer telefonu");
            }
            return;
        }
        if (compact.startsWith("+")) {
            int digits = compact.length() - 1;
            if (digits < MIN_INTL_PHONE_DIGITS || digits > MAX_INTL_PHONE_DIGITS) {
                errors.put(field, "Nieprawidłowy numer telefonu");
            }
            return;
        }
        if (compact.length() != PL_PHONE_DIGITS) {
            errors.put(field, "Nieprawidłowy numer telefonu");
        }
    }

    public static void validateStreet(String raw, boolean required, String field, Map<String, String> errors) {
        String value = trimOrNull(raw);
        if (isBlank(value)) {
            if (required) {
                errors.put(field, "Wpisz ulicę i numer");
            }
            return;
        }
        if (value.length() > MAX_ADDRESS_LENGTH) {
            errors.put(field, "Adres jest za długi");
            return;
        }
        if (value.length() < 3 || !STREET_PATTERN.matcher(value).matches()) {
            errors.put(field, "Nieprawidłowy adres");
        }
    }

    public static void validateCity(String raw, boolean required, String field, Map<String, String> errors) {
        String value = trimOrNull(raw);
        if (isBlank(value)) {
            if (required) {
                errors.put(field, "Wpisz miejscowość");
            }
            return;
        }
        if (value.length() > MAX_ADDRESS_LENGTH) {
            errors.put(field, "Nazwa miejscowości jest za długa");
            return;
        }
        if (value.length() < 2 || !CITY_PATTERN.matcher(value).matches()) {
            errors.put(field, "Nieprawidłowa miejscowość");
        }
    }

    public static void validatePostalCode(String raw, boolean required, String field, Map<String, String> errors) {
        String value = trimOrNull(raw);
        if (isBlank(value)) {
            if (required) {
                errors.put(field, "Wpisz kod pocztowy");
            }
            return;
        }
        if (value.length() > MAX_POSTAL_CODE_LENGTH || !POSTAL_CODE_PATTERN.matcher(value).matches()) {
            errors.put(field, "Nieprawidłowy kod pocztowy (00-000)");
        }
    }

    public static void validatePersonName(String raw, String label, int maxLength, boolean required, String field, Map<String, String> errors) {
        String value = trimOrNull(raw);
        if (isBlank(value)) {
            if (required) {
                errors.put(field, label + " jest wymagane");
            }
            return;
        }
        if (value.length() < 2) {
            errors.put(field, label + " jest za krótkie");
            return;
        }
        if (value.length() > maxLength) {
            errors.put(field, label + " jest za długie");
            return;
        }
        if (!PERSON_NAME_PATTERN.matcher(value).matches()) {
            errors.put(field, "Nieprawidłowe " + label.toLowerCase());
        }
    }

    public static void validatePassword(String raw, boolean required, String field, Map<String, String> errors) {
        if (raw == null || raw.isEmpty()) {
            if (required) {
                errors.put(field, "Wpisz hasło");
            }
            return;
        }
        if (raw.length() < MIN_PASSWORD_LENGTH) {
            errors.put(field, "Hasło musi mieć min. " + MIN_PASSWORD_LENGTH + " znaków");
            return;
        }
        if (raw.length() > MAX_PASSWORD_LENGTH) {
            errors.put(field, "Hasło jest za długie");
        }
    }

    public static boolean isValidImageUrl(String url) {
        if (isBlank(url)) return true;
        String trimmed = url.trim();
        return trimmed.startsWith("/")
                || trimmed.startsWith("http://")
                || trimmed.startsWith("https://")
                || trimmed.startsWith("data:image/");
    }
}
