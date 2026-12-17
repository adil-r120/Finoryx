package com.jpmc.midascore.dto;

import com.fasterxml.jackson.annotation.JsonIgnoreProperties;

import java.util.List;

@JsonIgnoreProperties(ignoreUnknown = true)
public class FraudPredictionResponse {
    private Double riskScore;
    private String riskLevel;
    private Boolean suspicious;
    private String modelVersion;
    private List<String> riskIndicators;

    public FraudPredictionResponse() {
    }

    public FraudPredictionResponse(
            Double riskScore,
            String riskLevel,
            Boolean suspicious,
            String modelVersion,
            List<String> riskIndicators) {
        this.riskScore = riskScore;
        this.riskLevel = riskLevel;
        this.suspicious = suspicious;
        this.modelVersion = modelVersion;
        this.riskIndicators = riskIndicators;
    }

    public Double getRiskScore() {
        return riskScore;
    }

    public void setRiskScore(Double riskScore) {
        this.riskScore = riskScore;
    }

    public String getRiskLevel() {
        return riskLevel;
    }

    public void setRiskLevel(String riskLevel) {
        this.riskLevel = riskLevel;
    }

    public Boolean getSuspicious() {
        return suspicious;
    }

    public void setSuspicious(Boolean suspicious) {
        this.suspicious = suspicious;
    }

    public String getModelVersion() {
        return modelVersion;
    }

    public void setModelVersion(String modelVersion) {
        this.modelVersion = modelVersion;
    }

    public List<String> getRiskIndicators() {
        return riskIndicators;
    }

    public void setRiskIndicators(List<String> riskIndicators) {
        this.riskIndicators = riskIndicators;
    }
}
