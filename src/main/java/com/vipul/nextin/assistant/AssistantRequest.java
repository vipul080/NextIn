package com.vipul.nextin.assistant;

import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

import java.util.List;

// The server keeps no conversation state: the patient's app sends the last few turns along with
// the new message, so a follow-up answer ("since 3 days") still has its context.
// Size limits keep requests small and free-tier usage low.
public record AssistantRequest(
        @NotBlank(message = "Message is required")
        @Size(max = 500, message = "Message must be at most 500 characters")
        String message,

        @Size(max = 6, message = "Send at most the last 6 turns of history")
        List<@Valid Turn> history
) {
    public record Turn(
            @NotBlank @Pattern(regexp = "patient|assistant", message = "from must be 'patient' or 'assistant'")
            String from,
            @NotBlank @Size(max = 500) String text
    ) {}

    public List<Turn> historyOrEmpty() {
        return history == null ? List.of() : history;
    }
}
