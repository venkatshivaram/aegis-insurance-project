package com.aegis.approval.enums;

import java.time.LocalDate;

public enum ApprovalPriority {
    LOW(1, 14),
    NORMAL(2, 7),
    HIGH(3, 3),
    URGENT(4, 1);

    private final int rank;
    private final int slaDays;

    ApprovalPriority(int rank, int slaDays) {
        this.rank = rank;
        this.slaDays = slaDays;
    }

    public int getRank() {
        return rank;
    }

    public int getSlaDays() {
        return slaDays;
    }

    public LocalDate calculateDueDate(LocalDate requestedDate) {
        LocalDate baseDate = requestedDate != null ? requestedDate : LocalDate.now();
        return baseDate.plusDays(slaDays);
    }
}
