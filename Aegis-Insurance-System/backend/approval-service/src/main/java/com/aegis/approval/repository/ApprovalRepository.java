package com.aegis.approval.repository;

import com.aegis.approval.entity.Approval;
import com.aegis.approval.enums.ApprovalPriority;
import com.aegis.approval.enums.ApprovalStatus;
import com.aegis.approval.enums.ApprovalType;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface ApprovalRepository extends JpaRepository<Approval, Long> {

    @Query("""
            SELECT a FROM Approval a
            WHERE (:status IS NULL OR a.status = :status)
            ORDER BY CASE a.priority
                WHEN com.aegis.approval.enums.ApprovalPriority.URGENT THEN 4
                WHEN com.aegis.approval.enums.ApprovalPriority.HIGH THEN 3
                WHEN com.aegis.approval.enums.ApprovalPriority.NORMAL THEN 2
                ELSE 1
            END DESC,
            a.dueDate ASC NULLS LAST,
            a.createdAt ASC NULLS LAST
            """)
    List<Approval> findPrioritizedQueue(@Param("status") ApprovalStatus status);

    Optional<Approval> findByApprovalNumber(String approvalNumber);

    boolean existsByApprovalNumber(String approvalNumber);

    List<Approval> findByCustomerId(Long customerId);

    List<Approval> findByClaimId(Long claimId);

    List<Approval> findByPolicyId(Long policyId);

    List<Approval> findByStatus(ApprovalStatus status);

    List<Approval> findByApprovalType(ApprovalType approvalType);

    List<Approval> findByPriority(ApprovalPriority priority);

    List<Approval> findByReviewerId(Long reviewerId);

    List<Approval> findByCustomerIdAndStatus(Long customerId, ApprovalStatus status);

    List<Approval> findByStatusOrderByCreatedAtDesc(ApprovalStatus status);

    List<Approval> findByCustomerIdOrderByCreatedAtDesc(Long customerId);
}
