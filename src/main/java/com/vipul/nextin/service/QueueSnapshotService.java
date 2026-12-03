package com.vipul.nextin.service;

import com.vipul.nextin.dto.QueueSnapshot;
import com.vipul.nextin.entity.Doctor;
import com.vipul.nextin.entity.Token;
import com.vipul.nextin.entity.TokenStatus;
import com.vipul.nextin.exception.DoctorNotFoundException;
import com.vipul.nextin.repository.DoctorRepository;
import com.vipul.nextin.repository.TokenRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Clock;
import java.time.Instant;
import java.time.LocalDate;
import java.util.List;

// Reads a doctor's queue for today and turns it into the QueueSnapshot sent to phones.
@Service
public class QueueSnapshotService {

    private static final List<TokenStatus> ACTIVE_STATUSES =
            List.of(TokenStatus.WAITING, TokenStatus.IN_CONSULTATION);

    private final TokenRepository tokenRepository;
    private final DoctorRepository doctorRepository;
    private final Clock clock;

    public QueueSnapshotService(TokenRepository tokenRepository, DoctorRepository doctorRepository, Clock clock) {
        this.tokenRepository = tokenRepository;
        this.doctorRepository = doctorRepository;
        this.clock = clock;
    }

    @Transactional(readOnly = true)
    public QueueSnapshot snapshot(Long doctorId) {
        Doctor doctor = doctorRepository.findById(doctorId)
                .orElseThrow(() -> new DoctorNotFoundException(doctorId));
        List<Token> active = tokenRepository.findByDoctorIdAndQueueDateAndStatusInOrderByTokenNumberAsc(
                doctorId, LocalDate.now(clock), ACTIVE_STATUSES);

        Integer nowServing = active.stream()
                .filter(t -> t.getStatus() == TokenStatus.IN_CONSULTATION)
                .map(Token::getTokenNumber)
                .findFirst()
                .orElse(null);
        List<Integer> waiting = active.stream()
                .filter(t -> t.getStatus() == TokenStatus.WAITING)
                .map(Token::getTokenNumber)
                .toList();

        return new QueueSnapshot(doctorId, nowServing, waiting, doctor.getAvgConsultMinutes(), Instant.now(clock));
    }
}
