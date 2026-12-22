package com.lifeos.goals;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import java.math.BigDecimal;
import java.time.LocalDate;

public class GoalDto {

    public record CreateRequest(
        @NotBlank String title,
        String description,
        @NotNull Goal.GoalType type,
        BigDecimal targetValue,
        String unit,
        LocalDate startDate,
        LocalDate targetDate,
        String category
    ) {}

    public record UpdateRequest(
        String title,
        String description,
        BigDecimal targetValue,
        BigDecimal currentValue,
        String unit,
        LocalDate targetDate,
        Goal.GoalStatus status,
        String category
    ) {}

    public record GoalResponse(
        Long id,
        String title,
        String description,
        Goal.GoalType type,
        BigDecimal targetValue,
        BigDecimal currentValue,
        String unit,
        LocalDate startDate,
        LocalDate targetDate,
        Goal.GoalStatus status,
        String category,
        double progressPercent,
        long daysRemaining
    ) {}
}
