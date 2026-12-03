package com.vipul.nextin.assistant;

// type tells the patient's app what to show:
//   EMERGENCY       -> the emergency message, no booking
//   NEED_MORE_INFO  -> the assistant's follow-up question
//   SUGGESTION      -> the suggested doctor; the app books only after the patient taps "confirm",
//                      by calling the normal POST /api/doctors/{doctorId}/tokens
public record AssistantResponse(Type type, String reply, DoctorSuggestion suggestion) {

    public enum Type { EMERGENCY, NEED_MORE_INFO, SUGGESTION }

    public record DoctorSuggestion(
            Long doctorId,
            String doctorName,
            String speciality,
            long peopleWaiting,
            long estimatedWaitMinutes,
            String bookingEndpoint
    ) {}

    public static AssistantResponse emergency() {
        return new AssistantResponse(Type.EMERGENCY, EmergencyDetector.EMERGENCY_REPLY, null);
    }

    public static AssistantResponse needMoreInfo(String reply) {
        return new AssistantResponse(Type.NEED_MORE_INFO, reply, null);
    }
}
