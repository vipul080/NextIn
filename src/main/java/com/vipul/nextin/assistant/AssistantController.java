package com.vipul.nextin.assistant;

import jakarta.validation.Valid;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

// Public (patients have no login). The assistant only suggests; booking still goes through
// POST /api/doctors/{doctorId}/tokens after the patient confirms.
@RestController
@RequestMapping("/api/clinics/{clinicId}/assistant")
public class AssistantController {

    private final AssistantService assistantService;

    public AssistantController(AssistantService assistantService) {
        this.assistantService = assistantService;
    }

    @PostMapping
    public ResponseEntity<AssistantResponse> ask(@PathVariable Long clinicId,
                                                 @Valid @RequestBody AssistantRequest request) {
        return ResponseEntity.ok(assistantService.handle(clinicId, request));
    }
}
