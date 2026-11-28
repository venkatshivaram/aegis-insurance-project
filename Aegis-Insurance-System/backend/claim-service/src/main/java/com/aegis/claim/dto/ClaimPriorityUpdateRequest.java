package com.aegis.claim.dto;

import com.aegis.claim.enums.ClaimPriority;
import jakarta.validation.constraints.NotNull;

public class ClaimPriorityUpdateRequest {

    @NotNull(message = "Priority is required")
    private ClaimPriority priority;

    private String stage;

    public ClaimPriority getPriority() {
        return priority;
    }

    public void setPriority(ClaimPriority priority) {
        this.priority = priority;
    }

    public String getStage() {
        return stage;
    }

    public void setStage(String stage) {
        this.stage = stage;
    }
}
