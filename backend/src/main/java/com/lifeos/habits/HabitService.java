package com.lifeos.habits;

import com.lifeos.common.ResourceNotFoundException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.DayOfWeek;
import java.time.LocalDate;
import java.util.*;
import java.util.stream.Collectors;

@Service
@Transactional
public class HabitService {

    private final HabitRepository habitRepository;
    private final HabitLogRepository habitLogRepository;

    public HabitService(HabitRepository habitRepository, HabitLogRepository habitLogRepository) {
        this.habitRepository = habitRepository;
        this.habitLogRepository = habitLogRepository;
    }

    // ---- CRUD ----

    public Habit createHabit(Long userId, HabitDto.CreateRequest req) {
        Habit habit = new Habit();
        habit.setUserId(userId);
        habit.setName(req.name());
        habit.setDescription(req.description());
        habit.setCategory(req.category());
        habit.setTrackingType(req.trackingType() != null ? req.trackingType() : Habit.TrackingType.BOOLEAN);
        habit.setTargetValue(req.targetValue());
        habit.setUnit(req.unit());
        habit.setFrequency(req.frequency());
        habit.setScheduleDays(req.scheduleDays());
        habit.setStartDate(req.startDate() != null ? req.startDate() : LocalDate.now());
        habit.setEndDate(req.endDate());
        return habitRepository.save(habit);
    }

    public Habit updateHabit(Long userId, Long habitId, HabitDto.UpdateRequest req) {
        Habit habit = getOwnedHabit(userId, habitId);
        if (req.name() != null) habit.setName(req.name());
        if (req.description() != null) habit.setDescription(req.description());
        if (req.category() != null) habit.setCategory(req.category());
        if (req.trackingType() != null) habit.setTrackingType(req.trackingType());
        if (req.targetValue() != null) habit.setTargetValue(req.targetValue());
        if (req.unit() != null) habit.setUnit(req.unit());
        if (req.frequency() != null) habit.setFrequency(req.frequency());
        if (req.scheduleDays() != null) habit.setScheduleDays(req.scheduleDays());
        if (req.endDate() != null) habit.setEndDate(req.endDate());
        if (req.status() != null) habit.setStatus(req.status());
        return habitRepository.save(habit);
    }

    @Transactional(readOnly = true)
    public List<Habit> getUserHabits(Long userId, boolean activeOnly) {
        if (activeOnly) {
            return habitRepository.findByUserIdAndStatusOrderBySortOrderAsc(userId, Habit.HabitStatus.ACTIVE);
        }
        return habitRepository.findByUserIdOrderBySortOrderAsc(userId);
    }

    @Transactional(readOnly = true)
    public Habit getHabit(Long userId, Long habitId) {
        return getOwnedHabit(userId, habitId);
    }

    // ---- Logging ----

    public HabitLog logHabit(Long userId, Long habitId, HabitDto.LogRequest req) {
        Habit habit = getOwnedHabit(userId, habitId);

        // Check if log already exists for this date
        Optional<HabitLog> existing = habitLogRepository.findByHabitIdAndScheduledDate(habitId, req.date());

        HabitLog log;
        if (existing.isPresent()) {
            log = existing.get();
            log.setCompleted(req.completed());
            log.setValue(req.value());
            log.setNote(req.note());
        } else {
            log = new HabitLog();
            log.setHabitId(habitId);
            log.setScheduledDate(req.date());
            log.setCompleted(req.completed());
            log.setValue(req.value());
            log.setNote(req.note());
        }

        return habitLogRepository.save(log);
    }

    @Transactional(readOnly = true)
    public List<HabitLog> getHabitLogs(Long userId, Long habitId, LocalDate start, LocalDate end) {
        getOwnedHabit(userId, habitId); // ownership check
        return habitLogRepository.findByHabitIdAndScheduledDateBetweenOrderByScheduledDateAsc(habitId, start, end);
    }

    // ---- Response building ----

    @Transactional(readOnly = true)
    public HabitDto.HabitResponse toResponse(Habit habit) {
        LocalDate today = LocalDate.now();
        LocalDate monthStart = today.withDayOfMonth(1);

        int currentStreak = calculateCurrentStreak(habit);
        int longestStreak = calculateLongestStreak(habit);
        double completionRate = calculateCompletionRate(habit, monthStart, today);
        long totalCompleted = habitLogRepository.countCompletedBetween(
            habit.getId(), habit.getStartDate(), today);

        Optional<HabitLog> todayLog = habitLogRepository.findByHabitIdAndScheduledDate(habit.getId(), today);
        boolean completedToday = todayLog.map(HabitLog::isCompleted).orElse(false);

        return new HabitDto.HabitResponse(
            habit.getId(),
            habit.getName(),
            habit.getDescription(),
            habit.getCategory(),
            habit.getTrackingType(),
            habit.getTargetValue(),
            habit.getUnit(),
            habit.getFrequency(),
            habit.getScheduleDays(),
            habit.getStartDate(),
            habit.getEndDate(),
            habit.getStatus(),
            habit.getSortOrder(),
            currentStreak,
            longestStreak,
            completionRate,
            totalCompleted,
            completedToday
        );
    }

