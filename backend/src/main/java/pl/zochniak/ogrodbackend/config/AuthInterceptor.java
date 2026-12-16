package pl.zochniak.ogrodbackend.config;

import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Component;
import org.springframework.web.servlet.HandlerInterceptor;
import pl.zochniak.ogrodbackend.entity.enums.Role;

import java.io.IOException;

/**
 * Prosty interceptor sprawdzający nagłówek Authorization: Bearer <token>
 * i uprawnienia roli przed wywołaniem chronionych endpointów.
 */
@Component
@RequiredArgsConstructor
public class AuthInterceptor implements HandlerInterceptor {

    public static final String ATTR_AUTH_USER = "authUser";

    private final TokenService tokenService;

    @Override
    public boolean preHandle(HttpServletRequest request, HttpServletResponse response, Object handler) throws IOException {
        if ("OPTIONS".equalsIgnoreCase(request.getMethod())) {
            return true;
        }

        String path = request.getRequestURI();
        String method = request.getMethod();

        TokenService.TokenPayload auth = extractToken(request);
        if (auth != null) {
            request.setAttribute(ATTR_AUTH_USER, auth);
        }

        // Publiczne endpointy
        if (path.equals("/api/auth/login") || path.equals("/api/auth/register")) {
            return true;
        }
        if ("GET".equalsIgnoreCase(method) && (path.startsWith("/api/items") || path.startsWith("/api/reservations/item/"))) {
            return true;
        }
        if ("POST".equalsIgnoreCase(method) && path.equals("/api/reservations")) {
            return true; // goście mogą składać zamówienia; jeśli podano userId, kontroler sprawdzi zgodność z tokenem
        }

        // Wszystkie pozostałe endpointy /api/** wymagają zalogowania
        if (auth == null) {
            return reject(response, HttpServletResponse.SC_UNAUTHORIZED, "Wymagane jest zalogowanie.");
        }

        // Zarządzanie ofertą i analityka ML -> tylko ADMIN
        if (path.startsWith("/api/analytics")
                || (path.startsWith("/api/items") && !"GET".equalsIgnoreCase(method))) {
            if (auth.role() != Role.ADMIN) {
                return reject(response, HttpServletResponse.SC_FORBIDDEN, "Brak uprawnień administratora.");
            }
            return true;
        }

        // Endpointy dla admina/pracownika
        if (path.equals("/api/reservations/all")
                || path.startsWith("/api/reservations/admin/")
                || path.equals("/api/reservations/employees")
                || path.endsWith("/status")
                || path.endsWith("/confirm-consultation")) {
            if (auth.role() != Role.ADMIN && auth.role() != Role.EMPLOYEE) {
                return reject(response, HttpServletResponse.SC_FORBIDDEN, "Brak uprawnień pracownika lub administratora.");
            }
            return true;
        }

        // Dane konkretnego użytkownika / harmonogramu pracownika -> właściciel lub ADMIN
        if (path.startsWith("/api/auth/profile/")
                || path.startsWith("/api/reservations/user/")
                || path.startsWith("/api/reservations/schedule/")) {
            Long targetId = parseTrailingId(path);
            if (targetId != null && !targetId.equals(auth.userId()) && auth.role() != Role.ADMIN) {
                return reject(response, HttpServletResponse.SC_FORBIDDEN, "Brak dostępu do zasobów innego użytkownika.");
            }
        }

        return true;
    }

    private TokenService.TokenPayload extractToken(HttpServletRequest request) {
        String header = request.getHeader("Authorization");
        if (header == null || !header.startsWith("Bearer ")) {
            return null;
        }
        return tokenService.parseToken(header.substring(7).trim());
    }

    private Long parseTrailingId(String path) {
        int idx = path.lastIndexOf('/');
        if (idx < 0 || idx == path.length() - 1) return null;
        try {
            return Long.valueOf(path.substring(idx + 1));
        } catch (NumberFormatException e) {
            return null;
        }
    }

    private boolean reject(HttpServletResponse response, int status, String message) throws IOException {
        response.setStatus(status);
        response.setContentType("application/json;charset=UTF-8");
        response.getWriter().write("{\"message\":\"" + message.replace("\"", "\\\"") + "\"}");
        return false;
    }
}
