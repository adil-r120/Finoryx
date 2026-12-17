package com.jpmc.midascore.security;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.jpmc.midascore.dto.ApiErrorResponse;
import com.jpmc.midascore.service.SecurityAuditService;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.AuthenticationException;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.security.web.AuthenticationEntryPoint;
import org.springframework.security.web.access.AccessDeniedHandler;
import org.springframework.stereotype.Component;

import java.io.IOException;
import java.time.Instant;

/**
 * Filter-level JSON error handler for 401 Unauthorized and 403 Forbidden responses.
 */
@Component
public class SecurityErrorHandler implements AuthenticationEntryPoint, AccessDeniedHandler {

    private final ObjectMapper objectMapper;
    private final SecurityAuditService securityAuditService;

    public SecurityErrorHandler(ObjectMapper objectMapper, SecurityAuditService securityAuditService) {
        this.objectMapper = objectMapper;
        this.securityAuditService = securityAuditService;
    }

    @Override
    public void commence(
            HttpServletRequest request,
            HttpServletResponse response,
            AuthenticationException authException) throws IOException {
        writeError(response, HttpStatus.UNAUTHORIZED, "UNAUTHORIZED",
                "Authentication is required to access this resource.", request.getRequestURI());
    }

    @Override
    public void handle(
            HttpServletRequest request,
            HttpServletResponse response,
            AccessDeniedException accessDeniedException) throws IOException {
        Authentication auth = SecurityContextHolder.getContext().getAuthentication();
        Long userId = null;
        String username = null;
        if (auth != null && auth.getPrincipal() instanceof Jwt jwt) {
            try {
                userId = Long.parseLong(jwt.getSubject());
            } catch (NumberFormatException ignored) {
            }
            username = jwt.getClaimAsString("username");
        }
        securityAuditService.record(userId, username, "ACCESS_DENIED", "DENIED", "FORBIDDEN_RESOURCE");
        writeError(response, HttpStatus.FORBIDDEN, "ACCESS_DENIED",
                "You do not have permission to access this resource.", request.getRequestURI());
    }

    private void writeError(
            HttpServletResponse response,
            HttpStatus status,
            String errorCode,
            String message,
            String path) throws IOException {
        response.setStatus(status.value());
        response.setContentType(MediaType.APPLICATION_JSON_VALUE);
        ApiErrorResponse body = new ApiErrorResponse(Instant.now(), status.value(), errorCode, message, path);
        objectMapper.writeValue(response.getOutputStream(), body);
    }
}
