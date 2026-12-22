package com.lifeos.goals;

import com.lifeos.common.ResourceNotFoundException;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Nested;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;
import java.util.Optional;

import static org.assertj.core.api.Assertions.*;
import static org.mockito.ArgumentMatchers.*;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class GoalServiceTest {

    @Mock
    private GoalRepository goalRepository;

    @InjectMocks
    private GoalService goalService;

    private static final Long USER_ID = 1L;
    private static final Long GOAL_ID = 10L;

    private Goal createTestGoal() {
        Goal goal = new Goal();
        goal.setId(GOAL_ID);
        goal.setUserId(USER_ID);
        goal.setTitle("Save $10,000");
        goal.setDescription("Emergency fund");
        goal.setType(Goal.GoalType.NUMERIC);
        goal.setTargetValue(new BigDecimal("10000"));
        goal.setCurrentValue(new BigDecimal("5000"));
        goal.setUnit("USD");
        goal.setStartDate(LocalDate.of(2026, 1, 1));
        goal.setTargetDate(LocalDate.of(2026, 12, 31));
        goal.setStatus(Goal.GoalStatus.ACTIVE);
        goal.setCategory("Finance");
        return goal;
    }

    // ---- Create ----

    @Nested
    @DisplayName("create")
    class CreateTests {

        @Test
        @DisplayName("should create a NUMERIC goal with all fields")
        void shouldCreateNumericGoal() {
            GoalDto.CreateRequest req = new GoalDto.CreateRequest(
                "Read 50 books", "Reading challenge", Goal.GoalType.NUMERIC,
                new BigDecimal("50"), "books",
                LocalDate.of(2026, 1, 1), LocalDate.of(2026, 12, 31), "Personal"
            );

            when(goalRepository.save(any(Goal.class))).thenAnswer(inv -> {
                Goal g = inv.getArgument(0);
                g.setId(1L);
                return g;
            });

            Goal result = goalService.create(USER_ID, req);

            assertThat(result.getUserId()).isEqualTo(USER_ID);
            assertThat(result.getTitle()).isEqualTo("Read 50 books");
            assertThat(result.getType()).isEqualTo(Goal.GoalType.NUMERIC);
            assertThat(result.getTargetValue()).isEqualByComparingTo(new BigDecimal("50"));
            assertThat(result.getCurrentValue()).isEqualByComparingTo(BigDecimal.ZERO);
            assertThat(result.getUnit()).isEqualTo("books");
        }

        @Test
        @DisplayName("should create a BOOLEAN goal")
        void shouldCreateBooleanGoal() {
            GoalDto.CreateRequest req = new GoalDto.CreateRequest(
                "Get promoted", null, Goal.GoalType.BOOLEAN,
                null, null, null, null, "Career"
            );

            when(goalRepository.save(any(Goal.class))).thenAnswer(inv -> inv.getArgument(0));

            Goal result = goalService.create(USER_ID, req);

            assertThat(result.getType()).isEqualTo(Goal.GoalType.BOOLEAN);
            assertThat(result.getStartDate()).isEqualTo(LocalDate.now());
        }
    }

    // ---- Update ----

    @Nested
    @DisplayName("update")
    class UpdateTests {

        @Test
        @DisplayName("should update only non-null fields")
        void shouldPartialUpdate() {
            Goal existing = createTestGoal();
            when(goalRepository.findById(GOAL_ID)).thenReturn(Optional.of(existing));
            when(goalRepository.save(any(Goal.class))).thenAnswer(inv -> inv.getArgument(0));

            GoalDto.UpdateRequest req = new GoalDto.UpdateRequest(
                "Save $15,000", null, new BigDecimal("15000"),
                null, null, null, null, null
            );

            Goal result = goalService.update(USER_ID, GOAL_ID, req);

            assertThat(result.getTitle()).isEqualTo("Save $15,000");
            assertThat(result.getTargetValue()).isEqualByComparingTo(new BigDecimal("15000"));
            assertThat(result.getDescription()).isEqualTo("Emergency fund"); // unchanged
        }

        @Test
        @DisplayName("should auto-complete NUMERIC goal when currentValue >= targetValue")
        void shouldAutoComplete() {
            Goal existing = createTestGoal();
            existing.setTargetValue(new BigDecimal("100"));
            existing.setCurrentValue(new BigDecimal("50"));

            when(goalRepository.findById(GOAL_ID)).thenReturn(Optional.of(existing));
            when(goalRepository.save(any(Goal.class))).thenAnswer(inv -> inv.getArgument(0));

            GoalDto.UpdateRequest req = new GoalDto.UpdateRequest(
                null, null, null, new BigDecimal("100"),
                null, null, null, null
            );

            Goal result = goalService.update(USER_ID, GOAL_ID, req);

            assertThat(result.getStatus()).isEqualTo(Goal.GoalStatus.COMPLETED);
        }

        @Test
        @DisplayName("should NOT auto-complete when currentValue < targetValue")
        void shouldNotAutoCompleteBelow() {
            Goal existing = createTestGoal();
            existing.setTargetValue(new BigDecimal("100"));

            when(goalRepository.findById(GOAL_ID)).thenReturn(Optional.of(existing));
            when(goalRepository.save(any(Goal.class))).thenAnswer(inv -> inv.getArgument(0));

            GoalDto.UpdateRequest req = new GoalDto.UpdateRequest(
                null, null, null, new BigDecimal("99"),
                null, null, null, null
            );

            Goal result = goalService.update(USER_ID, GOAL_ID, req);

            assertThat(result.getStatus()).isEqualTo(Goal.GoalStatus.ACTIVE);
        }

        @Test
        @DisplayName("should NOT auto-complete already completed goal")
        void shouldNotAutoCompleteAlreadyDone() {
            Goal existing = createTestGoal();
            existing.setStatus(Goal.GoalStatus.COMPLETED);
            existing.setTargetValue(new BigDecimal("100"));
            existing.setCurrentValue(new BigDecimal("100"));

            when(goalRepository.findById(GOAL_ID)).thenReturn(Optional.of(existing));
            when(goalRepository.save(any(Goal.class))).thenAnswer(inv -> inv.getArgument(0));

            GoalDto.UpdateRequest req = new GoalDto.UpdateRequest(
                null, null, null, new BigDecimal("120"),
                null, null, null, null
            );

            Goal result = goalService.update(USER_ID, GOAL_ID, req);

            // Status remains COMPLETED (doesn't get auto-completed again, but also stays COMPLETED)
            assertThat(result.getStatus()).isEqualTo(Goal.GoalStatus.COMPLETED);
        }

        @Test
        @DisplayName("should throw when goal not found")
        void shouldThrowNotFound() {
            when(goalRepository.findById(99L)).thenReturn(Optional.empty());

            assertThatThrownBy(() -> goalService.update(USER_ID, 99L,
                new GoalDto.UpdateRequest(null, null, null, null, null, null, null, null)))
                .isInstanceOf(ResourceNotFoundException.class);
        }

        @Test
        @DisplayName("should throw when user does not own the goal")
        void shouldThrowNotOwned() {
            Goal goal = createTestGoal();
            goal.setUserId(999L);
            when(goalRepository.findById(GOAL_ID)).thenReturn(Optional.of(goal));

            assertThatThrownBy(() -> goalService.update(USER_ID, GOAL_ID,
                new GoalDto.UpdateRequest(null, null, null, null, null, null, null, null)))
                .isInstanceOf(ResourceNotFoundException.class);
        }
    }

    // ---- Delete ----

    @Nested
    @DisplayName("delete")
    class DeleteTests {

        @Test
        @DisplayName("should delete owned goal")
        void shouldDelete() {
            Goal goal = createTestGoal();
            when(goalRepository.findById(GOAL_ID)).thenReturn(Optional.of(goal));

            goalService.delete(USER_ID, GOAL_ID);

            verify(goalRepository).delete(goal);
        }
    }

    // ---- Get Goals ----

    @Nested
    @DisplayName("getGoals")
    class GetGoalsTests {

        @Test
        @DisplayName("should return active goals only when activeOnly is true")
        void shouldReturnActive() {
            when(goalRepository.findByUserIdAndStatusOrderBySortOrderAsc(USER_ID, Goal.GoalStatus.ACTIVE))
                .thenReturn(List.of(createTestGoal()));

            List<Goal> result = goalService.getGoals(USER_ID, true);

            assertThat(result).hasSize(1);
            verify(goalRepository).findByUserIdAndStatusOrderBySortOrderAsc(USER_ID, Goal.GoalStatus.ACTIVE);
        }

        @Test
        @DisplayName("should return all goals when activeOnly is false")
        void shouldReturnAll() {
            when(goalRepository.findByUserIdOrderBySortOrderAsc(USER_ID))
                .thenReturn(List.of(createTestGoal()));

            goalService.getGoals(USER_ID, false);

            verify(goalRepository).findByUserIdOrderBySortOrderAsc(USER_ID);
        }
    }

    // ---- Response Mapping ----

    @Nested
    @DisplayName("toResponse")
    class ToResponseTests {

        @Test
        @DisplayName("should calculate progress percentage for NUMERIC goal")
        void shouldCalculateProgress() {
            Goal goal = createTestGoal();
            goal.setCurrentValue(new BigDecimal("7500"));
            goal.setTargetValue(new BigDecimal("10000"));

            GoalDto.GoalResponse response = goalService.toResponse(goal);

            assertThat(response.progressPercent()).isEqualTo(75.0);
        }

        @Test
        @DisplayName("should cap progress at 100%")
        void shouldCapProgress() {
            Goal goal = createTestGoal();
            goal.setCurrentValue(new BigDecimal("15000"));
            goal.setTargetValue(new BigDecimal("10000"));

            GoalDto.GoalResponse response = goalService.toResponse(goal);

            assertThat(response.progressPercent()).isEqualTo(100.0);
        }

        @Test
        @DisplayName("BOOLEAN goal should show 0% when ACTIVE and 100% when COMPLETED")
        void shouldShowBooleanProgress() {
            Goal activeGoal = createTestGoal();
            activeGoal.setType(Goal.GoalType.BOOLEAN);
            activeGoal.setStatus(Goal.GoalStatus.ACTIVE);

            GoalDto.GoalResponse activeResponse = goalService.toResponse(activeGoal);
            assertThat(activeResponse.progressPercent()).isEqualTo(0.0);

            Goal completedGoal = createTestGoal();
            completedGoal.setType(Goal.GoalType.BOOLEAN);
            completedGoal.setStatus(Goal.GoalStatus.COMPLETED);

            GoalDto.GoalResponse completedResponse = goalService.toResponse(completedGoal);
            assertThat(completedResponse.progressPercent()).isEqualTo(100.0);
        }

        @Test
        @DisplayName("should calculate days remaining from target date")
        void shouldCalculateDaysRemaining() {
            Goal goal = createTestGoal();
            goal.setTargetDate(LocalDate.now().plusDays(30));

            GoalDto.GoalResponse response = goalService.toResponse(goal);

            assertThat(response.daysRemaining()).isEqualTo(30);
        }

        @Test
        @DisplayName("should return -1 for daysRemaining when targetDate is null")
        void shouldReturnNegativeOneWhenNoTargetDate() {
            Goal goal = createTestGoal();
            goal.setTargetDate(null);

            GoalDto.GoalResponse response = goalService.toResponse(goal);

            assertThat(response.daysRemaining()).isEqualTo(-1);
        }

        @Test
        @DisplayName("should handle zero targetValue gracefully")
        void shouldHandleZeroTarget() {
            Goal goal = createTestGoal();
            goal.setTargetValue(BigDecimal.ZERO);

            GoalDto.GoalResponse response = goalService.toResponse(goal);

            assertThat(response.progressPercent()).isEqualTo(0.0);
        }
    }
}
