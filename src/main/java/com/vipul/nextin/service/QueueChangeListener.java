package com.vipul.nextin.service;

import com.vipul.nextin.event.QueueChangedEvent;
import org.springframework.stereotype.Component;
import org.springframework.transaction.event.TransactionalEventListener;

// Pushes the new queue to every watching phone, but only AFTER the change is committed.
// If the transaction rolls back (e.g. a @Version conflict), this never runs,
// so phones never see a change that did not really happen.
@Component
public class QueueChangeListener {

    private final QueueStreamRegistry queueStreamRegistry;
    private final QueueSnapshotService queueSnapshotService;

    public QueueChangeListener(QueueStreamRegistry queueStreamRegistry, QueueSnapshotService queueSnapshotService) {
        this.queueStreamRegistry = queueStreamRegistry;
        this.queueSnapshotService = queueSnapshotService;
    }

    // Default phase is AFTER_COMMIT.
    @TransactionalEventListener
    public void onQueueChanged(QueueChangedEvent event) {
        if (queueStreamRegistry.openConnections(event.doctorId()) == 0) {
            return; // nobody is watching this queue, so skip the database read
        }
        queueStreamRegistry.broadcast(event.doctorId(), queueSnapshotService.snapshot(event.doctorId()));
    }
}
