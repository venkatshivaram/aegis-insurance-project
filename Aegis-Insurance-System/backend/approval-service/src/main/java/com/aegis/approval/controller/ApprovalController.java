
package com.aegis.approval.controller;

import com.aegis.approval.dto.*;
import com.aegis.approval.enums.ApprovalPriority;
import com.aegis.approval.enums.ApprovalStatus;
import com.aegis.approval.enums.ApprovalType;
import com.aegis.approval.service.ApprovalService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/approvals")
@CrossOrigin(origins = "*")
public class ApprovalController {

    private final ApprovalService approvalService;

    public ApprovalController(ApprovalService approvalService) {
        this.approvalService = approvalService;
    }

    // CREATE
    @PostMapping
    public ResponseEntity<ApprovalResponse> createApproval(
            @Valid @RequestBody ApprovalRequest request) {

        ApprovalResponse response = approvalService.createApproval(request);
        return ResponseEntity.status(HttpStatus.CREATED).body(response);
    }

    // READ
    @GetMapping
    public ResponseEntity<List<ApprovalResponse>> getAllApprovals(
            @RequestParam(required = false) ApprovalStatus status,
            @RequestParam(required = false) ApprovalType type,
            @RequestParam(required = false) ApprovalPriority priority) {

        if (status != null) {
            return ResponseEntity.ok(approvalService.getApprovalsByStatus(status));
        }

        if (type != null) {
            return ResponseEntity.ok(approvalService.getApprovalsByType(type));
        }

        if (priority != null) {
            return ResponseEntity.ok(approvalService.getApprovalsByPriority(priority));
        }

        return ResponseEntity.ok(approvalService.getAllApprovals());
    }

    @GetMapping("/{id}")
    public ResponseEntity<ApprovalResponse> getApprovalById(@PathVariable Long id) {
        return ResponseEntity.ok(approvalService.getApprovalById(id));
    }

    @GetMapping("/queue")
    public ResponseEntity<List<ApprovalResponse>> getPrioritizedApprovalsQueue(
            @RequestParam(required = false) ApprovalStatus status) {

        return ResponseEntity.ok(approvalService.getPrioritizedApprovals(status));
    }

    @GetMapping("/number/{approvalNumber}")
    public ResponseEntity<ApprovalResponse> getApprovalByNumber(
            @PathVariable String approvalNumber) {

        return ResponseEntity.ok(
                approvalService.getApprovalByNumber(approvalNumber));
    }

    @GetMapping("/customer/{customerId}")
    public ResponseEntity<List<ApprovalResponse>> getApprovalsByCustomer(
            @PathVariable Long customerId,
            @RequestParam(required = false) ApprovalStatus status) {

        if (status != null) {
            return ResponseEntity.ok(
                    approvalService.getApprovalsByCustomerAndStatus(customerId, status));
        }

        return ResponseEntity.ok(
                approvalService.getApprovalsByCustomer(customerId));
    }

    @GetMapping("/claim/{claimId}")
    public ResponseEntity<List<ApprovalResponse>> getApprovalsByClaim(
            @PathVariable Long claimId) {

        return ResponseEntity.ok(approvalService.getApprovalsByClaim(claimId));
    }

    @GetMapping("/policy/{policyId}")
    public ResponseEntity<List<ApprovalResponse>> getApprovalsByPolicy(
            @PathVariable Long policyId) {

        return ResponseEntity.ok(approvalService.getApprovalsByPolicy(policyId));
    }

    @GetMapping("/status/{status}")
    public ResponseEntity<List<ApprovalResponse>> getApprovalsByStatus(
            @PathVariable ApprovalStatus status) {

        return ResponseEntity.ok(approvalService.getApprovalsByStatus(status));
    }

    @GetMapping("/type/{type}")
    public ResponseEntity<List<ApprovalResponse>> getApprovalsByType(
            @PathVariable ApprovalType type) {

        return ResponseEntity.ok(approvalService.getApprovalsByType(type));
    }

    @GetMapping("/priority/{priority}")
    public ResponseEntity<List<ApprovalResponse>> getApprovalsByPriority(
            @PathVariable ApprovalPriority priority) {

        return ResponseEntity.ok(approvalService.getApprovalsByPriority(priority));
    }

    @GetMapping("/reviewer/{reviewerId}")
    public ResponseEntity<List<ApprovalResponse>> getApprovalsByReviewer(
            @PathVariable Long reviewerId) {

        return ResponseEntity.ok(approvalService.getApprovalsByReviewer(reviewerId));
    }

    // UPDATE
    @PutMapping("/{id}")
    public ResponseEntity<ApprovalResponse> updateApproval(
            @PathVariable Long id,
            @Valid @RequestBody ApprovalUpdateRequest request) {

        return ResponseEntity.ok(
                approvalService.updateApproval(id, request));
    }

    // DECISION - UPDATED FOR CLAIM SERVICE SYNCHRONIZATION
    @PatchMapping("/{id}/decide")
    public ResponseEntity<ApprovalResponse> makeDecision(
            @PathVariable Long id,
            @RequestHeader("X-Auth-User-Login") String userLogin,
            @Valid @RequestBody ApprovalDecisionRequest request) {

        return ResponseEntity.ok(
                approvalService.makeDecision(id, request, userLogin));
    }

    @PatchMapping("/{id}/remarks")
    public ResponseEntity<ApprovalResponse> addRemarks(
            @PathVariable Long id,
            @Valid @RequestBody ApprovalRemarksRequest request) {

        return ResponseEntity.ok(
                approvalService.addRemarks(id, request));
    }

    @PatchMapping("/{id}/withdraw")
    public ResponseEntity<ApprovalResponse> withdrawApproval(
            @PathVariable Long id) {

        return ResponseEntity.ok(
                approvalService.withdrawApproval(id));
    }

    // DELETE
    @DeleteMapping("/{id}")
    public ResponseEntity<Void> deleteApproval(@PathVariable Long id) {

        approvalService.deleteApproval(id);
        return ResponseEntity.noContent().build();
    }
}
