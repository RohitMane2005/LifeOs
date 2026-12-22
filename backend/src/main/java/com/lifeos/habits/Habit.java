package com.lifeos.habits;

import com.lifeos.common.BaseEntity;
import jakarta.persistence.*;
import java.math.BigDecimal;
import java.time.LocalDate;

@Entity
@Table(name = "habits")
public class Habit extends BaseEntity {

    @Column(name = "user_id", nullable = false)
    private Long userId;

    @Column(nullable = false)
    private String name;

    private String description;

    private String category;

    @Column(name = "tracking_type", nullable = false)
    @Enumerated(EnumType.STRING)
    private TrackingType trackingType = TrackingType.BOOLEAN;

    @Column(name = "target_value")
    private BigDecimal targetValue;

    private String unit;

    @Column(nullable = false)
    @Enumerated(EnumType.STRING)
    private Frequency frequency = Frequency.DAILY;

    @Column(name = "schedule_days")
    private String scheduleDays;

    @Column(name = "start_date", nullable = false)
    private LocalDate startDate;

    @Column(name = "end_date")
    private LocalDate endDate;

    @Column(nullable = false)
    @Enumerated(EnumType.STRING)
    private HabitStatus status = HabitStatus.ACTIVE;

    private String color;

    @Column(name = "sort_order")
    private int sortOrder;

    // Getters and setters

    public Long getUserId() { return userId; }
    public void setUserId(Long userId) { this.userId = userId; }

    public String getName() { return name; }
    public void setName(String name) { this.name = name; }

    public String getDescription() { return description; }
    public void setDescription(String description) { this.description = description; }

    public String getCategory() { return category; }
    public void setCategory(String category) { this.category = category; }

    public TrackingType getTrackingType() { return trackingType; }
    public void setTrackingType(TrackingType trackingType) { this.trackingType = trackingType; }

    public BigDecimal getTargetValue() { return targetValue; }
    public void setTargetValue(BigDecimal targetValue) { this.targetValue = targetValue; }

    public String getUnit() { return unit; }
    public void setUnit(String unit) { this.unit = unit; }

    public Frequency getFrequency() { return frequency; }
    public void setFrequency(Frequency frequency) { this.frequency = frequency; }

    public String getScheduleDays() { return scheduleDays; }
    public void setScheduleDays(String scheduleDays) { this.scheduleDays = scheduleDays; }

    public LocalDate getStartDate() { return startDate; }
    public void setStartDate(LocalDate startDate) { this.startDate = startDate; }

    public LocalDate getEndDate() { return endDate; }
    public void setEndDate(LocalDate endDate) { this.endDate = endDate; }

    public HabitStatus getStatus() { return status; }
    public void setStatus(HabitStatus status) { this.status = status; }

    public String getColor() { return color; }
    public void setColor(String color) { this.color = color; }

    public int getSortOrder() { return sortOrder; }
    public void setSortOrder(int sortOrder) { this.sortOrder = sortOrder; }

    // Enums

    public enum TrackingType { BOOLEAN, COUNT, DURATION }
    public enum Frequency { DAILY, WEEKDAYS, WEEKLY, CUSTOM }
    public enum HabitStatus { ACTIVE, PAUSED, ARCHIVED }
}
