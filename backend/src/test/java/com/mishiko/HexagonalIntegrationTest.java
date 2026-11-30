package com.mishiko;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.test.context.TestPropertySource;
import org.springframework.test.web.servlet.MockMvc;

import static org.hamcrest.Matchers.*;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@SpringBootTest
@AutoConfigureMockMvc
@TestPropertySource(properties = {
        "spring.datasource.url=jdbc:h2:mem:mishiko_hex_test;MODE=MySQL;DB_CLOSE_DELAY=-1",
        "spring.jpa.hibernate.ddl-auto=create-drop",
        "mishiko.upload.dir=${java.io.tmpdir}/mishiko-hex-test-uploads"
})
class HexagonalIntegrationTest {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper objectMapper;

    @Test
    void menuProductosMesasQrMichiYFlujoPedidoConComprobantePdf() throws Exception {
        // 1. Menú público
        mockMvc.perform(get("/api/menu").param("restauranteId", "1"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.restaurante.nombre").value("MISHIKO"))
                .andExpect(jsonPath("$.categorias", hasSize(greaterThanOrEqualTo(4))))
                .andExpect(jsonPath("$.productos", hasSize(greaterThanOrEqualTo(10))));

        // 2. QR de mesa
        mockMvc.perform(get("/api/mesas/1/qr"))
                .andExpect(status().isOk())
                .andExpect(content().contentType(MediaType.IMAGE_PNG));

        // 3. Michi Chat
        mockMvc.perform(post("/api/michi/chat")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"mensaje\":\"que me sugieres de la carta\",\"restauranteId\":1,\"genero\":\"macho\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.intencion").value("RECOMMEND"))
                .andExpect(jsonPath("$.productosSugeridos", hasSize(greaterThan(0))));

        // 4. Crear pedido y generar comprobante PDF
        String pedidoBody = """
                {
                  "mesaId": 1,
                  "restauranteId": 1,
                  "nombreCliente": "Cliente Hexagonal",
                  "items": [
                    { "productoId": 1, "cantidad": 2 }
                  ]
                }
                """;
        String pedidoJson = mockMvc.perform(post("/api/pedidos")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(pedidoBody))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.numeroPedido", startsWith("PED-")))
                .andExpect(jsonPath("$.estado").value("PENDIENTE"))
                .andReturn()
                .getResponse()
                .getContentAsString();

        long pedidoId = objectMapper.readTree(pedidoJson).get("id").asLong();

        mockMvc.perform(get("/api/comprobantes/{id}/pdf", pedidoId))
                .andExpect(status().isOk())
                .andExpect(content().contentType(MediaType.APPLICATION_PDF));

        // 5. Login admin y endpoint protegido /admin/pedidos
        String loginJson = mockMvc.perform(post("/api/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"email\":\"admin@mishiko.com\",\"password\":\"admin123\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.token", not(emptyString())))
                .andReturn()
                .getResponse()
                .getContentAsString();

        JsonNode loginNode = objectMapper.readTree(loginJson);
        String token = loginNode.get("token").asText();

        mockMvc.perform(get("/api/admin/pedidos")
                        .header("Authorization", "Bearer " + token)
                        .param("restauranteId", "1"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$", hasSize(greaterThanOrEqualTo(1))));

        // 6. Actualizar estado del pedido (verificando que conserva detalles y totales)
        mockMvc.perform(put("/api/pedidos/{id}/estado", pedidoId)
                        .header("Authorization", "Bearer " + token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"estado\":\"CONFIRMADO\",\"observacion\":\"Aprobado en cocina\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.estado").value("CONFIRMADO"))
                .andExpect(jsonPath("$.detalles", hasSize(1)));

        // 7. Preferencias de mascota autenticadas
        mockMvc.perform(get("/api/mascota/preferencias")
                        .header("Authorization", "Bearer " + token))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.nombreMascota").value("Michi"));

        // 8. Seguridad operativa: sin JWT no se accede a cocina ni arqueo
        mockMvc.perform(get("/api/cocina/pedidos"))
                .andExpect(status().isForbidden());
        mockMvc.perform(get("/api/cocina/pedidos")
                        .header("Authorization", "Bearer " + token))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$", hasSize(greaterThanOrEqualTo(1))));

        // 9. Cuenta abierta por mesa, solicitud de pago y cobro en Caja con vuelto y margen
        mockMvc.perform(get("/api/caja/cuenta/mesa/1").param("restauranteId", "1"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.mesaNumero").value(1))
                .andExpect(jsonPath("$.pedidos", hasSize(greaterThanOrEqualTo(1))));

        mockMvc.perform(post("/api/caja/mesa/1/solicitar-pago")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"metodoPago\":\"YAPE\",\"propina\":5.00,\"tipoComprobante\":\"BOLETA\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.pagoSolicitado").value(true))
                .andExpect(jsonPath("$.metodoPagoSolicitado").value("YAPE"));

        mockMvc.perform(post("/api/caja/mesa/1/pagar")
                        .header("Authorization", "Bearer " + token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"metodoPago\":\"EFECTIVO\",\"montoRecibido\":100.00,\"propina\":5.00,\"tipoComprobante\":\"BOLETA\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.mesaNumero").value(1))
                .andExpect(jsonPath("$.vuelto", greaterThan(0.0)));

        mockMvc.perform(get("/api/admin/caja/resumen")
                        .header("Authorization", "Bearer " + token)
                        .param("restauranteId", "1"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.pedidosPagadosCount", greaterThanOrEqualTo(1)))
                .andExpect(jsonPath("$.totalPropinas", greaterThanOrEqualTo(5.0)));
    }
}
