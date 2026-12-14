package pl.zochniak.ogrodbackend.config;

import org.springframework.stereotype.Service;
import pl.zochniak.ogrodbackend.entity.enums.Role;

import java.util.Map;
import java.util.UUID;
import java.util.concurrent.ConcurrentHashMap;

/**
 * Prosty serwis sesji oparty o losowy token UUID trzymany w pamięci serwera.
 */
@Service
public class TokenService {

    public record TokenPayload(Long userId, Role role) {}

    private final Map<String, TokenPayload> sessions = new ConcurrentHashMap<>();

    public String createToken(Long userId, Role role) {
        String token = UUID.randomUUID().toString();
        sessions.put(token, new TokenPayload(userId, role));
        return token;
    }

    public TokenPayload parseToken(String token) {
        if (token == null || token.isBlank()) {
            return null;
        }
        return sessions.get(token);
    }
}
