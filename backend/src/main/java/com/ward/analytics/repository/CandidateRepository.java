package com.ward.analytics.repository;

import com.ward.analytics.entity.Candidate;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface CandidateRepository extends JpaRepository<Candidate, Long> {
    List<Candidate> findByWard(String ward);
    List<Candidate> findByStatus(String status);
    List<Candidate> findByTier(String tier);
}
