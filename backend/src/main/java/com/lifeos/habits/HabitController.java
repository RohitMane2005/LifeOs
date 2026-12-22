package com.lifeos.habits;

import com.lifeos.common.ApiResponse;
import jakarta.validation.Valid;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDate;
import java.util.List;

@RestController
@RequestMapping("/api/v1/habits")
public class HabitController {

    private final HabitService habitService;

    // TODO: Replace with authenticated user ID from security context
    private static final Long CURRENT_USER_ID = 1L;

    public HabitController(HabitService habitService) {
        this.habitService = habitService;
    }

    @GetMapping
    public ResponseEntity<ApiResponse<List<HabitDto.HabitResponse>>> getHabits(
            @RequestParam(defaultValue = "true") boolean activeOnly) {
        List<Habit> habits = habitService.getUserHabits(CURRENT_USER_ID, activeOnly);
        List<HabitDto.HabitResponse> responses = habits.stream()
            .map(habitService::toResponse)
            .toList();
        return ResponseEntity.ok(ApiResponse.ok(responses));
    }

    @GetMapping("/{id}")
    public ResponseEntity<ApiResponse<HabitDto.HabitResponse>> getHabit(@PathVariable Long id) {
        Habit habit = habitService.getHabit(CURRENT_USER_ID, id);
        return ResponseEntity.ok(ApiResponse.ok(habitService.toResponse(habit)));
    }

    @PostMapping
    public ResponseEntity<ApiResponse<HabitDto.HabitResponse>> createHabit(
            @Valid @RequestBody HabitDto.CreateRequest request) {
        Habit habit = habitService.createHabit(CURRENT_USER_ID, request);
        return ResponseEntity.status(HttpStatus.CREATED)
            .body(ApiResponse.ok(habitService.toResponse(habit)));
    }

    @PatchMapping("/{id}")
    public ResponseEntity<ApiResponse<HabitDto.HabitResponse>> updateHabit(
            @PathVariable Long id,
            @Valid @RequestBody HabitDto.UpdateRequest request) {
        Habit habit = habitService.updateHabit(CURRENT_USER_ID, id, request);
        return ResponseEntity.ok(ApiResponse.ok(habitService.toResponse(habit)));
    }

    @PostMapping("/{id}/logs")
    public ResponseEntity<ApiResponse<HabitDto.LogResponse>> logHabit(
            @PathVariable Long id,
            @Valid @RequestBody HabitDto.LogRequest request) {
        HabitLog log = habitService.logHabit(CURRENT_USER_ID, id, request);
        return ResponseEntity.status(HttpStatus.CREATED)
            .body(ApiResponse.ok(habitService.toLogResponse(log)));
    }

    @GetMapping("/{id}/logs")
    public ResponseEntity<ApiResponse<List<HabitDto.LogResponse>>> getHabitLogs(
            @PathVariable Long id,
            @RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate start,
            @RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate end) {
        List<HabitLog> logs = habitService.getHabitLogs(CURRENT_USER_ID, id, start, end);
        List<HabitDto.LogResponse> responses = logs.stream()
            .map(habitService::toLogResponse)
            .toList();
        return ResponseEntity.ok(ApiResponse.ok(responses));
    }
}
