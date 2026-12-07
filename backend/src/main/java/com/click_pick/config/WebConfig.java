package com.click_pick.config;

import com.click_pick.security.AuthInterceptor;
import com.click_pick.security.CurrentUserArgumentResolver;
import com.click_pick.service.ImageStorageService;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.web.method.support.HandlerMethodArgumentResolver;
import org.springframework.web.servlet.config.annotation.CorsRegistry;
import org.springframework.web.servlet.config.annotation.InterceptorRegistry;
import org.springframework.web.servlet.config.annotation.ResourceHandlerRegistry;
import org.springframework.web.servlet.config.annotation.WebMvcConfigurer;

import java.time.Clock;
import java.util.concurrent.TimeUnit;
import org.springframework.http.CacheControl;
import java.time.ZoneId;
import java.util.List;

/** Branchement des middlewares, CORS (appels depuis Angular) et beans communs. */
@Configuration
public class WebConfig implements WebMvcConfigurer {

    private final AuthInterceptor authInterceptor;
    private final String[] allowedOrigins;
    private final ImageStorageService imageStorage;

    public WebConfig(AuthInterceptor authInterceptor, ImageStorageService imageStorage,
                     @Value("${clickpick.cors.allowed-origins}") String[] allowedOrigins) {
        this.authInterceptor = authInterceptor;
        this.imageStorage = imageStorage;
        this.allowedOrigins = allowedOrigins; // "a,b" est découpé en tableau par Spring
    }

    @Override
    public void addInterceptors(InterceptorRegistry registry) {
        registry.addInterceptor(authInterceptor).addPathPatterns("/api/**");
    }

    /** Images téléversées (plats, restaurants) servies publiquement sur /uploads/<fichier>. */
    @Override
    public void addResourceHandlers(ResourceHandlerRegistry registry) {
        registry.addResourceHandler("/uploads/**")
                .addResourceLocations(imageStorage.getDossier().toUri().toString())
                .setCacheControl(CacheControl.maxAge(1, TimeUnit.HOURS));
    }

    @Override
    public void addArgumentResolvers(List<HandlerMethodArgumentResolver> resolvers) {
        resolvers.add(new CurrentUserArgumentResolver());
    }

    @Override
    public void addCorsMappings(CorsRegistry registry) {
        registry.addMapping("/api/**")
                .allowedOrigins(allowedOrigins)
                .allowedMethods("GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS")
                .allowedHeaders("*");
    }

    @Bean
    public PasswordEncoder passwordEncoder() {
        return new BCryptPasswordEncoder();
    }

    /** Horloge unique : "aujourd'hui" est calculé dans le fuseau du restaurant. */
    @Bean
    public Clock clock(@Value("${clickpick.timezone:Africa/Tunis}") String timezone) {
        return Clock.system(ZoneId.of(timezone));
    }
}
