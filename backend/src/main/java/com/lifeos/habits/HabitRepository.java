package com.lifeos.habits;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;

public interface HabitRepository extends JpaRepository<Habit, Long> {

    List<Habit> findByUserIdAndStatusOrderBySortOrderAsc(Long userId, Habit.HabitStatus status);

    List<Habit> findByUserIdOrderBySortOrderAsc(Long userId);

    @Query("SELECT h FROM Habit h WHERE h.userId = :userId AND h.status IN :statuses ORDER BY h.sortOrder")
    List<Habit> findByUserIdAndStatuses(@Param("userId") Long userId,
                                        @Param("statuses") List<Habit.HabitStatus> statuses);
}
