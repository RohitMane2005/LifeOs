package com.lifeos.goals;

import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;

public interface GoalRepository extends JpaRepository<Goal, Long> {
    List<Goal> findByUserIdAndStatusOrderBySortOrderAsc(Long userId, Goal.GoalStatus status);
    List<Goal> findByUserIdOrderBySortOrderAsc(Long userId);
}
