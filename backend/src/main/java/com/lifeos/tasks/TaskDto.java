package com.lifeos.tasks;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

import java.time.LocalDate;
import java.time.OffsetDateTime;

public class TaskDto {

    public record CreateRequest(
        @NotBlank @Size(max = 500) String title,
        String description,
        Task.TaskPriority priority,
        LocalDate dueDate,
        String category,
        Long projectId
    ) {}

    public record UpdateRequest(
        @Size(max = 500) String title,
        String description,
        Task.TaskStatus status,
        Task.TaskPriority priority,
        LocalDate dueDate,
        String category,
        Long projectId
    ) {}

    public record TaskResponse(
        Long id,
        String title,
        String description,
        Task.TaskStatus status,
        Task.TaskPriority priority,
        LocalDate dueDate,
        Long projectId,
        String category,
        boolean isRecurring,
        OffsetDateTime completedAt,
        int sortOrder,
        boolean isOverdue
    ) {}
}
