package com.mishiko.infrastructure.config;

import com.mishiko.domain.model.RolNombre;
import com.mishiko.infrastructure.adapter.out.persistence.entity.*;
import com.mishiko.infrastructure.adapter.out.persistence.repository.*;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.boot.CommandLineRunner;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.util.List;

@Slf4j
@Component
@RequiredArgsConstructor
public class DatabaseSeeder implements CommandLineRunner {

    private final RolJpaRepository rolRepository;
    private final UsuarioJpaRepository usuarioRepository;
    private final RestauranteJpaRepository restauranteRepository;
    private final MesaJpaRepository mesaRepository;
    private final CategoriaJpaRepository categoriaRepository;
    private final ProductoJpaRepository productoRepository;
    private final PreferenciasMascotaJpaRepository preferenciasMascotaRepository;
    private final PasswordEncoder passwordEncoder;

    @Override
    @Transactional
    public void run(String... args) {
        log.info("Verificando datos iniciales del sistema (H2 Database)...");

        RolEntity rolAdmin = obtenerOCrearRol(RolNombre.ADMIN, "Administrador del sistema");
        RolEntity rolPersonal = obtenerOCrearRol(RolNombre.PERSONAL, "Personal de atención");
        RolEntity rolCocina = obtenerOCrearRol(RolNombre.COCINA, "Personal de cocina");
        obtenerOCrearRol(RolNombre.CLIENTE, "Cliente del restaurante");

        RestauranteEntity restaurante = restauranteRepository.findById(1L).orElseGet(() -> {
            RestauranteEntity r = RestauranteEntity.builder()
                    .nombre("MISHIKO")
                    .descripcion("Restaurante tradicional y fusión con atención inteligente")
                    .direccion("Av. La Marina 1234, San Miguel, Lima")
                    .telefono("+51 987 654 321")
                    .email("contacto@mishiko.pe")
                    .logoUrl("assets/logo.png")
                    .activo(true)
                    .build();
            return restauranteRepository.save(r);
        });

        if (usuarioRepository.findByEmail("admin@mishiko.com").isEmpty()) {
            UsuarioEntity admin = UsuarioEntity.builder()
                    .nombre("Admin")
                    .apellido("MISHIKO")
                    .email("admin@mishiko.com")
                    .password(passwordEncoder.encode("admin123"))
                    .telefono("+51 999 000 001")
                    .activo(true)
                    .rol(rolAdmin)
                    .restaurante(restaurante)
                    .build();
            UsuarioEntity adminGuardado = usuarioRepository.save(admin);

            PreferenciasMascotaEntity pref = PreferenciasMascotaEntity.builder()
                    .nombreMascota("Michi")
                    .colorPelaje("naranja")
                    .vozSeleccionada(null)
                    .volumen(new BigDecimal("0.9"))
                    .vozActiva(true)
                    .mostrarMascota(true)
                    .usuario(adminGuardado)
                    .build();
            preferenciasMascotaRepository.save(pref);
            log.info("Usuario administrador creado: admin@mishiko.com / admin123");
        }

        if (usuarioRepository.findByEmail("mesero@mishiko.com").isEmpty()) {
            UsuarioEntity mesero = UsuarioEntity.builder()
                    .nombre("Carlos")
                    .apellido("Mesero")
                    .email("mesero@mishiko.com")
                    .password(passwordEncoder.encode("admin123"))
                    .telefono("+51 999 000 002")
                    .activo(true)
                    .rol(rolPersonal)
                    .restaurante(restaurante)
                    .build();
            usuarioRepository.save(mesero);
        }

        if (usuarioRepository.findByEmail("cocina@mishiko.com").isEmpty()) {
            UsuarioEntity cocinero = UsuarioEntity.builder()
                    .nombre("Pedro")
                    .apellido("Chef")
                    .email("cocina@mishiko.com")
                    .password(passwordEncoder.encode("admin123"))
                    .telefono("+51 999 000 003")
                    .activo(true)
                    .rol(rolCocina)
                    .restaurante(restaurante)
                    .build();
            usuarioRepository.save(cocinero);
        }

        if (mesaRepository.count() == 0) {
            mesaRepository.saveAll(List.of(
                    MesaEntity.builder().numero(1).descripcion("Salón Principal - Ventana").capacidad(4).disponible(true).restaurante(restaurante).build(),
                    MesaEntity.builder().numero(2).descripcion("Salón Principal - Centro").capacidad(2).disponible(true).restaurante(restaurante).build(),
                    MesaEntity.builder().numero(3).descripcion("Terraza").capacidad(6).disponible(true).restaurante(restaurante).build(),
                    MesaEntity.builder().numero(4).descripcion("Zona VIP").capacidad(4).disponible(true).restaurante(restaurante).build()
            ));
            log.info("4 mesas registradas.");
        }

        if (categoriaRepository.count() == 0) {
            CategoriaEntity catEntradas = categoriaRepository.save(CategoriaEntity.builder()
                    .nombre("Entradas")
                    .descripcion("Aperitivos y entradas peruanas tradicionales")
                    .ordenDisplay(1)
                    .activa(true)
                    .restaurante(restaurante)
                    .build());

            CategoriaEntity catFondos = categoriaRepository.save(CategoriaEntity.builder()
                    .nombre("Platos Principales")
                    .descripcion("Platos de fondo con el auténtico sabor peruano")
                    .ordenDisplay(2)
                    .activa(true)
                    .restaurante(restaurante)
                    .build());

            CategoriaEntity catBebidas = categoriaRepository.save(CategoriaEntity.builder()
                    .nombre("Bebidas")
                    .descripcion("Refrescos naturales, cócteles y bebidas frías")
                    .ordenDisplay(3)
                    .activa(true)
                    .restaurante(restaurante)
                    .build());

            CategoriaEntity catPostres = categoriaRepository.save(CategoriaEntity.builder()
                    .nombre("Postres")
                    .descripcion("Postres típicos y dulces artesanales")
                    .ordenDisplay(4)
                    .activa(true)
                    .restaurante(restaurante)
                    .build());

            productoRepository.saveAll(List.of(
                    ProductoEntity.builder().nombre("Ceviche Clásico").descripcion("Pescado fresco del día marinado en zumo de limón, cebolla morada, ají limo, camote y choclo.").precio(new BigDecimal("28.00")).costo(new BigDecimal("10.50")).estacion("Entradas").alergenos("Pescado").disponible(true).tiempoPreparacion(15).ordenDisplay(1).categoria(catEntradas).restaurante(restaurante).build(),
                    ProductoEntity.builder().nombre("Gyoza de Cerdo al Vapor").descripcion("Empanaditas japonesas al vapor rellenas de cerdo y shiitake con salsa ponzu cítrica.").precio(new BigDecimal("14.00")).costo(new BigDecimal("5.20")).estacion("Vapor / Caliente").stockPorciones(24).alergenos("Gluten, Soya").disponible(true).tiempoPreparacion(10).ordenDisplay(2).imagenUrl("assets/platos/dish_gyozas_sides_1795023067570.jpg").categoria(catEntradas).restaurante(restaurante).build(),
                    ProductoEntity.builder().nombre("Causa Limeña de Pollo").descripcion("Suave masa de papa amarilla sazonada con ají amarillo y limón, rellena de pechuga de pollo deshilachada y palta.").precio(new BigDecimal("18.00")).costo(new BigDecimal("6.40")).estacion("Entradas").alergenos("Huevo").disponible(true).tiempoPreparacion(10).ordenDisplay(3).categoria(catEntradas).restaurante(restaurante).build(),
                    ProductoEntity.builder().nombre("Papa a la Huancaína").descripcion("Rodajas de papa sancochada bañadas en crema de queso fresco y ají amarillo, acompañadas de huevo duro y aceituna.").precio(new BigDecimal("15.00")).costo(new BigDecimal("4.80")).estacion("Entradas").alergenos("Lácteos, Huevo").disponible(true).tiempoPreparacion(10).ordenDisplay(4).categoria(catEntradas).restaurante(restaurante).build(),

                    ProductoEntity.builder().nombre("Lomo Saltado").descripcion("Tiras de lomo fino salteadas al wok con cebolla, tomate y ají amarillo, servidas con papas fritas crocantes y arroz con choclo.").precio(new BigDecimal("38.00")).costo(new BigDecimal("15.00")).estacion("Estación Caliente").alergenos("Soya").disponible(true).tiempoPreparacion(20).ordenDisplay(1).categoria(catFondos).restaurante(restaurante).build(),
                    ProductoEntity.builder().nombre("Ramen Criollo Fusión").descripcion("Caldo concentrado por 14 horas con ají panca, panceta de cerdo sellada, huevo ajitama y fideos alcalinos.").precio(new BigDecimal("32.00")).costo(new BigDecimal("11.20")).estacion("Estación Caliente").stockPorciones(18).alergenos("Gluten, Huevo, Soya").disponible(true).tiempoPreparacion(15).ordenDisplay(2).imagenUrl("assets/platos/dish_tonkotsu_ramen_1795023067772.jpg").categoria(catFondos).restaurante(restaurante).build(),
                    ProductoEntity.builder().nombre("Michi Smash Burger Doble").descripcion("Doble medallón de res angus smash, queso cheddar fundido artesanal y salsa secreta de la casa.").precio(new BigDecimal("28.50")).costo(new BigDecimal("10.20")).estacion("Estación Caliente").stockPorciones(25).alergenos("Gluten, Lácteos").disponible(true).tiempoPreparacion(15).ordenDisplay(3).imagenUrl("assets/platos/dish_smash_burger_1795023066416.jpg").categoria(catFondos).restaurante(restaurante).build(),
                    ProductoEntity.builder().nombre("Ají de Gallina").descripcion("Pechuga de pollo deshilachada en una crema untuosa de ají amarillo, nueces y leche, servida sobre papas y arroz.").precio(new BigDecimal("26.00")).costo(new BigDecimal("9.10")).estacion("Estación Caliente").alergenos("Lácteos, Nueces").disponible(true).tiempoPreparacion(15).ordenDisplay(4).categoria(catFondos).restaurante(restaurante).build(),
                    ProductoEntity.builder().nombre("Arroz con Mariscos").descripcion("Arroz criollo cocido en caldo concentrado de mariscos con calamares, langostinos, pulpo y conchas de abanico.").precio(new BigDecimal("35.00")).costo(new BigDecimal("13.80")).estacion("Estación Caliente").alergenos("Mariscos").disponible(true).tiempoPreparacion(20).ordenDisplay(5).categoria(catFondos).restaurante(restaurante).build(),
                    ProductoEntity.builder().nombre("Seco de Res con Frijoles").descripcion("Carne de res tierna macerada en chicha de jora y culantro, acompañada de frijoles canarios y arroz blanco.").precio(new BigDecimal("32.00")).costo(new BigDecimal("11.50")).estacion("Estación Caliente").disponible(true).tiempoPreparacion(25).ordenDisplay(6).categoria(catFondos).restaurante(restaurante).build(),

                    ProductoEntity.builder().nombre("Limonada de Hierbabuena").descripcion("Limonada natural fría con hierbabuena fresca y hielo picado.").precio(new BigDecimal("8.00")).costo(new BigDecimal("2.10")).estacion("Barra").disponible(true).tiempoPreparacion(5).ordenDisplay(1).imagenUrl("assets/platos/drink_pisco_lemonade_1795023068488.jpg").categoria(catBebidas).restaurante(restaurante).build(),
                    ProductoEntity.builder().nombre("Chicha Morada Clásica (1L)").descripcion("Bebida tradicional elaborada con maíz morado hervido con piña, manzana, canela y clavo de olor, con toque de limón.").precio(new BigDecimal("12.00")).costo(new BigDecimal("3.40")).estacion("Barra").disponible(true).tiempoPreparacion(5).ordenDisplay(2).categoria(catBebidas).restaurante(restaurante).build(),
                    ProductoEntity.builder().nombre("Pisco Sour Clásico").descripcion("Cóctel emblemático a base de pisco quebranta, zumo de limón recién exprimido, jarabe de goma y clara de huevo.").precio(new BigDecimal("22.00")).costo(new BigDecimal("6.80")).estacion("Barra").alergenos("Huevo").disponible(true).tiempoPreparacion(5).ordenDisplay(3).categoria(catBebidas).restaurante(restaurante).build(),

                    ProductoEntity.builder().nombre("Suspiro a la Limeña").descripcion("Tradicional manjar blanco de yemas cubierto con merengue al oporto y espolvoreado con canela molida.").precio(new BigDecimal("14.00")).costo(new BigDecimal("4.20")).estacion("Repostería").alergenos("Lácteos, Huevo").disponible(true).tiempoPreparacion(5).ordenDisplay(1).categoria(catPostres).restaurante(restaurante).build(),
                    ProductoEntity.builder().nombre("Combinado Criollo").descripcion("La combinación perfecta de Mazamorra Morada tradicional y Arroz con Leche cremoso.").precio(new BigDecimal("12.00")).costo(new BigDecimal("3.60")).estacion("Repostería").alergenos("Lácteos").disponible(true).tiempoPreparacion(5).ordenDisplay(2).categoria(catPostres).restaurante(restaurante).build()
            ));
            log.info("12 productos iniciales registrados.");
        }

        log.info("Datos iniciales verificados con éxito en la base de datos.");
    }

    private RolEntity obtenerOCrearRol(RolNombre nombre, String descripcion) {
        return rolRepository.findByNombre(nombre).orElseGet(() ->
                rolRepository.save(RolEntity.builder().nombre(nombre).descripcion(descripcion).build())
        );
    }
}
