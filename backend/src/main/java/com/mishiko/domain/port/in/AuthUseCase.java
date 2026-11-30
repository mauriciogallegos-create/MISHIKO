package com.mishiko.domain.port.in;

import com.mishiko.domain.model.Usuario;

public interface AuthUseCase {

    record RegisterCommand(String nombre, String apellido, String email, String password, String telefono) {}

    record LoginCommand(String email, String password) {}

    record AuthResult(String token, String tipo, Long id, String email, String nombre, String apellido, String rol) {}

    AuthResult register(RegisterCommand command);

    AuthResult login(LoginCommand command);

    Usuario getUsuarioByEmail(String email);
}
