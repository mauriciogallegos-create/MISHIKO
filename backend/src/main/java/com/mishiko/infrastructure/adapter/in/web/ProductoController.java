package com.mishiko.infrastructure.adapter.in.web;

import com.mishiko.domain.model.Restaurante;
import com.mishiko.domain.port.in.ProductoUseCase;
import com.mishiko.infrastructure.adapter.in.web.dto.CategoriaResponse;
import com.mishiko.infrastructure.adapter.in.web.dto.ProductoResponse;
import com.mishiko.infrastructure.adapter.in.web.mapper.WebDtoMapper;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;

@RestController
@RequiredArgsConstructor
public class ProductoController {

    private final ProductoUseCase productoUseCase;
    private final WebDtoMapper mapper;

    public record RestauranteMenu(String nombre, String descripcion, String logoUrl) {}

    @GetMapping("/productos")
    public ResponseEntity<List<ProductoResponse>> getProductos(
            @RequestParam(defaultValue = "1") Long restauranteId,
            @RequestParam(required = false) String nombre) {
        var productos = (nombre != null && !nombre.isBlank())
                ? productoUseCase.buscarProductos(restauranteId, nombre)
                : productoUseCase.getProductosByRestaurante(restauranteId);
        return ResponseEntity.ok(productos.stream().map(mapper::toProductoResponse).collect(Collectors.toList()));
    }

    @GetMapping("/productos/{id}")
    public ResponseEntity<ProductoResponse> getProductoById(@PathVariable Long id) {
        return ResponseEntity.ok(mapper.toProductoResponse(productoUseCase.getProductoById(id)));
    }

    @GetMapping("/categorias")
    public ResponseEntity<List<CategoriaResponse>> getCategorias(
            @RequestParam(defaultValue = "1") Long restauranteId) {
        return ResponseEntity.ok(productoUseCase.getCategoriasByRestaurante(restauranteId)
                .stream().map(mapper::toCategoriaResponse).collect(Collectors.toList()));
    }

    @GetMapping("/menu")
    public ResponseEntity<Map<String, Object>> getMenu(
            @RequestParam(defaultValue = "1") Long restauranteId,
            @RequestParam(required = false) Integer mesa) {
        Restaurante restaurante = productoUseCase.getRestauranteActivo(restauranteId);
        List<CategoriaResponse> categorias = productoUseCase.getCategoriasByRestaurante(restauranteId)
                .stream().map(mapper::toCategoriaResponse).collect(Collectors.toList());
        List<ProductoResponse> productos = productoUseCase.getMenuPorCategoria(restauranteId)
                .stream().map(mapper::toProductoResponse).collect(Collectors.toList());
        return ResponseEntity.ok(Map.of(
                "restauranteId", restauranteId,
                "restaurante", new RestauranteMenu(restaurante.getNombre(), restaurante.getDescripcion(), restaurante.getLogoUrl()),
                "mesa", mesa != null ? mesa : 0,
                "categorias", categorias,
                "productos", productos
        ));
    }
}
