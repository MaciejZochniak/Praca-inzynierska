package pl.zochniak.ogrodbackend.service;
import pl.zochniak.ogrodbackend.config.TokenService;
import pl.zochniak.ogrodbackend.dto.request.LoginRequest;
import pl.zochniak.ogrodbackend.dto.request.RegisterRequest;
import pl.zochniak.ogrodbackend.dto.response.AuthResponse;
import pl.zochniak.ogrodbackend.entity.User;
import pl.zochniak.ogrodbackend.entity.enums.Role;
import pl.zochniak.ogrodbackend.exception.FieldValidationException;
import pl.zochniak.ogrodbackend.repository.UserRepository;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.security.crypto.password.PasswordEncoder;
import java.util.Optional;
import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class AuthServiceTest {

    @Mock
    private UserRepository userRepository;
    @Mock
    private PasswordEncoder passwordEncoder;
    @Mock
    private TokenService tokenService;

    @InjectMocks
    private AuthService authService;

    @Test
    void register_normalizesEmailAndEncodesPassword() {
        RegisterRequest req = new RegisterRequest();
        req.setEmail("  Jan.Nowak@Example.COM ");
        req.setPassword("secret123");
        req.setFirstName("Jan");
        req.setLastName("Nowak");
        req.setPhoneNumber("600700800");

        when(userRepository.existsByEmail("jan.nowak@example.com")).thenReturn(false);
        when(passwordEncoder.encode("secret123")).thenReturn("$2a$encoded");
        when(userRepository.saveAndFlush(any(User.class))).thenAnswer(inv -> {
            User u = inv.getArgument(0);
            u.setId(42L);
            return u;
        });
        when(tokenService.createToken(42L, Role.CLIENT)).thenReturn("tok-1");

        AuthResponse res = authService.register(req);

        assertEquals("jan.nowak@example.com", res.getEmail());
        assertEquals(Role.CLIENT, res.getRole());
        assertEquals("tok-1", res.getToken());
        verify(passwordEncoder).encode("secret123");
    }

    @Test
    void register_rejectsDuplicateEmail() {
        RegisterRequest req = new RegisterRequest();
        req.setEmail("anna@example.com");
        req.setPassword("secret123");
        req.setFirstName("Anna");
        req.setLastName("Nowak");
        req.setPhoneNumber("600700800");

        when(userRepository.existsByEmail("anna@example.com")).thenReturn(true);

        FieldValidationException ex = assertThrows(FieldValidationException.class, () -> authService.register(req));
        assertTrue(ex.getFieldErrors().containsKey("email"));
        verify(userRepository, never()).saveAndFlush(any());
    }

    @Test
    void register_translatesConcurrentUniqueViolationToEmailFieldError() {
        RegisterRequest req = new RegisterRequest();
        req.setEmail("race@example.com");
        req.setPassword("secret123");
        req.setFirstName("Jan");
        req.setLastName("Nowak");
        req.setPhoneNumber("600700800");

        when(userRepository.existsByEmail("race@example.com")).thenReturn(false);
        when(passwordEncoder.encode("secret123")).thenReturn("$2a$encoded");
        when(userRepository.saveAndFlush(any(User.class))).thenThrow(
                new DataIntegrityViolationException("duplicate key value violates unique constraint \"users_email_key\"")
        );

        FieldValidationException ex = assertThrows(FieldValidationException.class, () -> authService.register(req));
        assertEquals("Ten e-mail jest już zajęty", ex.getFieldErrors().get("email"));
    }

    @Test
    void login_rejectsWrongPassword() {
        LoginRequest req = new LoginRequest();
        req.setEmail("anna@example.com");
        req.setPassword("badpass");

        User existing = User.builder()
                .id(1L)
                .email("anna@example.com")
                .passwordHash("$2a$real")
                .role(Role.CLIENT)
                .build();
        when(userRepository.findByEmail("anna@example.com")).thenReturn(Optional.of(existing));
        when(passwordEncoder.matches("badpass", "$2a$real")).thenReturn(false);

        assertThrows(IllegalArgumentException.class, () -> authService.login(req));
        verify(tokenService, never()).createToken(any(), any());
    }

    @Test
    void updateProfile_requiresValidCurrentPasswordWhenChangingPassword() {
        User existing = User.builder()
                .id(5L)
                .email("klient@example.com")
                .passwordHash("$2a$old")
                .firstName("Jan")
                .lastName("Kowalski")
                .phoneNumber("600700800")
                .role(Role.CLIENT)
                .build();
        when(userRepository.findById(5L)).thenReturn(Optional.of(existing));
        when(passwordEncoder.matches("wrong", "$2a$old")).thenReturn(false);

        RegisterRequest req = new RegisterRequest();
        req.setCurrentPassword("wrong");
        req.setPassword("newPassword1");

        FieldValidationException ex = assertThrows(FieldValidationException.class, () -> authService.updateProfile(5L, req));
        assertTrue(ex.getFieldErrors().containsKey("currentPassword"));
        verify(userRepository, never()).save(any());
    }
}
