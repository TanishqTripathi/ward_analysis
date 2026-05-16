package com.ward.analytics.service;

import com.ward.analytics.entity.Candidate;
import com.ward.analytics.repository.CandidateRepository;
import org.springframework.stereotype.Service;

import java.util.List;
import java.util.Optional;

@Service
public class CandidateService {

    private final CandidateRepository repository;

    public CandidateService(CandidateRepository repository) {
        this.repository = repository;
    }

    public List<Candidate> getAllCandidates() {
        return repository.findAll();
    }

    public Optional<Candidate> getCandidateById(Long id) {
        return repository.findById(id);
    }

    public Candidate saveCandidate(Candidate candidate) {
        calculateScoreAndTier(candidate);
        return repository.save(candidate);
    }

    public void deleteCandidate(Long id) {
        repository.deleteById(id);
    }

    private void calculateScoreAndTier(Candidate c) {
        int voters = c.getVoters() != null ? c.getVoters() : 0;
        
        int water = c.getWater() != null ? c.getWater() : 3;
        int road = c.getRoad() != null ? c.getRoad() : 3;
        int sanitation = c.getSanitation() != null ? c.getSanitation() : 3;
        int verifier = c.getVerifier() != null ? c.getVerifier() : 3;
        int network = c.getNetwork() != null ? c.getNetwork() : 10;
        int experience = c.getExperience() != null ? c.getExperience() : 3;
        int popularity = c.getPopularity() != null ? c.getPopularity() : 3;

        double issueScore = Math.round(((water + road + sanitation) / 15.0) * 25.0);
        int voterScore = voters > 5000 ? 15 : voters > 3000 ? 10 : voters > 1000 ? 7 : 4;
        int fieldScore = verifier * 4;
        int expScore = experience * 2;
        int popScore = popularity * 2;

        int total = (int) Math.min(100, issueScore + voterScore + fieldScore + network + expScore + popScore);
        c.setScore(total);

        if (total >= 80) c.setTier("Elite");
        else if (total >= 65) c.setTier("Strong");
        else if (total >= 50) c.setTier("Competitive");
        else c.setTier("Weak");
    }
}
