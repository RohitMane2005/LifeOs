package com.lifeos.journal;

import org.springframework.data.jpa.repository.JpaRepository;
import java.time.LocalDate;
import java.util.List;
import java.util.Optional;

public interface JournalRepository extends JpaRepository<JournalEntry, Long> {
    List<JournalEntry> findByUserIdOrderByEntryDateDesc(Long userId);
    List<JournalEntry> findByUserIdAndEntryDateBetweenOrderByEntryDateDesc(Long userId, LocalDate start, LocalDate end);
    Optional<JournalEntry> findByUserIdAndEntryDate(Long userId, LocalDate entryDate);
}
