package pl.zochniak.ogrodbackend.validation;

import org.junit.jupiter.api.Test;

import java.util.LinkedHashMap;
import java.util.Map;

import static org.junit.jupiter.api.Assertions.*;

class ValidationUtilsTest {

    @Test
    void validatePhone_acceptsValidPolishAndInternationalFormats() {
        for (String phone : new String[]{"600700800", "600 700 800", "+48 600-700-800", "0048600700800", "+49 170 1234567"}) {
            Map<String, String> errors = new LinkedHashMap<>();
            ValidationUtils.validatePhone(phone, true, "phone", errors);
            assertTrue(errors.isEmpty(), "Should accept: " + phone);
        }
    }

    @Test
    void validatePhone_rejectsInvalidFormats() {
        for (String phone : new String[]{"12345", "+4812345", "600abc800", ""}) {
            Map<String, String> errors = new LinkedHashMap<>();
            ValidationUtils.validatePhone(phone, true, "phone", errors);
            assertTrue(errors.containsKey("phone"), "Should reject: " + phone);
        }
    }

    @Test
    void validatePostalCode_andAddress_handlePolishCharacters() {
        Map<String, String> errors = new LinkedHashMap<>();
        ValidationUtils.validatePostalCode("00-001", true, "postalCode", errors);
        ValidationUtils.validateStreet("ul. Łąkowa 12/4", true, "street", errors);
        ValidationUtils.validateCity("Łódź", true, "city", errors);
        ValidationUtils.validatePersonName("Żółć-Kowalska", "Nazwisko", 50, true, "lastName", errors);
        assertTrue(errors.isEmpty());

        ValidationUtils.validatePostalCode("00001", true, "postalCode", errors);
        assertTrue(errors.containsKey("postalCode"));
    }

    @Test
    void isValidImageUrl_allowsRelativeHttpAndDataImage() {
        assertTrue(ValidationUtils.isValidImageUrl("/images/kosiarka.jpg"));
        assertTrue(ValidationUtils.isValidImageUrl("https://example.com/a.jpg"));
        assertTrue(ValidationUtils.isValidImageUrl("data:image/png;base64,abc"));
        assertTrue(ValidationUtils.isValidImageUrl(""));
        assertFalse(ValidationUtils.isValidImageUrl("javascript:alert(1)"));
        assertFalse(ValidationUtils.isValidImageUrl("images/relative.jpg"));
    }
}
