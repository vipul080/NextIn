package com.vipul.nextin.event;

// Announced by TokenService whenever a doctor's queue changes (booking, call next, complete, skip,
// requeue, cancel). It only says WHICH queue changed; listeners decide what to do about it.
public record QueueChangedEvent(Long doctorId) {
}
