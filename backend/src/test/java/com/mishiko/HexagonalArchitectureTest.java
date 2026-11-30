package com.mishiko;

import org.junit.jupiter.api.Test;

import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.List;
import java.util.stream.Stream;

import static org.junit.jupiter.api.Assertions.assertTrue;

class HexagonalArchitectureTest {

    private static final Path BASE_JAVA = Path.of("src/main/java/com/mishiko");

    private static final List<String> FORBIDDEN_CORE_IMPORTS = List.of(
            "com.mishiko.infrastructure.",
            "org.springframework.",
            "jakarta.",
            "org.hibernate.",
            "com.itextpdf.",
            "com.google.zxing.",
            "javax.imageio."
    );

    @Test
    void domainLayerMustNotDependOnApplicationOrInfrastructureOrFrameworks() throws IOException {
        List<String> violations = findForbiddenImports(BASE_JAVA.resolve("domain"),
                concat(FORBIDDEN_CORE_IMPORTS, List.of("com.mishiko.application.")));
        assertTrue(violations.isEmpty(), "Violaciones en domain:\n" + String.join("\n", violations));
    }

    @Test
    void applicationLayerMustNotDependOnInfrastructureOrFrameworks() throws IOException {
        List<String> violations = findForbiddenImports(BASE_JAVA.resolve("application"), FORBIDDEN_CORE_IMPORTS);
        assertTrue(violations.isEmpty(), "Violaciones en application:\n" + String.join("\n", violations));
    }

    @Test
    void webAdaptersMustNotDependDirectlyOnPersistenceOrOutputAdapters() throws IOException {
        List<String> violations = findForbiddenImports(
                BASE_JAVA.resolve("infrastructure/adapter/in/web"),
                List.of(
                        "com.mishiko.infrastructure.adapter.out.",
                        "com.mishiko.application."
                )
        );
        assertTrue(violations.isEmpty(), "Controladores acoplados a salida/aplicación:\n" + String.join("\n", violations));
    }

    private List<String> findForbiddenImports(Path root, List<String> forbiddenPrefixes) throws IOException {
        if (!Files.exists(root)) {
            return List.of("No existe el directorio: " + root.toAbsolutePath());
        }
        try (Stream<Path> files = Files.walk(root)) {
            return files
                    .filter(p -> p.toString().endsWith(".java"))
                    .flatMap(file -> {
                        try {
                            return Files.readAllLines(file).stream()
                                    .map(String::trim)
                                    .filter(line -> line.startsWith("import "))
                                    .filter(line -> forbiddenPrefixes.stream().anyMatch(line::contains))
                                    .map(line -> file + " -> " + line);
                        } catch (IOException e) {
                            return Stream.of(file + " -> error leyendo archivo: " + e.getMessage());
                        }
                    })
                    .toList();
        }
    }

    private List<String> concat(List<String> a, List<String> b) {
        return Stream.concat(a.stream(), b.stream()).toList();
    }
}
