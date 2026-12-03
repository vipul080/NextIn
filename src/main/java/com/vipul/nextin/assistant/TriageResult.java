package com.vipul.nextin.assistant;

// The ONLY thing the AI is allowed to produce. Spring AI asks the model for JSON in exactly this
// shape and converts it into this record. The AI cannot book, cancel or read anything itself:
// AssistantService checks every field before using it.
public record TriageResult(
        boolean emergency,
        String language,
        Long suggestedDoctorId,
        boolean needsMoreInfo,
        String replyToPatient
) {}
