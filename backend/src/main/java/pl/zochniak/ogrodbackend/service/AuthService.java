package pl.zochniak.ogrodbackend.service;

import lombok.RequiredArgsConstructor;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import pl.zochniak.ogrodbackend.config.TokenService;
import pl.zochniak.ogrodbackend.dto.request.LoginRequest;
import pl.zochniak.ogrodbackend.dto.request.RegisterRequest;
import pl.zochniak.ogrodbackend.dto.response.AuthResponse;
import pl.zochniak.ogrodbackend.entity.User;
import pl.zochniak.ogrodbackend.entity.enums.Role;
import pl.zochniak.ogrodbackend.exception.FieldValidationException;
import pl.zochniak.ogrodbackend.repository.UserRepository;
import pl.zochniak.ogrodbackend.validation.ValidationUtils;

import java.util.LinkedHashMap;
import java.util.Map;

@Service
@RequiredArgsConstructor
public class AuthService {

    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;
    private final TokenService tokenService;

    @Transactional
    public AuthResponse register(RegisterRequest request) {
        Map<String, String> errors = new LinkedHashMap<>();
        ValidationUtils.validateEmail(request.getEmail(), ValidationUtils.MAX_EMAIL_USER_LENGTH, true, "email", errors);
        ValidationUtils.validatePassword(request.getPassword(), true, "password", errors);
        ValidationUtils.validatePersonName(request.getFirstName(), "Imię", ValidationUtils.MAX_NAME_LENGTH, true, "firstName", errors);
        ValidationUtils.validatePersonName(request.getLastName(), "Nazwisko", ValidationUtils.MAX_NAME_LENGTH, true, "lastName", errors);
        ValidationUtils.validatePhone(request.getPhoneNumber(), true, "phoneNumber", errors);

        if (!errors.isEmpty()) {
            throw new FieldValidationException(errors);
        }

        String normalizedEmail = request.getEmail().trim().toLowerCase();
        if (userRepository.existsByEmail(normalizedEmail)) {
            throw new FieldValidationException("email", "Ten e-mail jest już zajęty");
        }

        User user = User.builder()
                .email(normalizedEmail)
                .passwordHash(passwordEncoder.encode(request.getPassword()))
                .firstName(request.getFirstName().trim())
                .lastName(request.getLastName().trim())
                .phoneNumber(request.getPhoneNumber().trim())
                .role(Role.CLIENT)
                .build();

        User savedUser;
        try {
            savedUser = userRepository.saveAndFlush(user);
        } catch (DataIntegrityViolationException e) {
            Throwable root = e.getMostSpecificCause();
            String msg = root != null && root.getMessage() != null ? root.getMessage().toLowerCase() : "";
            if (msg.contains("email") || msg.contains("duplicate key") || msg.contains("unique")) {
                throw new FieldValidationException("email", "Ten e-mail jest już zajęty");
            }
            throw e;
        }
        return buildAuthResponse(savedUser, "Rejestracja zakończona sukcesem.");
    }

    public AuthResponse login(LoginRequest request) {
        Map<String, String> errors = new LinkedHashMap<>();
        ValidationUtils.validateEmail(request.getEmail(), ValidationUtils.MAX_EMAIL_USER_LENGTH, true, "email", errors);
        if (request.getPassword() == null || request.getPassword().isBlank()) {
            errors.put("password", "Wpisz hasło");
        }
        if (!errors.isEmpty()) {
            throw new FieldValidationException(errors);
        }

        User user = userRepository.findByEmail(request.getEmail().trim().toLowerCase())
                .orElseThrow(() -> new IllegalArgumentException("Nieprawidłowy e-mail lub hasło"));

        if (!passwordEncoder.matches(request.getPassword(), user.getPasswordHash())) {
            throw new IllegalArgumentException("Nieprawidłowy e-mail lub hasło");
        }

        return buildAuthResponse(user, "Logowanie udane.");
    }

    @Transactional
    public AuthResponse updateProfile(Long userId, RegisterRequest request) {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new IllegalArgumentException("Nie znaleziono użytkownika"));

        Map<String, String> errors = new LinkedHashMap<>();
        if (request.getFirstName() != null && !request.getFirstName().isBlank()) {
            ValidationUtils.validatePersonName(request.getFirstName(), "Imię", ValidationUtils.MAX_NAME_LENGTH, false, "firstName", errors);
        }
        if (request.getLastName() != null && !request.getLastName().isBlank()) {
            ValidationUtils.validatePersonName(request.getLastName(), "Nazwisko", ValidationUtils.MAX_NAME_LENGTH, false, "lastName", errors);
        }
        if (request.getPhoneNumber() != null && !request.getPhoneNumber().isBlank()) {
            ValidationUtils.validatePhone(request.getPhoneNumber(), false, "phoneNumber", errors);
        }

        boolean changingPassword = request.getPassword() != null && !request.getPassword().isBlank();
        if (changingPassword) {
            if (request.getCurrentPassword() == null || request.getCurrentPassword().isBlank()) {
                errors.put("currentPassword", "Wpisz obecne hasło");
            } else if (!passwordEncoder.matches(request.getCurrentPassword(), user.getPasswordHash())) {
                errors.put("currentPassword", "Nieprawidłowe obecne hasło");
            }
            ValidationUtils.validatePassword(request.getPassword(), true, "password", errors);
        }

        if (!errors.isEmpty()) {
            throw new FieldValidationException(errors);
        }

        if (request.getFirstName() != null && !request.getFirstName().isBlank()) {
            user.setFirstName(request.getFirstName().trim());
        }
        if (request.getLastName() != null && !request.getLastName().isBlank()) {
            user.setLastName(request.getLastName().trim());
        }
        if (request.getPhoneNumber() != null && !request.getPhoneNumber().isBlank()) {
            user.setPhoneNumber(request.getPhoneNumber().trim());
        }
        if (changingPassword) {
            user.setPasswordHash(passwordEncoder.encode(request.getPassword()));
        }

        User updated = userRepository.save(user);
        return buildAuthResponse(updated, "Profil zaktualizowany pomyślnie.");
    }

    private AuthResponse buildAuthResponse(User user, String message) {
        return AuthResponse.builder()
                .userId(user.getId())
                .email(user.getEmail())
                .firstName(user.getFirstName())
                .lastName(user.getLastName())
                .phoneNumber(user.getPhoneNumber())
                .role(user.getRole())
                .token(tokenService.createToken(user.getId(), user.getRole()))
                .message(message)
                .build();
    }
}
