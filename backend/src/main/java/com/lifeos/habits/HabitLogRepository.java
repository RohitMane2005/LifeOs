package com.lifeos.habits;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.time.LocalDate;
import java.util.List;
import java.util.Optional;

public interface HabitLogRepository extends JpaRepository<HabitLog, Long> {

    Optional<HabitLog> findByHabitIdAndScheduledDate(Long habitId, LocalDate scheduledDate);

    List<HabitLog> findByHabitIdAndScheduledDateBetweenOrderByScheduledDateAsc(
        Long habitId, LocalDate start, LocalDate end);

    List<HabitLog> findByHabitIdInAndScheduledDateBetween(
        List<Long> habitIds, LocalDate start, LocalDate end);

    @Query("SELECT COUNT(l) FROM HabitLog l WHERE l.habitId = :habitId AND l.completed = true " +
           "AND l.scheduledDate BETWEEN :start AND :end")
    long countCompletedBetween(@Param("habitId") Long habitId,
                               @Param("start") LocalDate start,
                               @Param("end") LocalDate end);

    @Query("SELECT COUNT(l) FROM HabitLog l WHERE l.habitId = :habitId " +
           "AND l.scheduledDate BETWEEN :start AND :end")
    long countLogsBetween(@Param("habitId") Long habitId,
                          @Param("start") LocalDate start,
                          @Param("end") LocalDate end);

    @Query("SELECT l FROM HabitLog l WHERE l.habitId = :habitId AND l.completed = true " +
           "ORDER BY l.scheduledDate DESC")
    List<HabitLog> findCompletedLogsDesc(@Param("habitId") Long habitId);
}
