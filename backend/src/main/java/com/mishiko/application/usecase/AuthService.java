package com.mishiko.application.usecase;

import com.mishiko.domain.exception.ReglaNegocioException;
import com.mishiko.domain.model.Rol;
import com.mishiko.domain.model.RolNombre;
import com.mishiko.domain.model.Usuario;
import com.mishiko.domain.port.in.AuthUseCase;
import com.mishiko.domain.port.out.AuthenticatorPort;
import com.mishiko.domain.port.out.PasswordEncoderPort;
import com.mishiko.domain.port.out.RolRepositoryPort;
import com.mishiko.domain.port.out.TokenGeneratorPort;
import com.mishiko.domain.port.out.TransactionPort;
import com.mishiko.domain.port.out.UsuarioRepositoryPort;

import java.util.List;

public class AuthService implements AuthUseCase {

    private final UsuarioRepositoryPort usuarioRepository;
    private final RolRepositoryPort rolRepository;
    private final PasswordEncoderPort passwordEncoder;
    private final AuthenticatorPort authenticator;
    private final TokenGeneratorPort tokenGenerator;
    private final TransactionPort transactionPort;

    public AuthService(
            UsuarioRepositoryPort usuarioRepository,
            RolRepositoryPort rolRepository,
            PasswordEncoderPort passwordEncoder,
            AuthenticatorPort authenticator,
            TokenGeneratorPort tokenGenerator,
            TransactionPort transactionPort) {
        this.usuarioRepository = usuarioRepository;
        this.rolRepository = rolRepository;
        this.passwordEncoder = passwordEncoder;
        this.authenticator = authenticator;
        this.tokenGenerator = tokenGenerator;
        this.transactionPort = transactionPort;
    }

    @Override
    public AuthResult register(RegisterCommand command) {
        return transactionPort.execute(() -> {
            if (usuarioRepository.existsByEmail(command.email())) {
                throw new ReglaNegocioException("Ya existe un usuario con el email: " + command.email());
            }

            Rol rolCliente = rolRepository.findByNombre(RolNombre.CLIENTE)
                    .orElseThrow(() -> new RuntimeException("Rol CLIENTE no encontrado. Inicialice la base de datos."));

            Usuario usuario = Usuario.builder()
                    .nombre(command.nombre())
                    .apellido(command.apellido())
                    .email(command.email())
                    .password(passwordEncoder.encode(command.password()))
                    .telefono(command.telefono())
                    .rol(rolCliente)
                    .activo(true)
                    .build();

            Usuario saved = usuarioRepository.save(usuario);
            String token = tokenGenerator.generateToken(
                    saved.getEmail(),
                    List.of("ROLE_" + rolCliente.getNombre().name())
            );
            return buildAuthResult(token, saved);
        });
    }

    @Override
    public AuthResult login(LoginCommand command) {
        return transactionPort.executeReadOnly(() -> {
            List<String> roles = authenticator.authenticate(command.email(), command.password());
            String token = tokenGenerator.generateToken(command.email(), roles);
            Usuario usuario = usuarioRepository.findByEmail(command.email())
                    .orElseThrow(() -> new RuntimeException("Usuario no encontrado"));
            return buildAuthResult(token, usuario);
        });
    }

    @Override
    public Usuario getUsuarioByEmail(String email) {
        return transactionPort.executeReadOnly(() ->
                usuarioRepository.findByEmail(email)
                        .orElseThrow(() -> new RuntimeException("Usuario no encontrado")));
    }

    private AuthResult buildAuthResult(String token, Usuario usuario) {
        return new AuthResult(
                token,
                "Bearer",
                usuario.getId(),
                usuario.getEmail(),
                usuario.getNombre(),
                usuario.getApellido(),
                usuario.getRol().getNombre().name()
        );
    }
}
