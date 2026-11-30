package com.mishiko.application.usecase;

import com.mishiko.domain.exception.RecursoNoEncontradoException;
import com.mishiko.domain.exception.ReglaNegocioException;
import com.mishiko.domain.model.Categoria;
import com.mishiko.domain.model.Producto;
import com.mishiko.domain.model.Restaurante;
import com.mishiko.domain.port.in.ProductoUseCase;
import com.mishiko.domain.port.out.CategoriaRepositoryPort;
import com.mishiko.domain.port.out.ProductoRepositoryPort;
import com.mishiko.domain.port.out.RestauranteRepositoryPort;
import com.mishiko.domain.port.out.TransactionPort;

import java.math.BigDecimal;
import java.util.List;
import java.util.Map;

public class ProductoService implements ProductoUseCase {

    private final ProductoRepositoryPort productoRepository;
    private final CategoriaRepositoryPort categoriaRepository;
    private final RestauranteRepositoryPort restauranteRepository;
    private final TransactionPort transactionPort;

    public ProductoService(
            ProductoRepositoryPort productoRepository,
            CategoriaRepositoryPort categoriaRepository,
            RestauranteRepositoryPort restauranteRepository,
            TransactionPort transactionPort) {
        this.productoRepository = productoRepository;
        this.categoriaRepository = categoriaRepository;
        this.restauranteRepository = restauranteRepository;
        this.transactionPort = transactionPort;
    }

    @Override
    public List<Producto> getProductosByRestaurante(Long restauranteId) {
        return transactionPort.executeReadOnly(() ->
                productoRepository.findByRestauranteIdAndDisponibleTrue(restauranteId));
    }

    @Override
    public Producto getProductoById(Long id) {
        return transactionPort.executeReadOnly(() ->
                productoRepository.findById(id)
                        .orElseThrow(() -> new RecursoNoEncontradoException("Producto", id)));
    }

    @Override
    public List<Producto> buscarProductos(Long restauranteId, String nombre) {
        return transactionPort.executeReadOnly(() ->
                productoRepository.findByRestauranteIdAndNombreContainingIgnoreCase(restauranteId, nombre));
    }

    @Override
    public List<Categoria> getCategoriasByRestaurante(Long restauranteId) {
        return transactionPort.executeReadOnly(() ->
                categoriaRepository.findByRestauranteIdAndActivaTrueOrderByOrdenDisplayAsc(restauranteId));
    }

    @Override
    public Restaurante getRestauranteActivo(Long id) {
        return transactionPort.executeReadOnly(() -> getRestauranteActivoInternal(id));
    }

    @Override
    public List<Producto> getMenuPorCategoria(Long restauranteId) {
        return transactionPort.executeReadOnly(() ->
                productoRepository.findByRestauranteIdAndCategoriaActivaTrueOrderByOrdenDisplayAscIdAsc(restauranteId));
    }

    @Override
    public List<Producto> getTodosProductos(Long restauranteId) {
        return transactionPort.executeReadOnly(() ->
                productoRepository.findByRestauranteId(restauranteId));
    }

    @Override
    public List<Categoria> getAllCategoriasAdmin(Long restauranteId) {
        return transactionPort.executeReadOnly(() ->
                categoriaRepository.findByRestauranteIdOrderByOrdenDisplayAscIdAsc(restauranteId));
    }

    @Override
    public Categoria crearCategoria(Long restauranteId, String nombre, String descripcion, Integer ordenDisplay) {
        return transactionPort.execute(() -> {
            Restaurante restaurante = getRestauranteActivoInternal(restauranteId);
            String nombreCategoria = nombre.trim();
            if (categoriaRepository.existsByRestauranteIdAndNombreIgnoreCase(restauranteId, nombreCategoria)) {
                throw new ReglaNegocioException("Ya existe una categoría con este nombre");
            }
            Categoria categoria = Categoria.builder()
                    .nombre(nombreCategoria)
                    .descripcion(descripcion != null ? descripcion.trim() : null)
                    .ordenDisplay(ordenDisplay != null ? ordenDisplay : 0)
                    .activa(true)
                    .restaurante(restaurante)
                    .build();
            return categoriaRepository.save(categoria);
        });
    }

    @Override
    public Categoria actualizarCategoria(Long id, Map<String, Object> body) {
        return transactionPort.execute(() -> {
            Categoria cat = categoriaRepository.findById(id)
                    .orElseThrow(() -> new RecursoNoEncontradoException("Categoría", id));

            if (body.containsKey("nombre")) {
                String nuevoNombre = body.get("nombre").toString().trim();
                if (categoriaRepository.existsByRestauranteIdAndNombreIgnoreCaseAndIdNot(
                        cat.getRestaurante().getId(), nuevoNombre, id)) {
                    throw new ReglaNegocioException("Ya existe otra categoría con el nombre '" + nuevoNombre + "'");
                }
                cat.setNombre(nuevoNombre);
            }
            if (body.containsKey("descripcion")) {
                cat.setDescripcion(body.get("descripcion") != null ? body.get("descripcion").toString().trim() : null);
            }
            if (body.containsKey("ordenDisplay")) {
                cat.setOrdenDisplay(Integer.parseInt(body.get("ordenDisplay").toString()));
            }
            if (body.containsKey("activa")) {
                cat.setActiva(Boolean.parseBoolean(body.get("activa").toString()));
            }
            return categoriaRepository.save(cat);
        });
    }

    @Override
    public Categoria toggleActivaCategoria(Long id) {
        return transactionPort.execute(() -> {
            Categoria cat = categoriaRepository.findById(id)
                    .orElseThrow(() -> new RecursoNoEncontradoException("Categoría", id));
            cat.alternarActiva();
            return categoriaRepository.save(cat);
        });
    }

