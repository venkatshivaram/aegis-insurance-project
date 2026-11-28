
package com.aegis.approval.client;

import org.springframework.cloud.openfeign.FeignClient;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestHeader;

import java.math.BigDecimal;
import java.time.LocalDate;

@FeignClient(name = "claim-service")
public interface ClaimClient {

    @PatchMapping("/api/claims/{id}/adjudicate")
    ClaimUpdateResponse adjudicateClaim(
            @PathVariable("id") Long id,
            @RequestHeader("X-Auth-User-Login") String userLogin,
            @RequestBody ClaimApprovalRequest request
    );

    class ClaimApprovalRequest {
        private String status;
        private BigDecimal approvedAmount;
        private String stage;
        private String rejectionReason;
        private LocalDate resolutionDate;

        public ClaimApprovalRequest() {}

        public ClaimApprovalRequest(
                String status,
                BigDecimal approvedAmount,
                String stage,
                String rejectionReason,
                LocalDate resolutionDate) {
            this.status = status;
            this.approvedAmount = approvedAmount;
            this.stage = stage;
            this.rejectionReason = rejectionReason;
            this.resolutionDate = resolutionDate;
        }

        public String getStatus() { return status; }
        public void setStatus(String status) { this.status = status; }

        public BigDecimal getApprovedAmount() { return approvedAmount; }
        public void setApprovedAmount(BigDecimal approvedAmount) {
            this.approvedAmount = approvedAmount;
        }

        public String getStage() { return stage; }
        public void setStage(String stage) { this.stage = stage; }

        public String getRejectionReason() { return rejectionReason; }
        public void setRejectionReason(String rejectionReason) {
            this.rejectionReason = rejectionReason;
        }

        public LocalDate getResolutionDate() { return resolutionDate; }
        public void setResolutionDate(LocalDate resolutionDate) {
            this.resolutionDate = resolutionDate;
        }
    }

    class ClaimUpdateResponse {
        private Long id;
        private String status;
        private BigDecimal approvedAmount;
        private String stage;

        public Long getId() { return id; }
        public void setId(Long id) { this.id = id; }

        public String getStatus() { return status; }
        public void setStatus(String status) { this.status = status; }

        public BigDecimal getApprovedAmount() { return approvedAmount; }
        public void setApprovedAmount(BigDecimal approvedAmount) {
            this.approvedAmount = approvedAmount;
        }

        public String getStage() { return stage; }
        public void setStage(String stage) { this.stage = stage; }
    }
}
