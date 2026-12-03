package com.vipul.nextin.exception;

// The AI is switched off, not configured, rate-limited or not responding. Becomes a 503;
// the rest of NextIn (including normal booking) keeps working.
public class AssistantUnavailableException extends RuntimeException {
    public AssistantUnavailableException(String message) {
        super(message);
    }

    public AssistantUnavailableException(String message, Throwable cause) {
        super(message, cause);
    }
}
