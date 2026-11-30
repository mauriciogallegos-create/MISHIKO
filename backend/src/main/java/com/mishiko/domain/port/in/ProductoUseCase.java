package com.mishiko.domain.port.in;

import com.mishiko.domain.model.Categoria;
import com.mishiko.domain.model.Producto;
import com.mishiko.domain.model.Restaurante;

import java.util.List;
import java.util.Map;

public interface ProductoUseCase {

    List<Producto> getProductosByRestaurante(Long restauranteId);

    Producto getProductoById(Long id);

    List<Producto> buscarProductos(Long restauranteId, String nombre);

    List<Categoria> getCategoriasByRestaurante(Long restauranteId);

    Restaurante getRestauranteActivo(Long id);

    List<Producto> getMenuPorCategoria(Long restauranteId);

    List<Producto> getTodosProductos(Long restauranteId);

    List<Categoria> getAllCategoriasAdmin(Long restauranteId);

    Categoria crearCategoria(Long restauranteId, String nombre, String descripcion, Integer ordenDisplay);

    Categoria actualizarCategoria(Long id, Map<String, Object> body);

    Categoria toggleActivaCategoria(Long id);

    void eliminarCategoria(Long id);

    Producto crearProducto(Map<String, Object> body);

    Producto actualizarProducto(Long id, Map<String, Object> body);

    void eliminarProducto(Long id);
}
