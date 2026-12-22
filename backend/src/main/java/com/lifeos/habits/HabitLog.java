package com.lifeos.habits;

import com.lifeos.common.BaseEntity;
import jakarta.persistence.*;
import java.math.BigDecimal;
import java.time.LocalDate;

@Entity
@Table(name = "habit_logs", uniqueConstraints = {
    @UniqueConstraint(columnNames = {"habit_id", "scheduled_date"})
})
public class HabitLog extends BaseEntity {

    @Column(name = "habit_id", nullable = false)
    private Long habitId;

    @Column(name = "scheduled_date", nullable = false)
    private LocalDate scheduledDate;

    private BigDecimal value;

    @Column(nullable = false)
    private boolean completed;

    private String note;

    // Getters and setters

    public Long getHabitId() { return habitId; }
    public void setHabitId(Long habitId) { this.habitId = habitId; }

    public LocalDate getScheduledDate() { return scheduledDate; }
    public void setScheduledDate(LocalDate scheduledDate) { this.scheduledDate = scheduledDate; }

    public BigDecimal getValue() { return value; }
    public void setValue(BigDecimal value) { this.value = value; }

    public boolean isCompleted() { return completed; }
    public void setCompleted(boolean completed) { this.completed = completed; }

    public String getNote() { return note; }
    public void setNote(String note) { this.note = note; }
}
