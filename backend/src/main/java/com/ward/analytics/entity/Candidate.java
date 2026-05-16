package com.ward.analytics.entity;

import jakarta.persistence.*;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;
import org.hibernate.annotations.CreationTimestamp;
import org.hibernate.annotations.UpdateTimestamp;

import java.util.Date;

@Entity
@Table(name = "candidates")
@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class Candidate {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false)
    private String name;

    private String party;
    private String ward;
    private Integer voters;
    private String phone;
    private String email;
    private String address;

    // Issue Competency
    @Column(columnDefinition = "integer default 3")
    private Integer water;

    @Column(columnDefinition = "integer default 3")
    private Integer road;

    @Column(columnDefinition = "integer default 3")
    private Integer sanitation;

    // Field & Background
    @Column(columnDefinition = "integer default 3")
    private Integer verifier;

    @Column(columnDefinition = "integer default 10")
    private Integer network;

    @Column(columnDefinition = "integer default 3")
    private Integer experience;

    @Column(columnDefinition = "integer default 3")
    private Integer popularity;

    @Column(columnDefinition = "text")
    private String notes;

    private String status;
    private String tags;

    @Temporal(TemporalType.DATE)
    private Date electionDate;

    // Calculated fields
    private Integer score;
    private String tier;

    @CreationTimestamp
    private Date createdAt;

    @UpdateTimestamp
    private Date updatedAt;
}
