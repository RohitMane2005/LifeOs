package com.lifeos.goals;

import com.lifeos.common.ResourceNotFoundException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.LocalDate;
import java.time.temporal.ChronoUnit;
import java.util.List;

@Service
@Transactional
public class GoalService {

    private final GoalRepository goalRepository;

    public GoalService(GoalRepository goalRepository) {
        this.goalRepository = goalRepository;
    }

    public Goal create(Long userId, GoalDto.CreateRequest req) {
        Goal goal = new Goal();
        goal.setUserId(userId);
        goal.setTitle(req.title());
        goal.setDescription(req.description());
        goal.setType(req.type());
        goal.setTargetValue(req.targetValue());
        goal.setCurrentValue(BigDecimal.ZERO);
        goal.setUnit(req.unit());
        goal.setStartDate(req.startDate() != null ? req.startDate() : LocalDate.now());
        goal.setTargetDate(req.targetDate());
        goal.setCategory(req.category());
        return goalRepository.save(goal);
    }

    public Goal update(Long userId, Long goalId, GoalDto.UpdateRequest req) {
        Goal goal = getOwned(userId, goalId);
        if (req.title() != null) goal.setTitle(req.title());
        if (req.description() != null) goal.setDescription(req.description());
        if (req.targetValue() != null) goal.setTargetValue(req.targetValue());
        if (req.currentValue() != null) goal.setCurrentValue(req.currentValue());
        if (req.unit() != null) goal.setUnit(req.unit());
        if (req.targetDate() != null) goal.setTargetDate(req.targetDate());
        if (req.category() != null) goal.setCategory(req.category());
        if (req.status() != null) goal.setStatus(req.status());

        // Auto-complete if currentValue reaches targetValue for NUMERIC goals
        if (goal.getType() == Goal.GoalType.NUMERIC
            && goal.getCurrentValue() != null
            && goal.getTargetValue() != null
            && goal.getCurrentValue().compareTo(goal.getTargetValue()) >= 0
            && goal.getStatus() == Goal.GoalStatus.ACTIVE) {
            goal.setStatus(Goal.GoalStatus.COMPLETED);
        }
        return goalRepository.save(goal);
    }

    public void delete(Long userId, Long goalId) {
        goalRepository.delete(getOwned(userId, goalId));
    }

    @Transactional(readOnly = true)
    public List<Goal> getGoals(Long userId, boolean activeOnly) {
        if (activeOnly) {
            return goalRepository.findByUserIdAndStatusOrderBySortOrderAsc(userId, Goal.GoalStatus.ACTIVE);
        }
        return goalRepository.findByUserIdOrderBySortOrderAsc(userId);
    }

    public GoalDto.GoalResponse toResponse(Goal goal) {
        double progress = 0.0;
        if (goal.getType() == Goal.GoalType.NUMERIC && goal.getTargetValue() != null
            && goal.getTargetValue().compareTo(BigDecimal.ZERO) > 0 && goal.getCurrentValue() != null) {
            progress = goal.getCurrentValue()
                .divide(goal.getTargetValue(), 4, RoundingMode.HALF_UP)
                .doubleValue() * 100;
            progress = Math.min(progress, 100.0);
        } else if (goal.getType() == Goal.GoalType.BOOLEAN) {
            progress = goal.getStatus() == Goal.GoalStatus.COMPLETED ? 100.0 : 0.0;
        }

        long daysRemaining = goal.getTargetDate() != null
            ? ChronoUnit.DAYS.between(LocalDate.now(), goal.getTargetDate())
            : -1;

        return new GoalDto.GoalResponse(
            goal.getId(), goal.getTitle(), goal.getDescription(),
            goal.getType(), goal.getTargetValue(), goal.getCurrentValue(),
            goal.getUnit(), goal.getStartDate(), goal.getTargetDate(),
            goal.getStatus(), goal.getCategory(),
            Math.round(progress * 100.0) / 100.0, daysRemaining
        );
    }

    private Goal getOwned(Long userId, Long goalId) {
        Goal goal = goalRepository.findById(goalId)
            .orElseThrow(() -> new ResourceNotFoundException("Goal", goalId));
        if (!goal.getUserId().equals(userId)) {
            throw new ResourceNotFoundException("Goal", goalId);
        }
        return goal;
    }
}
