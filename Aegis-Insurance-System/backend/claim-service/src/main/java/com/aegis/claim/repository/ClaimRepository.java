package com.aegis.claim.repository;

import com.aegis.claim.entity.Claim;
import com.aegis.claim.enums.ClaimCategory;
import com.aegis.claim.enums.ClaimPriority;
import com.aegis.claim.enums.ClaimStatus;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface ClaimRepository extends JpaRepository<Claim, Long> {

    @Query("""
            SELECT c FROM Claim c
            WHERE (:status IS NULL OR c.status = :status)
            ORDER BY CASE c.category
                WHEN com.aegis.claim.enums.ClaimCategory.MEDICAL THEN 6
                WHEN com.aegis.claim.enums.ClaimCategory.EMERGENCY THEN 6
                WHEN com.aegis.claim.enums.ClaimCategory.SURGERY THEN 6
                WHEN com.aegis.claim.enums.ClaimCategory.PERSONAL_ACCIDENT THEN 5
                WHEN com.aegis.claim.enums.ClaimCategory.OUTPATIENT THEN 5
                WHEN com.aegis.claim.enums.ClaimCategory.DENTAL THEN 5
                WHEN com.aegis.claim.enums.ClaimCategory.VISION THEN 5
                WHEN com.aegis.claim.enums.ClaimCategory.COLLISION THEN 4
                WHEN com.aegis.claim.enums.ClaimCategory.ROAD_DAMAGE THEN 4
                WHEN com.aegis.claim.enums.ClaimCategory.THEFT THEN 4
                WHEN com.aegis.claim.enums.ClaimCategory.FIRE_DAMAGE THEN 3
                WHEN com.aegis.claim.enums.ClaimCategory.WATER_DAMAGE THEN 3
                WHEN com.aegis.claim.enums.ClaimCategory.WIND_DAMAGE THEN 3
                WHEN com.aegis.claim.enums.ClaimCategory.THEFT_PROPERTY THEN 3
                WHEN com.aegis.claim.enums.ClaimCategory.STRUCTURAL THEN 3
                WHEN com.aegis.claim.enums.ClaimCategory.TRAVEL THEN 2
                WHEN com.aegis.claim.enums.ClaimCategory.CARGO THEN 2
                WHEN com.aegis.claim.enums.ClaimCategory.MARINE THEN 2
                WHEN com.aegis.claim.enums.ClaimCategory.LIABILITY THEN 2
                ELSE 1
            END DESC,
            CASE c.priority
                WHEN com.aegis.claim.enums.ClaimPriority.URGENT THEN 4
                WHEN com.aegis.claim.enums.ClaimPriority.HIGH THEN 3
                WHEN com.aegis.claim.enums.ClaimPriority.NORMAL THEN 2
                ELSE 1
            END DESC,
            c.slaDueDate ASC NULLS LAST,
            c.createdAt ASC NULLS LAST
            """)
    List<Claim> findPrioritizedQueue(@Param("status") ClaimStatus status);

    Optional<Claim> findByClaimNumber(String claimNumber);

    boolean existsByClaimNumber(String claimNumber);

    List<Claim> findByCustomerId(Long customerId);

    List<Claim> findByPolicyId(Long policyId);

    List<Claim> findByStatus(ClaimStatus status);

    List<Claim> findByCategory(ClaimCategory category);

    List<Claim> findByPriority(ClaimPriority priority);

    List<Claim> findByCustomerIdAndStatus(Long customerId, ClaimStatus status);

    List<Claim> findByPolicyIdAndStatus(Long policyId, ClaimStatus status);

    List<Claim> findByCustomerIdOrderByCreatedAtDesc(Long customerId);
}
