package com.vipul.nextin.assistant;

import com.vipul.nextin.entity.TokenStatus;
import com.vipul.nextin.exception.AssistantUnavailableException;
import com.vipul.nextin.exception.ClinicNotFoundException;
import com.vipul.nextin.repository.ClinicRepository;
import com.vipul.nextin.repository.DoctorRepository;
import com.vipul.nextin.repository.TokenRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.ai.chat.client.ChatClient;
import org.springframework.ai.chat.messages.AssistantMessage;
import org.springframework.ai.chat.messages.Message;
import org.springframework.ai.chat.messages.UserMessage;
import org.springframework.ai.chat.model.ChatModel;
import org.springframework.beans.factory.ObjectProvider;
import org.springframework.stereotype.Service;

import java.time.Clock;
import java.time.LocalDate;
import java.util.List;
import java.util.Map;
import java.util.function.Function;
import java.util.stream.Collectors;

// The booking assistant. Order of checks:
//   1. Emergency keywords (plain Java, before any AI call)
//   2. AI reads the message + this clinic's doctors and returns a TriageResult (structured JSON)
//   3. AI flagged an emergency?          -> emergency reply
//   4. AI needs more information?        -> its follow-up question
//   5. Suggested doctor really belongs to this clinic? If not, ask again instead of trusting it
//   6. Suggestion with OUR numbers (people waiting, wait time) - the AI never books anything
@Service
public class AssistantService {

    private static final Logger log = LoggerFactory.getLogger(AssistantService.class);
    private static final List<TokenStatus> ACTIVE = List.of(TokenStatus.WAITING, TokenStatus.IN_CONSULTATION);

    private static final String SYSTEM_PROMPT = """
            You are the booking assistant of an outpatient clinic in India. Patients write to you in English,
            Hindi, Punjabi or a mix (for example Hinglish), in any script.

            Your only job is to help the patient pick the right doctor from the list below and book a token.

            Rules:
            - You are NOT a doctor. Never diagnose, never name a disease as certain, never suggest medicines
              or home remedies. If asked for medical advice, say the doctor will advise them.
            - Choose suggestedDoctorId ONLY from the ids in the list. If no doctor in the list fits, or the
              message is too vague to choose, set suggestedDoctorId to null and needsMoreInfo to true, and ask
              ONE short question (for example about the main problem or for how long).
            - If the message is not about seeing a doctor at this clinic, set needsMoreInfo to true and politely
              say you can only help with booking a doctor here.
            - Set emergency to true for anything that could be life-threatening: chest pain, trouble breathing,
              unconsciousness, heavy bleeding, stroke signs, seizures, poisoning, severe injury, a pregnant woman
              with heavy bleeding or severe pain, or thoughts of self-harm. When in doubt, set it to true.
            - replyToPatient: at most 2 short sentences, in the same language AND the same script the patient
              used. If they write Hindi or Punjabi in English letters (for example "mere ghutne mein dard hai"),
              reply in English letters too, because they may not read Devanagari or Gurmukhi.
              When suggesting a doctor, name the doctor and the reason in simple words, and ask if they want a
              token. Do not state wait times or numbers; the app shows those.
            - language: the patient's language as a short code, for example en, hi, pa.

            Doctors at this clinic today:
            %s
            """;

    private final ChatClient chatClient; // null when no AI model is configured
    private final EmergencyDetector emergencyDetector;
    private final ClinicRepository clinicRepository;
    private final DoctorRepository doctorRepository;
    private final TokenRepository tokenRepository;
    private final Clock clock;

    public AssistantService(ObjectProvider<ChatModel> chatModel,
                            EmergencyDetector emergencyDetector,
                            ClinicRepository clinicRepository,
                            DoctorRepository doctorRepository,
                            TokenRepository tokenRepository,
                            Clock clock) {
        // ObjectProvider: a ChatModel only exists when AI_PROVIDER=google-genai and the key is set.
        // Without one the app still starts; the assistant just answers 503.
        ChatModel model = chatModel.getIfAvailable();
        this.chatClient = model == null ? null : ChatClient.create(model);
        this.emergencyDetector = emergencyDetector;
        this.clinicRepository = clinicRepository;
        this.doctorRepository = doctorRepository;
        this.tokenRepository = tokenRepository;
        this.clock = clock;
    }

