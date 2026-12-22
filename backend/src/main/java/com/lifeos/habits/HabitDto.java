package com.lifeos.habits;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

import java.math.BigDecimal;
import java.time.LocalDate;

public class HabitDto {

    // --- Request DTOs ---

    public record CreateRequest(
        @NotBlank @Size(max = 255) String name,
        String description,
        String category,
        Habit.TrackingType trackingType,
        BigDecimal targetValue,
        String unit,
        @NotNull Habit.Frequency frequency,
        String scheduleDays,
        LocalDate startDate,
        LocalDate endDate
    ) {}

    public record UpdateRequest(
        @Size(max = 255) String name,
        String description,
        String category,
        Habit.TrackingType trackingType,
        BigDecimal targetValue,
        String unit,
        Habit.Frequency frequency,
        String scheduleDays,
        LocalDate endDate,
        Habit.HabitStatus status
    ) {}

    public record LogRequest(
        @NotNull LocalDate date,
        boolean completed,
        BigDecimal value,
        String note
    ) {}

    // --- Response DTOs ---

    public record HabitResponse(
        Long id,
        String name,
        String description,
        String category,
        Habit.TrackingType trackingType,
        BigDecimal targetValue,
        String unit,
        Habit.Frequency frequency,
        String scheduleDays,
        LocalDate startDate,
        LocalDate endDate,
        Habit.HabitStatus status,
        int sortOrder,
        // Calculated fields
        int currentStreak,
        int longestStreak,
        double completionRate,
        long totalCompleted,
        boolean completedToday
    ) {}

    public record LogResponse(
        Long id,
        Long habitId,
        LocalDate scheduledDate,
        BigDecimal value,
        boolean completed,
        String note
    ) {}

    public record HabitStatsResponse(
        Long habitId,
        String habitName,
        int currentStreak,
        int longestStreak,
        double completionRate,
        long totalCompleted,
        long totalScheduled,
        BigDecimal averageValue
    ) {}
}
