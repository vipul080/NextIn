package com.vipul.nextin.service;

import com.vipul.nextin.dto.QueueSnapshot;
import com.vipul.nextin.exception.DoctorNotFoundException;
import com.vipul.nextin.repository.DoctorRepository;
import org.springframework.http.MediaType;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;
import org.springframework.web.servlet.mvc.method.annotation.SseEmitter;

import java.io.IOException;
import java.util.Map;
import java.util.Set;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.CopyOnWriteArraySet;

// Remembers which phones are watching which doctor's queue, and pushes updates to them.
//
// An SseEmitter is one open connection to one phone (Server-Sent Events: the server keeps the
// HTTP response open and writes "events" into it whenever it wants, one direction only).
// Many requests touch this map at once, hence the thread-safe collections.
@Component
public class QueueStreamRegistry {

    // After 30 minutes the connection closes; browsers' EventSource reconnects on its own.
    private static final long TIMEOUT_MS = 30 * 60 * 1000L;

    private final Map<Long, Set<SseEmitter>> emittersByDoctor = new ConcurrentHashMap<>();
    private final QueueSnapshotService snapshotService;
    private final DoctorRepository doctorRepository;

    public QueueStreamRegistry(QueueSnapshotService snapshotService, DoctorRepository doctorRepository) {
        this.snapshotService = snapshotService;
        this.doctorRepository = doctorRepository;
    }

    // Called when a phone opens the stream. Sends the current queue straight away,
    // so the page has data before the first change happens.
    public SseEmitter subscribe(Long doctorId) {
        if (!doctorRepository.existsById(doctorId)) {
            throw new DoctorNotFoundException(doctorId);
        }
        SseEmitter emitter = new SseEmitter(TIMEOUT_MS);
        emittersByDoctor.computeIfAbsent(doctorId, id -> new CopyOnWriteArraySet<>()).add(emitter);

        Runnable remove = () -> remove(doctorId, emitter);
        emitter.onCompletion(remove);
        emitter.onTimeout(remove);
        emitter.onError(error -> remove.run());

        send(doctorId, emitter, snapshotService.snapshot(doctorId));
        return emitter;
    }

    // Pushes a new snapshot to every phone watching this doctor.
    public void broadcast(Long doctorId, QueueSnapshot snapshot) {
        for (SseEmitter emitter : emittersByDoctor.getOrDefault(doctorId, Set.of())) {
            send(doctorId, emitter, snapshot);
        }
    }

    // Mobile networks and proxies close connections that stay silent too long,
    // so every 25 seconds send a comment line, which browsers ignore.
    @Scheduled(fixedRate = 25_000)
    public void heartbeat() {
        emittersByDoctor.forEach((doctorId, emitters) -> {
            for (SseEmitter emitter : emitters) {
                try {
                    emitter.send(SseEmitter.event().comment("ping"));
                } catch (IOException | IllegalStateException e) {
                    remove(doctorId, emitter);
                }
            }
        });
    }

    public int openConnections(Long doctorId) {
        return emittersByDoctor.getOrDefault(doctorId, Set.of()).size();
    }

    private void send(Long doctorId, SseEmitter emitter, QueueSnapshot snapshot) {
        try {
            emitter.send(SseEmitter.event().name("queue").data(snapshot, MediaType.APPLICATION_JSON));
        } catch (IOException | IllegalStateException e) {
            // The phone went away (closed the page, lost signal). Forget this connection.
            remove(doctorId, emitter);
        }
    }

    private void remove(Long doctorId, SseEmitter emitter) {
        emittersByDoctor.computeIfPresent(doctorId, (id, emitters) -> {
            emitters.remove(emitter);
            return emitters.isEmpty() ? null : emitters;
        });
    }
}
