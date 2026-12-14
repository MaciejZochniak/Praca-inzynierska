package pl.zochniak.ogrodbackend.config;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import pl.zochniak.ogrodbackend.entity.enums.Role;

import javax.crypto.Mac;
import javax.crypto.spec.SecretKeySpec;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.util.Base64;

/**
 * Prosty serwis podpisujący tokeny HMAC-SHA256 (bez zewnętrznych bibliotek JWT).
 * Format tokenu: base64(userId:role).base64(podpis)
 */
@Service
public class TokenService {

    private final byte[] secretBytes;

    public TokenService(@Value("${app.auth.secret:garden-booking-dev-secret-key}") String secret) {
        this.secretBytes = secret.getBytes(StandardCharsets.UTF_8);
    }

    public record TokenPayload(Long userId, Role role) {}

    public String createToken(Long userId, Role role) {
        String payload = userId + ":" + role.name();
        String encodedPayload = Base64.getUrlEncoder().withoutPadding()
                .encodeToString(payload.getBytes(StandardCharsets.UTF_8));
        return encodedPayload + "." + sign(encodedPayload);
    }

    public TokenPayload parseToken(String token) {
        if (token == null || !token.contains(".")) {
            return null;
        }
        String[] parts = token.split("\\.", 2);
        String expectedSig = sign(parts[0]);
        if (!MessageDigest.isEqual(parts[1].getBytes(StandardCharsets.UTF_8), expectedSig.getBytes(StandardCharsets.UTF_8))) {
            return null;
        }
        try {
            String decoded = new String(Base64.getUrlDecoder().decode(parts[0]), StandardCharsets.UTF_8);
            String[] fields = decoded.split(":", 2);
            return new TokenPayload(Long.valueOf(fields[0]), Role.valueOf(fields[1]));
        } catch (Exception e) {
            return null;
        }
    }

    private String sign(String data) {
        try {
            Mac mac = Mac.getInstance("HmacSHA256");
            mac.init(new SecretKeySpec(secretBytes, "HmacSHA256"));
            byte[] raw = mac.doFinal(data.getBytes(StandardCharsets.UTF_8));
            return Base64.getUrlEncoder().withoutPadding().encodeToString(raw);
        } catch (Exception e) {
            throw new IllegalStateException("Błąd generowania podpisu tokenu", e);
        }
    }
}
