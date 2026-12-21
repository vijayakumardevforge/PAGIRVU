package com.pagirvu.config;

import com.pagirvu.util.IstClock;
import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServlet;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import org.springframework.boot.web.servlet.FilterRegistrationBean;
import org.springframework.boot.web.servlet.ServletRegistrationBean;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.core.Ordered;
import org.springframework.util.StringUtils;
import org.springframework.web.cors.CorsConfiguration;
import org.springframework.web.cors.CorsConfigurationSource;
import org.springframework.web.filter.OncePerRequestFilter;

import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.util.List;

/**
 * Registers both a dedicated HttpServlet and a pre-security Filter for "/" and
 * "/api/v1/public/health" so Render port/health probes return 200 OK in ~1 ms
 * without triggering Spring Security, AuthenticationManager/UserDetailsService,
 * DispatcherServlet, or lazy JPA repositories.
 */
@Configuration
public class PublicHealthServletConfig {

    private static final byte[] HEALTH_PAYLOAD = (
            "{\"status\":\"UP\",\"service\":\"pagirvu-backend\",\"timeZone\":\""
                    + IstClock.IST_ZONE_ID
                    + "\"}"
    ).getBytes(StandardCharsets.UTF_8);

    @Bean
    public ServletRegistrationBean<HttpServlet> publicHealthServletRegistration(
            CorsConfigurationSource corsConfigurationSource
    ) {
        HttpServlet healthServlet = new HttpServlet() {
            @Override
            protected void doGet(HttpServletRequest req, HttpServletResponse resp) throws IOException {
                writeHealthResponse(corsConfigurationSource, req, resp, true);
            }

            @Override
            protected void doHead(HttpServletRequest req, HttpServletResponse resp) throws IOException {
                writeHealthResponse(corsConfigurationSource, req, resp, false);
            }

            @Override
            protected void doOptions(HttpServletRequest req, HttpServletResponse resp) {
                writeCorsPreflightResponse(corsConfigurationSource, req, resp);
            }
        };

        ServletRegistrationBean<HttpServlet> registration = new ServletRegistrationBean<>(
                healthServlet,
                "",
                "/api/v1/public/health",
                "/api/v1/public/health/"
        );
        registration.setName("pagirvuPublicHealthServlet");
        registration.setLoadOnStartup(1);
        return registration;
    }

    @Bean
    public FilterRegistrationBean<OncePerRequestFilter> publicHealthEarlyFilterRegistration(
            CorsConfigurationSource corsConfigurationSource
    ) {
        OncePerRequestFilter earlyFilter = new OncePerRequestFilter() {
            @Override
            protected void doFilterInternal(
                    HttpServletRequest request,
                    HttpServletResponse response,
                    FilterChain filterChain
            ) throws ServletException, IOException {
                String path = normalizePath(request);
                if (!"/api/v1/public/health".equals(path) && !"/".equals(path)) {
                    filterChain.doFilter(request, response);
                    return;
                }

                String method = request.getMethod();
                if ("GET".equalsIgnoreCase(method) || "HEAD".equalsIgnoreCase(method)) {
                    writeHealthResponse(corsConfigurationSource, request, response, "GET".equalsIgnoreCase(method));
                    return;
                }
                if ("OPTIONS".equalsIgnoreCase(method)) {
                    writeCorsPreflightResponse(corsConfigurationSource, request, response);
                    return;
                }
                filterChain.doFilter(request, response);
            }
        };

        FilterRegistrationBean<OncePerRequestFilter> registration = new FilterRegistrationBean<>(earlyFilter);
        registration.setName("pagirvuPublicHealthEarlyFilter");
        registration.setOrder(Ordered.HIGHEST_PRECEDENCE + 20);
        return registration;
    }

    private static void writeCorsPreflightResponse(
            CorsConfigurationSource corsConfigurationSource,
            HttpServletRequest req,
            HttpServletResponse resp
    ) {
        applyAllowedCorsHeader(corsConfigurationSource, req, resp);
        resp.setHeader("Access-Control-Allow-Methods", "GET, HEAD, OPTIONS");
        resp.setHeader("Access-Control-Allow-Headers", "Authorization, Content-Type, Accept, X-Requested-With");
        resp.setStatus(HttpServletResponse.SC_OK);
    }

    private static void writeHealthResponse(
            CorsConfigurationSource corsConfigurationSource,
            HttpServletRequest request,
            HttpServletResponse response,
            boolean includeBody
    ) throws IOException {
        applyAllowedCorsHeader(corsConfigurationSource, request, response);
        response.setStatus(HttpServletResponse.SC_OK);
        response.setContentType("application/json");
        response.setCharacterEncoding(StandardCharsets.UTF_8.name());
        response.setHeader("Cache-Control", "no-store, no-cache, must-revalidate, max-age=0");
        response.setContentLength(HEALTH_PAYLOAD.length);
        if (includeBody) {
            response.getOutputStream().write(HEALTH_PAYLOAD);
        }
    }

    private static String normalizePath(HttpServletRequest request) {
        String uri = request.getRequestURI();
        String contextPath = request.getContextPath();
        if (StringUtils.hasText(contextPath) && uri.startsWith(contextPath)) {
            uri = uri.substring(contextPath.length());
        }
        if (uri.length() > 1 && uri.endsWith("/")) {
            uri = uri.substring(0, uri.length() - 1);
        }
        return StringUtils.hasText(uri) ? uri : "/";
    }

    private static void applyAllowedCorsHeader(
            CorsConfigurationSource corsConfigurationSource,
            HttpServletRequest request,
            HttpServletResponse response
    ) {
        String origin = request.getHeader("Origin");
        if (!StringUtils.hasText(origin)) {
            return;
        }
        CorsConfiguration cors = corsConfigurationSource.getCorsConfiguration(request);
        if (cors == null) {
            return;
        }
        List<String> allowedOrigins = cors.getAllowedOrigins();
        if (allowedOrigins != null && (allowedOrigins.contains("*") || allowedOrigins.contains(origin))) {
            response.setHeader("Access-Control-Allow-Origin", origin);
            response.setHeader("Vary", "Origin");
            if (Boolean.TRUE.equals(cors.getAllowCredentials())) {
                response.setHeader("Access-Control-Allow-Credentials", "true");
            }
        }
    }
}
