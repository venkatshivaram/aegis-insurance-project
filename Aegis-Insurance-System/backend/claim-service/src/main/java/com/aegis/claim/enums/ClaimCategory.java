package com.aegis.claim.enums;

public enum ClaimCategory {
    MEDICAL(6),
    EMERGENCY(6),
    SURGERY(6),
    PERSONAL_ACCIDENT(5),
    OUTPATIENT(5),
    DENTAL(5),
    VISION(5),
    COLLISION(4),
    ROAD_DAMAGE(4),
    THEFT(4),
    FIRE_DAMAGE(3),
    WATER_DAMAGE(3),
    WIND_DAMAGE(3),
    THEFT_PROPERTY(3),
    STRUCTURAL(3),
    TRAVEL(2),
    CARGO(2),
    MARINE(2),
    LIABILITY(2),
    OTHER(1);

    private final int categoryRank;

    ClaimCategory(int categoryRank) {
        this.categoryRank = categoryRank;
    }

    public int getCategoryRank() {
        return categoryRank;
    }
}
