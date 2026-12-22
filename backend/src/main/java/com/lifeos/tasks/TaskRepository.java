package com.lifeos.tasks;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.time.LocalDate;
import java.util.List;

public interface TaskRepository extends JpaRepository<Task, Long> {

    List<Task> findByUserIdAndStatusInOrderBySortOrderAsc(Long userId, List<Task.TaskStatus> statuses);

    List<Task> findByUserIdOrderBySortOrderAsc(Long userId);

    List<Task> findByUserIdAndDueDateAndStatusNot(Long userId, LocalDate dueDate, Task.TaskStatus status);

    @Query("SELECT t FROM Task t WHERE t.userId = :userId AND t.dueDate <= :date " +
           "AND t.status NOT IN ('COMPLETED', 'CANCELLED') ORDER BY t.dueDate, t.priority DESC")
    List<Task> findOverdue(@Param("userId") Long userId, @Param("date") LocalDate date);

    @Query("SELECT COUNT(t) FROM Task t WHERE t.userId = :userId AND t.status = 'COMPLETED' " +
           "AND t.completedAt >= :since")
    long countCompletedSince(@Param("userId") Long userId, @Param("since") java.time.OffsetDateTime since);
}
