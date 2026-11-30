package com.mishiko;

import com.mishiko.application.usecase.PedidoService;
import com.mishiko.domain.exception.ReglaNegocioException;
import com.mishiko.domain.model.*;
import com.mishiko.domain.port.in.PedidoUseCase;
import com.mishiko.domain.port.out.*;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.math.BigDecimal;
import java.util.List;
import java.util.Optional;
import java.util.function.Supplier;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class PedidoServiceTest {

    @Mock
    private PedidoRepositoryPort pedidoRepository;
    @Mock
    private ProductoRepositoryPort productoRepository;
    @Mock
    private MesaRepositoryPort mesaRepository;
    @Mock
    private UsuarioRepositoryPort usuarioRepository;

    private PedidoService pedidoService;

    @BeforeEach
    void setUp() {
        TransactionPort directTx = new TransactionPort() {
            @Override
            public <T> T execute(Supplier<T> action) {
                return action.get();
            }

            @Override
            public <T> T executeReadOnly(Supplier<T> action) {
                return action.get();
            }

            @Override
            public void executeVoid(Runnable action) {
                action.run();
            }
        };
        pedidoService = new PedidoService(pedidoRepository, productoRepository, mesaRepository, usuarioRepository, directTx);
    }

    @Test
    void crearPedidoCalculaTotalesYNumeroPedido() {
        Restaurante rest = Restaurante.builder().id(1L).nombre("MISHIKO").activo(true).build();
        Mesa mesa = Mesa.builder().id(1L).numero(1).disponible(true).restaurante(rest).build();
        Producto prod = Producto.builder().id(10L).nombre("Ceviche").precio(new BigDecimal("20.00")).disponible(true).restaurante(rest).build();

        when(mesaRepository.buscarParaCrearPedido(1L)).thenReturn(Optional.of(mesa));
        when(productoRepository.findById(10L)).thenReturn(Optional.of(prod));
        when(pedidoRepository.save(any(Pedido.class))).thenAnswer(inv -> {
            Pedido p = inv.getArgument(0);
            if (p.getId() == null) {
                p.setId(42L);
            }
            return p;
        });

        var cmd = new PedidoUseCase.CrearPedidoCommand(
                1L, 1L, null, "Ana", "Sin picante",
                List.of(new PedidoUseCase.ItemCommand(10L, 2, null))
        );

        Pedido creado = pedidoService.crearPedido(cmd);

        assertEquals(new BigDecimal("40.00"), creado.getSubtotal());
        assertEquals(new BigDecimal("7.20"), creado.getIgv());
        assertEquals(new BigDecimal("47.20"), creado.getTotal());
        assertEquals("PED-16", creado.getNumeroPedido());
        assertEquals(EstadoPedidoEnum.PENDIENTE, creado.getEstado());
    }

    @Test
    void actualizarEstadoRechazaTransicionInvalida() {
        Pedido pedido = Pedido.builder()
                .id(1L)
                .numeroPedido("PED-1")
                .estado(EstadoPedidoEnum.PENDIENTE)
                .build();
        when(pedidoRepository.buscarParaActualizarEstado(1L)).thenReturn(Optional.of(pedido));

        var cmd = new PedidoUseCase.ActualizarEstadoCommand("ENTREGADO", "Saltando estados", null);

        assertThrows(ReglaNegocioException.class, () -> pedidoService.actualizarEstado(1L, cmd));
    }
}
