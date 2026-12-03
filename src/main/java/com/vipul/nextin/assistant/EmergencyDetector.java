package com.vipul.nextin.assistant;

import org.springframework.stereotype.Component;

import java.util.List;
import java.util.Locale;

// Runs BEFORE the AI. Possible emergencies must never depend on an AI model
// (it could be slow, down, rate-limited or simply wrong), so these are plain keyword rules.
// Covers English, Hindi (Devanagari and Roman script) and Punjabi (Gurmukhi and Roman script).
// A false alarm only costs the patient one extra message; a missed emergency could cost a life,
// so the list errs on the side of catching too much.
@Component
public class EmergencyDetector {

    public static final String EMERGENCY_REPLY = """
            This may be an emergency. Call 108 for an ambulance (or 112) or go to the nearest emergency room now. \
            Do not wait for a token.
            यह आपातकाल हो सकता है। तुरंत 108 (एम्बुलेंस) या 112 पर कॉल करें या नज़दीकी इमरजेंसी में जाएँ।
            ਇਹ ਐਮਰਜੈਂਸੀ ਹੋ ਸਕਦੀ ਹੈ। ਤੁਰੰਤ 108 (ਐਂਬੂਲੈਂਸ) ਜਾਂ 112 'ਤੇ ਕਾਲ ਕਰੋ ਜਾਂ ਨੇੜਲੀ ਐਮਰਜੈਂਸੀ ਵਿੱਚ ਜਾਓ।
            If you are thinking about harming yourself, call Tele-MANAS on 14416 (free, 24x7).""";

    private static final List<String> KEYWORDS = List.of(
            // English
            "chest pain", "heart attack", "can't breathe", "cannot breathe", "not breathing", "difficulty breathing",
            "unconscious", "fainted", "not waking", "stroke", "paralysis", "seizure", "fits",
            "severe bleeding", "heavy bleeding", "bleeding a lot", "poison", "overdose", "snake bite", "snakebite",
            "burned", "severe burn", "accident", "head injury", "suicide", "kill myself", "end my life",
            // Hindi, Roman script
            "seene mein dard", "seene me dard", "chhati mein dard", "chati me dard", "dil ka daura",
            "saans nahi", "sans nahi", "saans lene mein", "behosh", "lakwa", "daura pad", "mirgi",
            "bahut khoon", "khoon beh", "zeher", "jahar", "saanp ne kaata", "saap ne kata", "khudkushi", "aatmahatya",
            // Hindi, Devanagari
            "सीने में दर्द", "छाती में दर्द", "दिल का दौरा", "सांस नहीं", "साँस नहीं", "सांस लेने में", "बेहोश",
            "लकवा", "मिर्गी", "बहुत खून", "खून बह", "ज़हर", "जहर", "सांप ने काटा", "आत्महत्या", "खुदकुशी",
            // Punjabi, Roman script
            "chhati vich dard", "saah nahi", "behosh ho", "zehar",
            // Punjabi, Gurmukhi
            "ਛਾਤੀ ਵਿੱਚ ਦਰਦ", "ਛਾਤੀ ਵਿਚ ਦਰਦ", "ਸਾਹ ਨਹੀਂ", "ਬੇਹੋਸ਼", "ਲਕਵਾ", "ਬਹੁਤ ਖੂਨ", "ਜ਼ਹਿਰ", "ਖੁਦਕੁਸ਼ੀ"
    );

    public boolean isPossibleEmergency(String message) {
        String text = message.toLowerCase(Locale.ROOT).replaceAll("\\s+", " ");
        return KEYWORDS.stream().anyMatch(text::contains);
    }
}
