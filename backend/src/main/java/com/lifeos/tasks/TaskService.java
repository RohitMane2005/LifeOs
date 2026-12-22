package com.lifeos.tasks;

import com.lifeos.common.ResourceNotFoundException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.time.OffsetDateTime;
import java.util.List;

@Service
@Transactional
public class TaskService {

    private final TaskRepository taskRepository;

    public TaskService(TaskRepository taskRepository) {
        this.taskRepository = taskRepository;
    }

    public Task create(Long userId, TaskDto.CreateRequest req) {
        Task task = new Task();
        task.setUserId(userId);
        task.setTitle(req.title());
        task.setDescription(req.description());
        task.setPriority(req.priority() != null ? req.priority() : Task.TaskPriority.MEDIUM);
        task.setDueDate(req.dueDate());
        task.setCategory(req.category());
        task.setProjectId(req.projectId());
        return taskRepository.save(task);
    }

    public Task update(Long userId, Long taskId, TaskDto.UpdateRequest req) {
        Task task = getOwned(userId, taskId);
        if (req.title() != null) task.setTitle(req.title());
        if (req.description() != null) task.setDescription(req.description());
        if (req.priority() != null) task.setPriority(req.priority());
        if (req.dueDate() != null) task.setDueDate(req.dueDate());
        if (req.category() != null) task.setCategory(req.category());
        if (req.projectId() != null) task.setProjectId(req.projectId());
        if (req.status() != null) {
            task.setStatus(req.status());
            if (req.status() == Task.TaskStatus.COMPLETED && task.getCompletedAt() == null) {
                task.setCompletedAt(OffsetDateTime.now());
            } else if (req.status() != Task.TaskStatus.COMPLETED) {
                task.setCompletedAt(null);
            }
        }
        return taskRepository.save(task);
    }

    public void delete(Long userId, Long taskId) {
        Task task = getOwned(userId, taskId);
        taskRepository.delete(task);
    }

    @Transactional(readOnly = true)
    public List<Task> getTasks(Long userId, boolean includeCompleted) {
        if (includeCompleted) {
            return taskRepository.findByUserIdOrderBySortOrderAsc(userId);
        }
        return taskRepository.findByUserIdAndStatusInOrderBySortOrderAsc(
            userId, List.of(Task.TaskStatus.TODO, Task.TaskStatus.IN_PROGRESS));
    }

    public TaskDto.TaskResponse toResponse(Task task) {
        boolean isOverdue = task.getDueDate() != null
            && task.getDueDate().isBefore(LocalDate.now())
            && task.getStatus() != Task.TaskStatus.COMPLETED
            && task.getStatus() != Task.TaskStatus.CANCELLED;

        return new TaskDto.TaskResponse(
            task.getId(), task.getTitle(), task.getDescription(),
            task.getStatus(), task.getPriority(), task.getDueDate(),
            task.getProjectId(), task.getCategory(), task.isRecurring(),
            task.getCompletedAt(), task.getSortOrder(), isOverdue
        );
    }

    private Task getOwned(Long userId, Long taskId) {
        Task task = taskRepository.findById(taskId)
            .orElseThrow(() -> new ResourceNotFoundException("Task", taskId));
        if (!task.getUserId().equals(userId)) {
            throw new ResourceNotFoundException("Task", taskId);
        }
        return task;
    }
}
