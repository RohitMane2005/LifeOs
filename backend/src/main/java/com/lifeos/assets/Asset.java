package com.lifeos.assets;

import jakarta.persistence.*;
import java.math.BigDecimal;
import java.time.LocalDate;

@Entity
@Table(name = "asset")
public class Asset {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false)
    private Long userId; // assuming simple multi‑tenant model

    @Column(nullable = false)
    private String name;

    @Column(name = "principal_amount", precision = 18, scale = 2, nullable = false)
    private BigDecimal principalAmount;

    @Column(name = "interest_rate", precision = 5, scale = 2, nullable = false)
    private BigDecimal interestRate; // percentage, e.g., 5.00 for 5 %

    @Enumerated(EnumType.STRING)
    @Column(name = "interest_type", nullable = false)
    private InterestType interestType;

    @Enumerated(EnumType.STRING)
    @Column(name = "compounding_period")
    private CompoundingPeriod compoundingPeriod; // null for FIXED

    @Column(name = "start_date", nullable = false)
    private LocalDate startDate;

    @Column(name = "created_at", nullable = false, updatable = false)
    private LocalDate createdAt = LocalDate.now();

    // getters & setters omitted for brevity

    public enum InterestType { FIXED, COMPOUND }
    public enum CompoundingPeriod { DAILY, MONTHLY, YEARLY }
}

