package com.mishiko.infrastructure.config;

import com.mishiko.application.usecase.*;
import com.mishiko.domain.port.in.*;
import com.mishiko.domain.port.out.*;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

@Configuration
public class UseCaseConfig {

    @Bean
    public AuthUseCase authUseCase(
            UsuarioRepositoryPort usuarioRepository,
            RolRepositoryPort rolRepository,
            PasswordEncoderPort passwordEncoder,
            AuthenticatorPort authenticator,
            TokenGeneratorPort tokenGenerator,
            TransactionPort transactionPort) {
        return new AuthService(usuarioRepository, rolRepository, passwordEncoder, authenticator, tokenGenerator, transactionPort);
    }

    @Bean
    public PedidoUseCase pedidoUseCase(
            PedidoRepositoryPort pedidoRepository,
            ProductoRepositoryPort productoRepository,
            MesaRepositoryPort mesaRepository,
            UsuarioRepositoryPort usuarioRepository,
            TransactionPort transactionPort,
            EventStreamPort eventStreamPort) {
        return new PedidoService(pedidoRepository, productoRepository, mesaRepository, usuarioRepository, transactionPort, eventStreamPort);
    }

    @Bean
    public CajaUseCase cajaUseCase(
            PedidoRepositoryPort pedidoRepository,
            MesaRepositoryPort mesaRepository,
            EventStreamPort eventStreamPort,
            TransactionPort transactionPort) {
        return new CajaService(pedidoRepository, mesaRepository, eventStreamPort, transactionPort);
    }

    @Bean
    public ProductoUseCase productoUseCase(
            ProductoRepositoryPort productoRepository,
            CategoriaRepositoryPort categoriaRepository,
            RestauranteRepositoryPort restauranteRepository,
            TransactionPort transactionPort) {
        return new ProductoService(productoRepository, categoriaRepository, restauranteRepository, transactionPort);
    }

    @Bean
    public MesaUseCase mesaUseCase(
            MesaRepositoryPort mesaRepository,
            RestauranteRepositoryPort restauranteRepository,
            PedidoRepositoryPort pedidoRepository,
            QrCodePort qrCodePort,
            TransactionPort transactionPort) {
        return new MesaService(mesaRepository, restauranteRepository, pedidoRepository, qrCodePort, transactionPort);
    }

    @Bean
    public ComprobanteUseCase comprobanteUseCase(
            PedidoRepositoryPort pedidoRepository,
            ComprobanteRepositoryPort comprobanteRepository,
            ComprobantePdfPort comprobantePdfPort,
            TransactionPort transactionPort) {
        return new ComprobanteService(pedidoRepository, comprobanteRepository, comprobantePdfPort, transactionPort);
    }

    @Bean
    public MascotaUseCase mascotaUseCase(
            PreferenciasMascotaRepositoryPort prefRepository,
            UsuarioRepositoryPort usuarioRepository,
            TransactionPort transactionPort) {
        return new MascotaService(prefRepository, usuarioRepository, transactionPort);
    }

    @Bean
    public MichiChatUseCase michiChatUseCase(
            ProductoRepositoryPort productoRepository,
            TransactionPort transactionPort) {
        return new MichiChatService(productoRepository, transactionPort);
    }

    @Bean
    public ProductoImagenUseCase productoImagenUseCase(ImagenStoragePort imagenStoragePort) {
        return new ProductoImagenService(imagenStoragePort);
    }
}
