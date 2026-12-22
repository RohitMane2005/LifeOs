package com.lifeos.habits;

import com.lifeos.common.ResourceNotFoundException;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Nested;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.math.BigDecimal;
import java.time.DayOfWeek;
import java.time.LocalDate;
import java.util.Collections;
import java.util.List;
import java.util.Optional;

import static org.assertj.core.api.Assertions.*;
import static org.mockito.ArgumentMatchers.*;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class HabitServiceTest {

    @Mock
    private HabitRepository habitRepository;

    @Mock
    private HabitLogRepository habitLogRepository;

    @InjectMocks
    private HabitService habitService;

    private static final Long USER_ID = 1L;
    private static final Long HABIT_ID = 10L;

    private Habit createTestHabit() {
        Habit habit = new Habit();
        habit.setId(HABIT_ID);
        habit.setUserId(USER_ID);
        habit.setName("Read Daily");
        habit.setDescription("Read for 30 minutes");
        habit.setCategory("Learning");
        habit.setTrackingType(Habit.TrackingType.BOOLEAN);
        habit.setFrequency(Habit.Frequency.DAILY);
        habit.setStartDate(LocalDate.of(2026, 1, 1));
        habit.setStatus(Habit.HabitStatus.ACTIVE);
        return habit;
    }

    // ---- CRUD Tests ----

    @Nested
    @DisplayName("createHabit")
    class CreateHabitTests {

        @Test
        @DisplayName("should create a habit with all fields")
        void shouldCreateWithAllFields() {
            HabitDto.CreateRequest req = new HabitDto.CreateRequest(
                "Exercise", "Gym workout", "Health",
                Habit.TrackingType.DURATION, new BigDecimal("60"),
                "minutes", Habit.Frequency.WEEKDAYS, null,
                LocalDate.of(2026, 3, 1), LocalDate.of(2026, 12, 31)
            );

            when(habitRepository.save(any(Habit.class))).thenAnswer(inv -> {
                Habit h = inv.getArgument(0);
                h.setId(1L);
                return h;
            });

            Habit result = habitService.createHabit(USER_ID, req);

            assertThat(result.getUserId()).isEqualTo(USER_ID);
            assertThat(result.getName()).isEqualTo("Exercise");
            assertThat(result.getTrackingType()).isEqualTo(Habit.TrackingType.DURATION);
            assertThat(result.getTargetValue()).isEqualByComparingTo(new BigDecimal("60"));
            assertThat(result.getFrequency()).isEqualTo(Habit.Frequency.WEEKDAYS);
            assertThat(result.getStartDate()).isEqualTo(LocalDate.of(2026, 3, 1));
            assertThat(result.getEndDate()).isEqualTo(LocalDate.of(2026, 12, 31));
        }

        @Test
        @DisplayName("should default trackingType to BOOLEAN when null")
        void shouldDefaultTrackingType() {
            HabitDto.CreateRequest req = new HabitDto.CreateRequest(
                "Meditate", null, null, null, null, null,
                Habit.Frequency.DAILY, null, null, null
            );

            when(habitRepository.save(any(Habit.class))).thenAnswer(inv -> inv.getArgument(0));

            Habit result = habitService.createHabit(USER_ID, req);

            assertThat(result.getTrackingType()).isEqualTo(Habit.TrackingType.BOOLEAN);
        }

        @Test
        @DisplayName("should default startDate to today when null")
        void shouldDefaultStartDate() {
            HabitDto.CreateRequest req = new HabitDto.CreateRequest(
                "Walk", null, null, null, null, null,
                Habit.Frequency.DAILY, null, null, null
            );

            when(habitRepository.save(any(Habit.class))).thenAnswer(inv -> inv.getArgument(0));

            Habit result = habitService.createHabit(USER_ID, req);

            assertThat(result.getStartDate()).isEqualTo(LocalDate.now());
        }
    }

    @Nested
    @DisplayName("updateHabit")
    class UpdateHabitTests {

        @Test
        @DisplayName("should update only non-null fields")
        void shouldUpdateOnlyNonNullFields() {
            Habit existing = createTestHabit();
            when(habitRepository.findById(HABIT_ID)).thenReturn(Optional.of(existing));
            when(habitRepository.save(any(Habit.class))).thenAnswer(inv -> inv.getArgument(0));

            HabitDto.UpdateRequest req = new HabitDto.UpdateRequest(
                "Read More", null, null, null, null, null, null, null, null, null
            );

            Habit result = habitService.updateHabit(USER_ID, HABIT_ID, req);

            assertThat(result.getName()).isEqualTo("Read More");
            assertThat(result.getDescription()).isEqualTo("Read for 30 minutes"); // unchanged
            assertThat(result.getCategory()).isEqualTo("Learning"); // unchanged
        }

        @Test
        @DisplayName("should throw when habit not found")
        void shouldThrowWhenNotFound() {
            when(habitRepository.findById(99L)).thenReturn(Optional.empty());

            assertThatThrownBy(() -> habitService.updateHabit(USER_ID, 99L,
                new HabitDto.UpdateRequest(null, null, null, null, null, null, null, null, null, null)))
                .isInstanceOf(ResourceNotFoundException.class);
        }

        @Test
        @DisplayName("should throw when user does not own the habit")
        void shouldThrowWhenNotOwned() {
            Habit habit = createTestHabit();
            habit.setUserId(999L); // different user
            when(habitRepository.findById(HABIT_ID)).thenReturn(Optional.of(habit));

            assertThatThrownBy(() -> habitService.updateHabit(USER_ID, HABIT_ID,
                new HabitDto.UpdateRequest(null, null, null, null, null, null, null, null, null, null)))
                .isInstanceOf(ResourceNotFoundException.class);
        }

        @Test
        @DisplayName("should update status to PAUSED")
        void shouldUpdateStatus() {
            Habit existing = createTestHabit();
            when(habitRepository.findById(HABIT_ID)).thenReturn(Optional.of(existing));
            when(habitRepository.save(any(Habit.class))).thenAnswer(inv -> inv.getArgument(0));

            HabitDto.UpdateRequest req = new HabitDto.UpdateRequest(
                null, null, null, null, null, null, null, null, null, Habit.HabitStatus.PAUSED
            );

            Habit result = habitService.updateHabit(USER_ID, HABIT_ID, req);

            assertThat(result.getStatus()).isEqualTo(Habit.HabitStatus.PAUSED);
        }
    }

    @Nested
    @DisplayName("getUserHabits")
    class GetUserHabitsTests {

        @Test
        @DisplayName("should return only active habits when activeOnly is true")
        void shouldReturnActiveOnly() {
            List<Habit> activeHabits = List.of(createTestHabit());
            when(habitRepository.findByUserIdAndStatusOrderBySortOrderAsc(USER_ID, Habit.HabitStatus.ACTIVE))
                .thenReturn(activeHabits);

            List<Habit> result = habitService.getUserHabits(USER_ID, true);

            assertThat(result).hasSize(1);
            verify(habitRepository).findByUserIdAndStatusOrderBySortOrderAsc(USER_ID, Habit.HabitStatus.ACTIVE);
            verify(habitRepository, never()).findByUserIdOrderBySortOrderAsc(any());
        }

        @Test
        @DisplayName("should return all habits when activeOnly is false")
        void shouldReturnAll() {
            when(habitRepository.findByUserIdOrderBySortOrderAsc(USER_ID))
                .thenReturn(Collections.emptyList());

            habitService.getUserHabits(USER_ID, false);

            verify(habitRepository).findByUserIdOrderBySortOrderAsc(USER_ID);
        }
    }

    // ---- Logging Tests ----

    @Nested
    @DisplayName("logHabit")
    class LogHabitTests {

        @Test
        @DisplayName("should create new log when none exists for date")
        void shouldCreateNewLog() {
            Habit habit = createTestHabit();
            LocalDate date = LocalDate.of(2026, 10, 20);

            when(habitRepository.findById(HABIT_ID)).thenReturn(Optional.of(habit));
            when(habitLogRepository.findByHabitIdAndScheduledDate(HABIT_ID, date))
                .thenReturn(Optional.empty());
            when(habitLogRepository.save(any(HabitLog.class))).thenAnswer(inv -> {
                HabitLog log = inv.getArgument(0);
                log.setId(1L);
                return log;
            });

            HabitDto.LogRequest req = new HabitDto.LogRequest(date, true, null, "Done!");

            HabitLog result = habitService.logHabit(USER_ID, HABIT_ID, req);

            assertThat(result.getHabitId()).isEqualTo(HABIT_ID);
            assertThat(result.getScheduledDate()).isEqualTo(date);
            assertThat(result.isCompleted()).isTrue();
            assertThat(result.getNote()).isEqualTo("Done!");
        }

        @Test
        @DisplayName("should update existing log for same date")
        void shouldUpdateExistingLog() {
            Habit habit = createTestHabit();
            LocalDate date = LocalDate.of(2026, 10, 20);
            HabitLog existingLog = new HabitLog();
            existingLog.setId(5L);
            existingLog.setHabitId(HABIT_ID);
            existingLog.setScheduledDate(date);
            existingLog.setCompleted(false);

            when(habitRepository.findById(HABIT_ID)).thenReturn(Optional.of(habit));
            when(habitLogRepository.findByHabitIdAndScheduledDate(HABIT_ID, date))
                .thenReturn(Optional.of(existingLog));
            when(habitLogRepository.save(any(HabitLog.class))).thenAnswer(inv -> inv.getArgument(0));

            HabitDto.LogRequest req = new HabitDto.LogRequest(date, true, new BigDecimal("5"), "Updated");

            HabitLog result = habitService.logHabit(USER_ID, HABIT_ID, req);

            assertThat(result.getId()).isEqualTo(5L);
            assertThat(result.isCompleted()).isTrue();
            assertThat(result.getValue()).isEqualByComparingTo(new BigDecimal("5"));
            assertThat(result.getNote()).isEqualTo("Updated");
        }
    }

    // ---- Schedule Logic Tests ----

    @Nested
    @DisplayName("isScheduledDay")
    class IsScheduledDayTests {

        @Test
        @DisplayName("DAILY habit should be scheduled every day")
        void dailyHabit() {
            Habit habit = createTestHabit();
            habit.setFrequency(Habit.Frequency.DAILY);

            assertThat(habitService.isScheduledDay(habit, LocalDate.of(2026, 10, 20))).isTrue(); // Monday
            assertThat(habitService.isScheduledDay(habit, LocalDate.of(2026, 10, 25))).isTrue(); // Saturday
        }

        @Test
        @DisplayName("WEEKDAYS habit should skip weekends")
        void weekdaysHabit() {
            Habit habit = createTestHabit();
            habit.setFrequency(Habit.Frequency.WEEKDAYS);

            assertThat(habitService.isScheduledDay(habit, LocalDate.of(2026, 10, 19))).isTrue();  // Monday
            assertThat(habitService.isScheduledDay(habit, LocalDate.of(2026, 10, 23))).isTrue();  // Friday
            assertThat(habitService.isScheduledDay(habit, LocalDate.of(2026, 10, 24))).isFalse(); // Saturday
            assertThat(habitService.isScheduledDay(habit, LocalDate.of(2026, 10, 25))).isFalse(); // Sunday
        }

        @Test
        @DisplayName("WEEKLY habit should match start date's day of week")
        void weeklyHabit() {
            Habit habit = createTestHabit();
            habit.setFrequency(Habit.Frequency.WEEKLY);
            habit.setStartDate(LocalDate.of(2026, 1, 5)); // Monday

            assertThat(habitService.isScheduledDay(habit, LocalDate.of(2026, 10, 19))).isTrue();  // Monday
            assertThat(habitService.isScheduledDay(habit, LocalDate.of(2026, 10, 20))).isFalse(); // Tuesday
        }

        @Test
        @DisplayName("CUSTOM habit with schedule days 1,3,5 (Mon,Wed,Fri)")
        void customHabit() {
            Habit habit = createTestHabit();
            habit.setFrequency(Habit.Frequency.CUSTOM);
            habit.setScheduleDays("1,3,5");

            assertThat(habitService.isScheduledDay(habit, LocalDate.of(2026, 10, 19))).isTrue();  // Monday (1)
            assertThat(habitService.isScheduledDay(habit, LocalDate.of(2026, 10, 20))).isFalse(); // Tuesday (2)
            assertThat(habitService.isScheduledDay(habit, LocalDate.of(2026, 10, 21))).isTrue();  // Wednesday (3)
            assertThat(habitService.isScheduledDay(habit, LocalDate.of(2026, 10, 23))).isTrue();  // Friday (5)
        }

        @Test
        @DisplayName("should return false for dates before startDate")
        void beforeStartDate() {
            Habit habit = createTestHabit();
            habit.setStartDate(LocalDate.of(2026, 6, 1));

            assertThat(habitService.isScheduledDay(habit, LocalDate.of(2026, 5, 31))).isFalse();
        }

        @Test
        @DisplayName("should return false for dates after endDate")
        void afterEndDate() {
            Habit habit = createTestHabit();
            habit.setEndDate(LocalDate.of(2026, 6, 30));

            assertThat(habitService.isScheduledDay(habit, LocalDate.of(2026, 7, 1))).isFalse();
        }

        @Test
        @DisplayName("CUSTOM with null scheduleDays should default to every day")
        void customNullScheduleDays() {
            Habit habit = createTestHabit();
            habit.setFrequency(Habit.Frequency.CUSTOM);
            habit.setScheduleDays(null);

            assertThat(habitService.isScheduledDay(habit, LocalDate.of(2026, 10, 20))).isTrue();
        }
    }

    // ---- Streak Tests ----

    @Nested
    @DisplayName("calculateCurrentStreak")
    class CurrentStreakTests {

        @Test
        @DisplayName("should return 0 when no completed logs")
        void noLogs() {
            Habit habit = createTestHabit();
            when(habitLogRepository.findCompletedLogsDesc(HABIT_ID)).thenReturn(Collections.emptyList());

            assertThat(habitService.calculateCurrentStreak(habit)).isEqualTo(0);
        }
    }

    @Nested
    @DisplayName("calculateLongestStreak")
    class LongestStreakTests {

        @Test
        @DisplayName("should return 0 when no completed logs")
        void noLogs() {
            Habit habit = createTestHabit();
            when(habitLogRepository.findCompletedLogsDesc(HABIT_ID)).thenReturn(Collections.emptyList());

            assertThat(habitService.calculateLongestStreak(habit)).isEqualTo(0);
        }
    }

    // ---- Completion Rate Tests ----

    @Nested
    @DisplayName("calculateCompletionRate")
    class CompletionRateTests {

        @Test
        @DisplayName("should return 0 when start is after end")
        void startAfterEnd() {
            Habit habit = createTestHabit();
            habit.setStartDate(LocalDate.of(2026, 12, 1));

            double rate = habitService.calculateCompletionRate(habit,
                LocalDate.of(2026, 1, 1), LocalDate.of(2026, 1, 31));

            assertThat(rate).isEqualTo(0.0);
        }

        @Test
        @DisplayName("should calculate correct rate for daily habit")
        void dailyHabitRate() {
            Habit habit = createTestHabit();
            habit.setStartDate(LocalDate.of(2026, 10, 1));

            // Use a fixed date range in the past so it doesn't depend on "today"
            LocalDate start = LocalDate.of(2026, 10, 1);
            LocalDate end = LocalDate.of(2026, 10, 10);

            when(habitLogRepository.countCompletedBetween(eq(HABIT_ID), any(), any())).thenReturn(7L);

            double rate = habitService.calculateCompletionRate(habit, start, end);

            assertThat(rate).isEqualTo(70.0);
        }
    }

    // ---- Response Mapping Tests ----

    @Nested
    @DisplayName("toResponse")
    class ToResponseTests {

        @Test
        @DisplayName("should map Habit to HabitResponse with calculated fields")
        void shouldMapToResponse() {
            Habit habit = createTestHabit();
            habit.setStartDate(LocalDate.now().minusDays(30));

            when(habitLogRepository.findCompletedLogsDesc(HABIT_ID)).thenReturn(Collections.emptyList());
            when(habitLogRepository.countCompletedBetween(eq(HABIT_ID), any(), any())).thenReturn(0L);
            when(habitLogRepository.findByHabitIdAndScheduledDate(eq(HABIT_ID), any()))
                .thenReturn(Optional.empty());

            HabitDto.HabitResponse response = habitService.toResponse(habit);

            assertThat(response.id()).isEqualTo(HABIT_ID);
            assertThat(response.name()).isEqualTo("Read Daily");
            assertThat(response.status()).isEqualTo(Habit.HabitStatus.ACTIVE);
            assertThat(response.completedToday()).isFalse();
            assertThat(response.currentStreak()).isEqualTo(0);
        }
    }

    @Nested
    @DisplayName("toLogResponse")
    class ToLogResponseTests {

        @Test
        @DisplayName("should map HabitLog to LogResponse")
        void shouldMapToLogResponse() {
            HabitLog log = new HabitLog();
            log.setId(1L);
            log.setHabitId(HABIT_ID);
            log.setScheduledDate(LocalDate.of(2026, 10, 20));
            log.setCompleted(true);
            log.setValue(new BigDecimal("30"));
            log.setNote("Good session");

            HabitDto.LogResponse response = habitService.toLogResponse(log);

            assertThat(response.id()).isEqualTo(1L);
            assertThat(response.habitId()).isEqualTo(HABIT_ID);
            assertThat(response.scheduledDate()).isEqualTo(LocalDate.of(2026, 10, 20));
            assertThat(response.completed()).isTrue();
            assertThat(response.value()).isEqualByComparingTo(new BigDecimal("30"));
            assertThat(response.note()).isEqualTo("Good session");
        }
    }
}