    @Override
    public void eliminarCategoria(Long id) {
        transactionPort.executeVoid(() -> {
            if (!categoriaRepository.existsById(id)) {
                throw new RecursoNoEncontradoException("Categoría", id);
            }
            if (productoRepository.existsByCategoriaId(id)) {
                throw new ReglaNegocioException("No se puede eliminar la categoría porque tiene productos asociados. Desactívala o reasigna los productos primero.");
            }
            categoriaRepository.deleteById(id);
        });
    }

    @Override
    public Producto crearProducto(Map<String, Object> body) {
        return transactionPort.execute(() -> {
            Long categoriaId = Long.parseLong(body.get("categoriaId").toString());
            Long restauranteId = Long.parseLong(body.getOrDefault("restauranteId", "1").toString());

            Categoria categoria = categoriaRepository.findById(categoriaId)
                    .orElseThrow(() -> new RecursoNoEncontradoException("Categoría", categoriaId));
            Restaurante restaurante = restauranteRepository.findById(restauranteId)
                    .orElseThrow(() -> new RecursoNoEncontradoException("Restaurante", restauranteId));

            validarCategoriaRestaurante(categoria, restaurante);
            Producto producto = Producto.builder()
                    .nombre(body.get("nombre").toString())
                    .descripcion(body.containsKey("descripcion") && body.get("descripcion") != null ? body.get("descripcion").toString() : null)
                    .precio(new BigDecimal(body.get("precio").toString()))
                    .costo(body.containsKey("costo") && body.get("costo") != null ? new BigDecimal(body.get("costo").toString()) : null)
                    .stockPorciones(body.containsKey("stockPorciones") && body.get("stockPorciones") != null && !body.get("stockPorciones").toString().isBlank()
                            ? Integer.parseInt(body.get("stockPorciones").toString()) : null)
                    .estacion(body.containsKey("estacion") && body.get("estacion") != null ? body.get("estacion").toString() : "Estación Caliente")
                    .tiempoPreparacion(body.containsKey("tiempoPreparacion") && body.get("tiempoPreparacion") != null
                            ? Integer.parseInt(body.get("tiempoPreparacion").toString()) : 12)
                    .imagenUrl(body.containsKey("imagenUrl") && body.get("imagenUrl") != null ? body.get("imagenUrl").toString() : null)
                    .disponible(!body.containsKey("disponible") || Boolean.parseBoolean(body.get("disponible").toString()))
                    .categoria(categoria)
                    .restaurante(restaurante)
                    .build();
            return productoRepository.save(producto);
        });
    }

    @Override
    public Producto actualizarProducto(Long id, Map<String, Object> body) {
        return transactionPort.execute(() -> {
            Producto producto = productoRepository.findById(id)
                    .orElseThrow(() -> new RecursoNoEncontradoException("Producto", id));

            if (body.containsKey("nombre")) producto.setNombre(body.get("nombre").toString());
            if (body.containsKey("descripcion")) {
                producto.setDescripcion(body.get("descripcion") != null ? body.get("descripcion").toString() : null);
            }
            if (body.containsKey("precio")) producto.setPrecio(new BigDecimal(body.get("precio").toString()));
            if (body.containsKey("costo")) {
                producto.setCosto(body.get("costo") != null && !body.get("costo").toString().isBlank()
                        ? new BigDecimal(body.get("costo").toString()) : null);
            }
            if (body.containsKey("stockPorciones")) {
                Object rawStock = body.get("stockPorciones");
                Integer stock = rawStock != null && !rawStock.toString().isBlank()
                        ? Math.max(0, Integer.parseInt(rawStock.toString())) : null;
                producto.setStockPorciones(stock);
                if (stock != null && stock == 0) {
                    producto.setDisponible(false);
                } else if (stock != null && stock > 0 && !body.containsKey("disponible")) {
                    producto.setDisponible(true);
                }
            }
            if (body.containsKey("estacion") && body.get("estacion") != null) {
                producto.setEstacion(body.get("estacion").toString());
            }
            if (body.containsKey("imagenUrl")) {
                producto.setImagenUrl(body.get("imagenUrl") != null ? body.get("imagenUrl").toString() : null);
            }
            if (body.containsKey("disponible")) {
                producto.setDisponible(Boolean.parseBoolean(body.get("disponible").toString()));
            }
            if (body.containsKey("categoriaId")) {
                Long catId = Long.parseLong(body.get("categoriaId").toString());
                Categoria categoria = categoriaRepository.findById(catId)
                        .orElseThrow(() -> new RecursoNoEncontradoException("Categoría", catId));
                validarCategoriaRestaurante(categoria, producto.getRestaurante());
                producto.setCategoria(categoria);
            }
            return productoRepository.save(producto);
        });
    }

    @Override
    public void eliminarProducto(Long id) {
        transactionPort.executeVoid(() -> {
            if (!productoRepository.existsById(id)) {
                throw new RecursoNoEncontradoException("Producto", id);
            }
            productoRepository.deleteById(id);
        });
    }

    private Restaurante getRestauranteActivoInternal(Long id) {
        return restauranteRepository.findById(id)
                .filter(restaurante -> Boolean.TRUE.equals(restaurante.getActivo()))
                .orElseThrow(() -> new RecursoNoEncontradoException("Restaurante", id));
    }

    private void validarCategoriaRestaurante(Categoria categoria, Restaurante restaurante) {
        if (!categoria.getRestaurante().getId().equals(restaurante.getId())) {
            throw new ReglaNegocioException("La categoría debe pertenecer al restaurante del producto");
        }
    }
}
