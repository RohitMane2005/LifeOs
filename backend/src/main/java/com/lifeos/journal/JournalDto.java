package com.lifeos.journal;

import jakarta.validation.constraints.NotNull;
import java.time.LocalDate;
import java.time.OffsetDateTime;

public class JournalDto {

    public record CreateRequest(
        @NotNull LocalDate entryDate,
        String title,
        String content,
        String mood,
        Integer energy,
        Long goalId,
        Long projectId
    ) {}

    public record UpdateRequest(
        String title,
        String content,
        String mood,
        Integer energy,
        Long goalId,
        Long projectId
    ) {}

    public record JournalResponse(
        Long id,
        LocalDate entryDate,
        String title,
        String content,
        String mood,
        Integer energy,
        Long goalId,
        Long projectId,
        OffsetDateTime createdAt,
        OffsetDateTime updatedAt
    ) {}
}