    public HabitDto.LogResponse toLogResponse(HabitLog log) {
        return new HabitDto.LogResponse(
            log.getId(), log.getHabitId(), log.getScheduledDate(),
            log.getValue(), log.isCompleted(), log.getNote()
        );
    }

    // ---- Streak Calculation ----

    /**
     * Current streak = consecutive scheduled dates (going backward from today) that are completed.
     * Non-scheduled days are skipped, not counted as breaks.
     */
    public int calculateCurrentStreak(Habit habit) {
        LocalDate today = LocalDate.now();
        List<HabitLog> logs = habitLogRepository.findCompletedLogsDesc(habit.getId());

        if (logs.isEmpty()) return 0;

        Set<LocalDate> completedDates = logs.stream()
            .map(HabitLog::getScheduledDate)
            .collect(Collectors.toCollection(LinkedHashSet::new));

        int streak = 0;
        LocalDate checkDate = today;
        LocalDate earliest = habit.getStartDate();

        while (!checkDate.isBefore(earliest)) {
            if (isScheduledDay(habit, checkDate)) {
                if (completedDates.contains(checkDate)) {
                    streak++;
                } else {
                    // If today is scheduled but not yet completed, check yesterday
                    if (checkDate.equals(today)) {
                        checkDate = checkDate.minusDays(1);
                        continue;
                    }
                    break;
                }
            }
            checkDate = checkDate.minusDays(1);
        }

        return streak;
    }

    /**
     * Longest streak across entire habit history.
     */
    public int calculateLongestStreak(Habit habit) {
        List<HabitLog> logs = habitLogRepository.findCompletedLogsDesc(habit.getId());
        if (logs.isEmpty()) return 0;

        // Sort ascending for forward scanning
        List<LocalDate> completedDates = logs.stream()
            .map(HabitLog::getScheduledDate)
            .sorted()
            .toList();

        Set<LocalDate> completedSet = new HashSet<>(completedDates);

        int longest = 0;
        int current = 0;
        LocalDate scanDate = completedDates.get(0);
        LocalDate lastCompleted = completedDates.get(completedDates.size() - 1);

        while (!scanDate.isAfter(lastCompleted)) {
            if (isScheduledDay(habit, scanDate)) {
                if (completedSet.contains(scanDate)) {
                    current++;
                    longest = Math.max(longest, current);
                } else {
                    current = 0;
                }
            }
            scanDate = scanDate.plusDays(1);
        }

        return longest;
    }

    /**
     * Completion rate = completed eligible / total eligible in range.
     * Excludes future dates.
     */
    public double calculateCompletionRate(Habit habit, LocalDate start, LocalDate end) {
        LocalDate today = LocalDate.now();
        LocalDate effectiveEnd = end.isAfter(today) ? today : end;
        LocalDate effectiveStart = start.isBefore(habit.getStartDate()) ? habit.getStartDate() : start;

        if (effectiveStart.isAfter(effectiveEnd)) return 0.0;

        long totalEligible = countScheduledDays(habit, effectiveStart, effectiveEnd);
        if (totalEligible == 0) return 0.0;

        long completed = habitLogRepository.countCompletedBetween(habit.getId(), effectiveStart, effectiveEnd);
        return Math.round(((double) completed / totalEligible) * 10000.0) / 100.0;
    }

    // ---- Schedule helpers ----

    /**
     * Whether a given date is a scheduled day for this habit.
     */
    public boolean isScheduledDay(Habit habit, LocalDate date) {
        if (date.isBefore(habit.getStartDate())) return false;
        if (habit.getEndDate() != null && date.isAfter(habit.getEndDate())) return false;

        return switch (habit.getFrequency()) {
            case DAILY -> true;
            case WEEKDAYS -> {
                DayOfWeek dow = date.getDayOfWeek();
                yield dow != DayOfWeek.SATURDAY && dow != DayOfWeek.SUNDAY;
            }
            case WEEKLY -> date.getDayOfWeek() == habit.getStartDate().getDayOfWeek();
            case CUSTOM -> {
                if (habit.getScheduleDays() == null || habit.getScheduleDays().isEmpty()) {
                    yield true;
                }
                Set<Integer> days = Arrays.stream(habit.getScheduleDays().split(","))
                    .map(String::trim)
                    .map(Integer::parseInt)
                    .collect(Collectors.toSet());
                yield days.contains(date.getDayOfWeek().getValue());
            }
        };
    }

    private long countScheduledDays(Habit habit, LocalDate start, LocalDate end) {
        long count = 0;
        LocalDate date = start;
        while (!date.isAfter(end)) {
            if (isScheduledDay(habit, date)) count++;
            date = date.plusDays(1);
        }
        return count;
    }

    private Habit getOwnedHabit(Long userId, Long habitId) {
        Habit habit = habitRepository.findById(habitId)
            .orElseThrow(() -> new ResourceNotFoundException("Habit", habitId));
        if (!habit.getUserId().equals(userId)) {
            throw new ResourceNotFoundException("Habit", habitId);
        }
        return habit;
    }
}
