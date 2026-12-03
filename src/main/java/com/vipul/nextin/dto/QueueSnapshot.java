package com.vipul.nextin.dto;

import java.time.Instant;
import java.util.List;

// What every phone watching a doctor's queue receives on each change.
// No patient names: each phone already knows its own token number and works out
// "people ahead" (waiting numbers smaller than mine, plus nowServing) by itself.
public record QueueSnapshot(
        Long doctorId,
        Integer nowServing,
        List<Integer> waitingTokenNumbers,
        Integer avgConsultMinutes,
        Instant updatedAt
) {}
