package com.lifeos.goals;

import com.lifeos.common.ApiResponse;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/v1/goals")
public class GoalController {

    private final GoalService goalService;
    private static final Long CURRENT_USER_ID = 1L;

    public GoalController(GoalService goalService) {
        this.goalService = goalService;
    }

    @GetMapping
    public ResponseEntity<ApiResponse<List<GoalDto.GoalResponse>>> getGoals(
            @RequestParam(defaultValue = "true") boolean activeOnly) {
        List<GoalDto.GoalResponse> goals = goalService.getGoals(CURRENT_USER_ID, activeOnly)
            .stream().map(goalService::toResponse).toList();
        return ResponseEntity.ok(ApiResponse.ok(goals));
    }

    @PostMapping
    public ResponseEntity<ApiResponse<GoalDto.GoalResponse>> createGoal(
            @Valid @RequestBody GoalDto.CreateRequest request) {
        Goal goal = goalService.create(CURRENT_USER_ID, request);
        return ResponseEntity.status(HttpStatus.CREATED)
            .body(ApiResponse.ok(goalService.toResponse(goal)));
    }

    @PatchMapping("/{id}")
    public ResponseEntity<ApiResponse<GoalDto.GoalResponse>> updateGoal(
            @PathVariable Long id,
            @Valid @RequestBody GoalDto.UpdateRequest request) {
        Goal goal = goalService.update(CURRENT_USER_ID, id, request);
        return ResponseEntity.ok(ApiResponse.ok(goalService.toResponse(goal)));
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> deleteGoal(@PathVariable Long id) {
        goalService.delete(CURRENT_USER_ID, id);
        return ResponseEntity.noContent().build();
    }
}
