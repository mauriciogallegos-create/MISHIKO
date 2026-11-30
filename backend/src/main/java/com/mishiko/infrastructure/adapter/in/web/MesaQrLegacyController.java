package com.mishiko.infrastructure.adapter.in.web;

import org.springframework.stereotype.Controller;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;

@Controller
public class MesaQrLegacyController {

    @GetMapping("/mesas/{id}/qr")
    public String redirigirQr(@PathVariable Long id) {
        return "forward:/api/mesas/" + id + "/qr";
    }
}