    // Deliberately NOT @Transactional: the AI call takes seconds, and a transaction here would hold a
    // database connection the whole time. Each repository call below runs in its own short transaction,
    // and only plain fields are read (no lazy relations), so nothing needs an open session.
    public AssistantResponse handle(Long clinicId, AssistantRequest request) {
        if (!clinicRepository.existsById(clinicId)) {
            throw new ClinicNotFoundException(clinicId);
        }

        // 1. Emergencies never wait for (or depend on) the AI.
        if (emergencyDetector.isPossibleEmergency(request.message())) {
            return AssistantResponse.emergency();
        }

        if (chatClient == null) {
            throw new AssistantUnavailableException(
                    "The assistant is not available right now. Please choose a doctor from the list.");
        }

        List<DoctorInfo> doctors = doctorsWithQueues(clinicId);
        if (doctors.isEmpty()) {
            return AssistantResponse.needMoreInfo("No doctors are available at this clinic right now.");
        }

        // 2. Ask the AI. Only the structured TriageResult comes back.
        TriageResult result = askModel(request, doctors);

        // 3 + 4. Second emergency check (the AI's own judgement), then follow-up questions.
        if (result.emergency()) {
            return AssistantResponse.emergency();
        }
        if (result.needsMoreInfo() || result.suggestedDoctorId() == null) {
            return AssistantResponse.needMoreInfo(replyOrDefault(result));
        }

        // 5. Never trust an id from the AI: it must be one of THIS clinic's doctors.
        Map<Long, DoctorInfo> byId = doctors.stream().collect(Collectors.toMap(DoctorInfo::id, Function.identity()));
        DoctorInfo doctor = byId.get(result.suggestedDoctorId());
        if (doctor == null) {
            log.warn("Assistant suggested doctor {} which is not in clinic {}", result.suggestedDoctorId(), clinicId);
            return AssistantResponse.needMoreInfo(
                    "Sorry, I could not find the right doctor. Could you describe the main problem again?");
        }

        // 6. The suggestion. Numbers come from the database, not from the AI.
        var suggestion = new AssistantResponse.DoctorSuggestion(
                doctor.id(), doctor.name(), doctor.speciality(), doctor.peopleWaiting(),
                doctor.peopleWaiting() * doctor.avgConsultMinutes(),
                "/api/doctors/" + doctor.id() + "/tokens");
        return new AssistantResponse(AssistantResponse.Type.SUGGESTION, replyOrDefault(result), suggestion);
    }

    private TriageResult askModel(AssistantRequest request, List<DoctorInfo> doctors) {
        String doctorList = doctors.stream()
                .map(d -> "- id %d: %s, %s".formatted(d.id(), d.name(), d.speciality()))
                .collect(Collectors.joining("\n"));

        List<Message> history = request.historyOrEmpty().stream()
                .map(turn -> "assistant".equals(turn.from())
                        ? (Message) new AssistantMessage(turn.text())
                        : new UserMessage(turn.text()))
                .toList();

        try {
            TriageResult result = chatClient.prompt()
                    .system(SYSTEM_PROMPT.formatted(doctorList))
                    .messages(history)
                    .user(request.message())
                    .call()
                    .entity(TriageResult.class);
            if (result == null) {
                throw new IllegalStateException("Empty response from the AI model");
            }
            return result;
        } catch (RuntimeException e) {
            // Network error, rate limit, timeout or a reply that was not valid JSON.
            log.warn("Assistant AI call failed: {}", e.toString());
            throw new AssistantUnavailableException(
                    "The assistant is busy right now. Please try again or choose a doctor from the list.", e);
        }
    }

    private List<DoctorInfo> doctorsWithQueues(Long clinicId) {
        LocalDate today = LocalDate.now(clock);
        return doctorRepository.findByClinicId(clinicId).stream()
                .map(d -> new DoctorInfo(d.getId(), d.getName(), d.getSpeciality(), d.getAvgConsultMinutes(),
                        tokenRepository.countByDoctorIdAndQueueDateAndStatusIn(d.getId(), today, ACTIVE)))
                .toList();
    }

    private static String replyOrDefault(TriageResult result) {
        String reply = result.replyToPatient();
        return reply == null || reply.isBlank() ? "Could you tell me a little more about the problem?" : reply.trim();
    }

    // A flat copy of a Doctor plus the size of today's queue.
    private record DoctorInfo(Long id, String name, String speciality, int avgConsultMinutes, long peopleWaiting) {}
}
