package com.mishiko.infrastructure.config;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Configuration;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.servlet.config.annotation.CorsRegistry;
import org.springframework.web.servlet.config.annotation.PathMatchConfigurer;
import org.springframework.web.servlet.config.annotation.ResourceHandlerRegistry;
import org.springframework.web.servlet.config.annotation.ViewControllerRegistry;
import org.springframework.web.servlet.config.annotation.WebMvcConfigurer;

import java.nio.file.Path;

@Configuration
public class WebMvcConfig implements WebMvcConfigurer {

    @Value("${mishiko.upload.dir}")
    private String uploadDir;

    @Override
    public void configurePathMatch(PathMatchConfigurer configurer) {
        configurer.addPathPrefix("/api", c -> c.isAnnotationPresent(RestController.class));
    }

    @Override
    public void addCorsMappings(CorsRegistry registry) {
        registry.addMapping("/**")
                .allowedOrigins(
                        "http://localhost:3000",
                        "http://127.0.0.1:5500",
                        "http://localhost:5500",
                        "http://localhost:8080"
                )
                .allowedMethods("GET", "POST", "PUT", "DELETE", "OPTIONS", "PATCH")
                .allowedHeaders("*")
                .allowCredentials(true)
                .maxAge(3600);
    }

    @Override
    public void addViewControllers(ViewControllerRegistry registry) {
        registry.addRedirectViewController("/api/h2-console", "/h2-console");
        registry.addRedirectViewController("/api/h2-console/", "/h2-console/");
    }

    @Override
    public void addResourceHandlers(ResourceHandlerRegistry registry) {
        String ubicacion = Path.of(uploadDir).toAbsolutePath().normalize().toUri().toString();
        String uploadPath = ubicacion.endsWith("/") ? ubicacion : ubicacion + "/";

        registry.addResourceHandler("/uploads/**")
                .addResourceLocations(uploadPath);
        registry.addResourceHandler("/api/uploads/**")
                .addResourceLocations(uploadPath);

        // Mapear recursos estáticos tanto en la raíz como con prefijo /api/
        registry.addResourceHandler("/assets/**")
                .addResourceLocations("classpath:/static/assets/");
        registry.addResourceHandler("/api/assets/**")
                .addResourceLocations("classpath:/static/assets/");

        registry.addResourceHandler("/css/**")
                .addResourceLocations("classpath:/static/css/");
        registry.addResourceHandler("/api/css/**")
                .addResourceLocations("classpath:/static/css/");

        registry.addResourceHandler("/js/**")
                .addResourceLocations("classpath:/static/js/");
        registry.addResourceHandler("/api/js/**")
                .addResourceLocations("classpath:/static/js/");

        registry.addResourceHandler("/src/**")
                .addResourceLocations("classpath:/static/src/");
        registry.addResourceHandler("/api/src/**")
                .addResourceLocations("classpath:/static/src/");

        registry.addResourceHandler("/admin/**")
                .addResourceLocations("classpath:/static/admin/");
        registry.addResourceHandler("/api/admin/**")
                .addResourceLocations("classpath:/static/admin/");

        registry.addResourceHandler("/cocina/**")
                .addResourceLocations("classpath:/static/cocina/");
        registry.addResourceHandler("/api/cocina/**")
                .addResourceLocations("classpath:/static/cocina/");

        registry.addResourceHandler("/mascota/**")
                .addResourceLocations("classpath:/static/mascota/");
        registry.addResourceHandler("/api/mascota/**")
                .addResourceLocations("classpath:/static/mascota/");

        registry.addResourceHandler("/api/**")
                .addResourceLocations("classpath:/static/");
        registry.addResourceHandler("/**")
                .addResourceLocations("classpath:/static/");
    }
}
