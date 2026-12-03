package com.vipul.nextin.config;

import org.springframework.stereotype.Controller;
import org.springframework.web.bind.annotation.GetMapping;

// In production the React app is built into the jar (static/index.html). Its pages are routed in the
// browser, so when someone opens or refreshes e.g. /clinics/1 directly, the server must return
// index.html and let React pick the page, instead of answering 404.
@Controller
public class WebAppController {

    @GetMapping({"/clinics", "/clinics/{clinicId}", "/token/{tokenId}", "/find", "/staff", "/staff/login"})
    public String webApp() {
        return "forward:/index.html";
    }
}
