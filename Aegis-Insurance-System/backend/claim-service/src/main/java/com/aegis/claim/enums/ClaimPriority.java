package com.aegis.claim.enums;

import java.time.LocalDate;

public enum ClaimPriority {
    LOW(1, 14, "Standard Queue"),
    NORMAL(2, 7, "Initial Review"),
    HIGH(3, 3, "Expedited Review"),
    URGENT(4, 1, "Urgent Triage Queue");

    private final int rank;
    private final int slaDays;
    private final String initialStage;

    ClaimPriority(int rank, int slaDays, String initialStage) {
        this.rank = rank;
        this.slaDays = slaDays;
        this.initialStage = initialStage;
    }

    public int getRank() {
        return rank;
    }

    public int getSlaDays() {
        return slaDays;
    }

    public String getInitialStage() {
        return initialStage;
    }

    public LocalDate calculateDueDate(LocalDate submissionDate) {
        LocalDate baseDate = submissionDate != null ? submissionDate : LocalDate.now();
        return baseDate.plusDays(slaDays);
    }
}
