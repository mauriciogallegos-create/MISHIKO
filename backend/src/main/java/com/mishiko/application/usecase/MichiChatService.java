package com.mishiko.application.usecase;

import com.mishiko.domain.model.Producto;
import com.mishiko.domain.port.in.MichiChatUseCase;
import com.mishiko.domain.port.out.ProductoRepositoryPort;
import com.mishiko.domain.port.out.TransactionPort;

import java.text.Normalizer;
import java.util.ArrayList;
import java.util.List;
import java.util.Optional;
import java.util.stream.Collectors;

public class MichiChatService implements MichiChatUseCase {

    private static final String MODELO_NLU = "sentence-transformers/all-MiniLM-L6-v2 (HuggingFace)";

    private final ProductoRepositoryPort productoRepository;
    private final TransactionPort transactionPort;

    public MichiChatService(ProductoRepositoryPort productoRepository, TransactionPort transactionPort) {
        this.productoRepository = productoRepository;
        this.transactionPort = transactionPort;
    }

    @Override
    public MichiChatResult procesarMensaje(MichiChatCommand command) {
        String mensaje = command.mensaje() != null ? command.mensaje().trim() : "";
        String genero = "hembra".equalsIgnoreCase(command.genero()) ? "hembra" : "macho";
        String nombreMichi = "hembra".equals(genero) ? "Michita" : "Michi";
        String norm = normalizarTexto(mensaje);

        List<Producto> disponibles = transactionPort.executeReadOnly(() ->
                command.restauranteId() != null
                        ? productoRepository.findByRestauranteIdAndDisponibleTrue(command.restauranteId())
                        : productoRepository.findByDisponibleTrue()
        );

        String intencion;
        String expresion;
        String respuesta;
        List<Producto> sugeridos = new ArrayList<>();

        if (norm.matches(".*(quiero|dame|agrega|pon|traeme|trae|ordenar|pido|comprar).*")) {
            intencion = "ORDER";
            expresion = "anotado";
            Optional<Producto> match = disponibles.stream()
                    .filter(p -> norm.contains(normalizarTexto(p.getNombre())))
                    .findFirst();

            if (match.isPresent()) {
                Producto prod = match.get();
                respuesta = String.format("¡Anotado! He agregado %s a tu comanda 😺 ¿Deseas pedir algo más?", prod.getNombre());
                sugeridos.add(prod);
            } else {
                respuesta = "¡Anotado! ¿Me indicas el nombre del platillo que deseas ordenar?";
            }
        } else if (norm.matches(".*(recomiend|sugi|popular|mas pedido|rico|especial|carta).*")) {
            intencion = "RECOMMEND";
            expresion = "listo";
            sugeridos = disponibles.stream().limit(3).collect(Collectors.toList());
            String nombres = sugeridos.stream().map(Producto::getNombre).collect(Collectors.joining(", "));
            respuesta = String.format("¡Hola! Soy %s 🐱 Te recomiendo probar: %s. ¡Son los favoritos de la casa!", nombreMichi, nombres);
        } else if (norm.matches(".*(cuanto cuesta|precio|vale).*")) {
            intencion = "PRICE";
            expresion = "saludo";
            Optional<Producto> match = disponibles.stream()
                    .filter(p -> norm.contains(normalizarTexto(p.getNombre())))
                    .findFirst();

            if (match.isPresent()) {
                Producto prod = match.get();
                respuesta = String.format("El platillo %s cuesta S/ %.2f.", prod.getNombre(), prod.getPrecio());
                sugeridos.add(prod);
            } else {
                respuesta = "Dime qué platillo deseas consultar y te diré el precio con gusto 😺";
            }
        } else if (norm.matches(".*(estado|pedido|como va|listo|demora|cocina).*")) {
            intencion = "STATUS";
            expresion = "listo";
            respuesta = "Puedes ingresar tu código en la sección de Seguimiento para ver si tu pedido ya va en camino a tu mesa 🍽️";
        } else {
            intencion = "SALUDO";
            expresion = "saludo";
            respuesta = String.format("¡Hola! Bienvenido a MISHIKO. Soy %s, tu mesero virtual. ¿Qué se te antoja disfrutar hoy? 🐱", nombreMichi);
        }

        return new MichiChatResult(intencion, expresion, respuesta, MODELO_NLU, sugeridos);
    }

    private String normalizarTexto(String s) {
        if (s == null) return "";
        return Normalizer.normalize(s, Normalizer.Form.NFD)
                .replaceAll("\\p{InCombiningDiacriticalMarks}+", "")
                .toLowerCase()
                .replaceAll("[^a-z0-9\\s]", " ")
                .replaceAll("\\s+", " ")
                .trim();
    }
}
