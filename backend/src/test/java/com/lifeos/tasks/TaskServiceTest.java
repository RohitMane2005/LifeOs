package com.lifeos.tasks;

import com.lifeos.common.ResourceNotFoundException;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Nested;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.time.LocalDate;
import java.time.OffsetDateTime;
import java.util.List;
import java.util.Optional;

import static org.assertj.core.api.Assertions.*;
import static org.mockito.ArgumentMatchers.*;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class TaskServiceTest {

    @Mock
    private TaskRepository taskRepository;

    @InjectMocks
    private TaskService taskService;

    private static final Long USER_ID = 1L;
    private static final Long TASK_ID = 10L;

    private Task createTestTask() {
        Task task = new Task();
        task.setId(TASK_ID);
        task.setUserId(USER_ID);
        task.setTitle("Buy groceries");
        task.setDescription("Milk, eggs, bread");
        task.setStatus(Task.TaskStatus.TODO);
        task.setPriority(Task.TaskPriority.MEDIUM);
        task.setDueDate(LocalDate.of(2026, 10, 25));
        task.setCategory("Personal");
        return task;
    }

    // ---- Create ----

    @Nested
    @DisplayName("create")
    class CreateTests {

        @Test
        @DisplayName("should create task with all fields")
        void shouldCreateWithAllFields() {
            TaskDto.CreateRequest req = new TaskDto.CreateRequest(
                "Complete project", "Finish the backend API",
                Task.TaskPriority.HIGH, LocalDate.of(2026, 11, 1),
                "Work", 1L
            );

            when(taskRepository.save(any(Task.class))).thenAnswer(inv -> {
                Task t = inv.getArgument(0);
                t.setId(1L);
                return t;
            });

            Task result = taskService.create(USER_ID, req);

            assertThat(result.getUserId()).isEqualTo(USER_ID);
            assertThat(result.getTitle()).isEqualTo("Complete project");
            assertThat(result.getPriority()).isEqualTo(Task.TaskPriority.HIGH);
            assertThat(result.getCategory()).isEqualTo("Work");
            assertThat(result.getProjectId()).isEqualTo(1L);
        }

        @Test
        @DisplayName("should default priority to MEDIUM when null")
        void shouldDefaultPriority() {
            TaskDto.CreateRequest req = new TaskDto.CreateRequest(
                "Simple task", null, null, null, null, null
            );

            when(taskRepository.save(any(Task.class))).thenAnswer(inv -> inv.getArgument(0));

            Task result = taskService.create(USER_ID, req);

            assertThat(result.getPriority()).isEqualTo(Task.TaskPriority.MEDIUM);
        }
    }

    // ---- Update ----

    @Nested
    @DisplayName("update")
    class UpdateTests {

        @Test
        @DisplayName("should update only non-null fields")
        void shouldUpdatePartially() {
            Task existing = createTestTask();
            when(taskRepository.findById(TASK_ID)).thenReturn(Optional.of(existing));
            when(taskRepository.save(any(Task.class))).thenAnswer(inv -> inv.getArgument(0));

            TaskDto.UpdateRequest req = new TaskDto.UpdateRequest(
                "Buy organic groceries", null, null, null, null, null, null
            );

            Task result = taskService.update(USER_ID, TASK_ID, req);

            assertThat(result.getTitle()).isEqualTo("Buy organic groceries");
            assertThat(result.getDescription()).isEqualTo("Milk, eggs, bread"); // unchanged
        }

        @Test
        @DisplayName("should set completedAt when status changes to COMPLETED")
        void shouldSetCompletedAt() {
            Task existing = createTestTask();
            when(taskRepository.findById(TASK_ID)).thenReturn(Optional.of(existing));
            when(taskRepository.save(any(Task.class))).thenAnswer(inv -> inv.getArgument(0));

            TaskDto.UpdateRequest req = new TaskDto.UpdateRequest(
                null, null, Task.TaskStatus.COMPLETED, null, null, null, null
            );

            Task result = taskService.update(USER_ID, TASK_ID, req);

            assertThat(result.getStatus()).isEqualTo(Task.TaskStatus.COMPLETED);
            assertThat(result.getCompletedAt()).isNotNull();
        }

        @Test
        @DisplayName("should clear completedAt when moving back from COMPLETED")
        void shouldClearCompletedAt() {
            Task existing = createTestTask();
            existing.setStatus(Task.TaskStatus.COMPLETED);
            existing.setCompletedAt(OffsetDateTime.now());

            when(taskRepository.findById(TASK_ID)).thenReturn(Optional.of(existing));
            when(taskRepository.save(any(Task.class))).thenAnswer(inv -> inv.getArgument(0));

            TaskDto.UpdateRequest req = new TaskDto.UpdateRequest(
                null, null, Task.TaskStatus.TODO, null, null, null, null
            );

            Task result = taskService.update(USER_ID, TASK_ID, req);

            assertThat(result.getStatus()).isEqualTo(Task.TaskStatus.TODO);
            assertThat(result.getCompletedAt()).isNull();
        }

        @Test
        @DisplayName("should not overwrite existing completedAt when re-completing")
        void shouldNotOverwriteCompletedAt() {
            Task existing = createTestTask();
            OffsetDateTime originalCompletedAt = OffsetDateTime.now().minusDays(1);
            existing.setStatus(Task.TaskStatus.COMPLETED);
            existing.setCompletedAt(originalCompletedAt);

            when(taskRepository.findById(TASK_ID)).thenReturn(Optional.of(existing));
            when(taskRepository.save(any(Task.class))).thenAnswer(inv -> inv.getArgument(0));

            TaskDto.UpdateRequest req = new TaskDto.UpdateRequest(
                null, null, Task.TaskStatus.COMPLETED, null, null, null, null
            );

            Task result = taskService.update(USER_ID, TASK_ID, req);

            assertThat(result.getCompletedAt()).isEqualTo(originalCompletedAt);
        }

        @Test
        @DisplayName("should throw when task not found")
        void shouldThrowNotFound() {
            when(taskRepository.findById(99L)).thenReturn(Optional.empty());

            assertThatThrownBy(() -> taskService.update(USER_ID, 99L,
                new TaskDto.UpdateRequest(null, null, null, null, null, null, null)))
                .isInstanceOf(ResourceNotFoundException.class);
        }

        @Test
        @DisplayName("should throw when user does not own the task")
        void shouldThrowNotOwned() {
            Task task = createTestTask();
            task.setUserId(999L);
            when(taskRepository.findById(TASK_ID)).thenReturn(Optional.of(task));

            assertThatThrownBy(() -> taskService.update(USER_ID, TASK_ID,
                new TaskDto.UpdateRequest(null, null, null, null, null, null, null)))
                .isInstanceOf(ResourceNotFoundException.class);
        }
    }

    // ---- Delete ----

    @Nested
    @DisplayName("delete")
    class DeleteTests {

        @Test
        @DisplayName("should delete owned task")
        void shouldDelete() {
            Task task = createTestTask();
            when(taskRepository.findById(TASK_ID)).thenReturn(Optional.of(task));

            taskService.delete(USER_ID, TASK_ID);

            verify(taskRepository).delete(task);
        }

        @Test
        @DisplayName("should throw when deleting non-existent task")
        void shouldThrowOnMissing() {
            when(taskRepository.findById(99L)).thenReturn(Optional.empty());

            assertThatThrownBy(() -> taskService.delete(USER_ID, 99L))
                .isInstanceOf(ResourceNotFoundException.class);
        }
    }

    // ---- Get Tasks ----

    @Nested
    @DisplayName("getTasks")
    class GetTasksTests {

        @Test
        @DisplayName("should return incomplete tasks when includeCompleted is false")
        void shouldReturnIncomplete() {
            List<Task> tasks = List.of(createTestTask());
            when(taskRepository.findByUserIdAndStatusInOrderBySortOrderAsc(
                eq(USER_ID), eq(List.of(Task.TaskStatus.TODO, Task.TaskStatus.IN_PROGRESS))))
                .thenReturn(tasks);

            List<Task> result = taskService.getTasks(USER_ID, false);

            assertThat(result).hasSize(1);
        }

        @Test
        @DisplayName("should return all tasks when includeCompleted is true")
        void shouldReturnAll() {
            when(taskRepository.findByUserIdOrderBySortOrderAsc(USER_ID))
                .thenReturn(List.of(createTestTask()));

            taskService.getTasks(USER_ID, true);

            verify(taskRepository).findByUserIdOrderBySortOrderAsc(USER_ID);
        }
    }

    // ---- Response Mapping ----

    @Nested
    @DisplayName("toResponse")
    class ToResponseTests {

        @Test
        @DisplayName("should mark task as overdue when past due date and not completed")
        void shouldMarkOverdue() {
            Task task = createTestTask();
            task.setDueDate(LocalDate.now().minusDays(1));
            task.setStatus(Task.TaskStatus.TODO);

            TaskDto.TaskResponse response = taskService.toResponse(task);

            assertThat(response.isOverdue()).isTrue();
        }

        @Test
        @DisplayName("should NOT mark completed task as overdue even with past due date")
        void shouldNotMarkCompletedAsOverdue() {
            Task task = createTestTask();
            task.setDueDate(LocalDate.now().minusDays(1));
            task.setStatus(Task.TaskStatus.COMPLETED);

            TaskDto.TaskResponse response = taskService.toResponse(task);

            assertThat(response.isOverdue()).isFalse();
        }

        @Test
        @DisplayName("should NOT mark cancelled task as overdue")
        void shouldNotMarkCancelledAsOverdue() {
            Task task = createTestTask();
            task.setDueDate(LocalDate.now().minusDays(1));
            task.setStatus(Task.TaskStatus.CANCELLED);

            TaskDto.TaskResponse response = taskService.toResponse(task);

            assertThat(response.isOverdue()).isFalse();
        }

        @Test
        @DisplayName("should NOT mark task as overdue when due date is in future")
        void shouldNotMarkFutureAsOverdue() {
            Task task = createTestTask();
            task.setDueDate(LocalDate.now().plusDays(5));
            task.setStatus(Task.TaskStatus.TODO);

            TaskDto.TaskResponse response = taskService.toResponse(task);

            assertThat(response.isOverdue()).isFalse();
        }

        @Test
        @DisplayName("should NOT be overdue when due date is null")
        void shouldNotBeOverdueWithoutDueDate() {
            Task task = createTestTask();
            task.setDueDate(null);
            task.setStatus(Task.TaskStatus.TODO);

            TaskDto.TaskResponse response = taskService.toResponse(task);

            assertThat(response.isOverdue()).isFalse();
        }

        @Test
        @DisplayName("should map all fields correctly")
        void shouldMapFields() {
            Task task = createTestTask();
            task.setDueDate(LocalDate.now().plusDays(5));

            TaskDto.TaskResponse response = taskService.toResponse(task);

            assertThat(response.id()).isEqualTo(TASK_ID);
            assertThat(response.title()).isEqualTo("Buy groceries");
            assertThat(response.status()).isEqualTo(Task.TaskStatus.TODO);
            assertThat(response.priority()).isEqualTo(Task.TaskPriority.MEDIUM);
            assertThat(response.category()).isEqualTo("Personal");
        }
    }
}
