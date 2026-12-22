package com.lifeos.tasks;

import com.lifeos.common.ApiResponse;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/v1/tasks")
public class TaskController {

    private final TaskService taskService;
    private static final Long CURRENT_USER_ID = 1L;

    public TaskController(TaskService taskService) {
        this.taskService = taskService;
    }

    @GetMapping
    public ResponseEntity<ApiResponse<List<TaskDto.TaskResponse>>> getTasks(
            @RequestParam(defaultValue = "false") boolean includeCompleted) {
        List<TaskDto.TaskResponse> tasks = taskService.getTasks(CURRENT_USER_ID, includeCompleted)
            .stream().map(taskService::toResponse).toList();
        return ResponseEntity.ok(ApiResponse.ok(tasks));
    }

    @PostMapping
    public ResponseEntity<ApiResponse<TaskDto.TaskResponse>> createTask(
            @Valid @RequestBody TaskDto.CreateRequest request) {
        Task task = taskService.create(CURRENT_USER_ID, request);
        return ResponseEntity.status(HttpStatus.CREATED)
            .body(ApiResponse.ok(taskService.toResponse(task)));
    }

    @PatchMapping("/{id}")
    public ResponseEntity<ApiResponse<TaskDto.TaskResponse>> updateTask(
            @PathVariable Long id,
            @Valid @RequestBody TaskDto.UpdateRequest request) {
        Task task = taskService.update(CURRENT_USER_ID, id, request);
        return ResponseEntity.ok(ApiResponse.ok(taskService.toResponse(task)));
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> deleteTask(@PathVariable Long id) {
        taskService.delete(CURRENT_USER_ID, id);
        return ResponseEntity.noContent().build();
    }
}
