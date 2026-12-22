package com.lifeos.journal;

import com.lifeos.common.ResourceNotFoundException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.util.List;
import java.util.Optional;

@Service
@Transactional
public class JournalService {

    private final JournalRepository journalRepository;

    public JournalService(JournalRepository journalRepository) {
        this.journalRepository = journalRepository;
    }

    public JournalEntry createOrUpdateForDate(Long userId, JournalDto.CreateRequest req) {
        Optional<JournalEntry> existing = journalRepository.findByUserIdAndEntryDate(userId, req.entryDate());
        JournalEntry entry = existing.orElseGet(JournalEntry::new);

        entry.setUserId(userId);
        entry.setEntryDate(req.entryDate());
        entry.setTitle(req.title());
        entry.setContent(req.content());
        entry.setMood(req.mood());
        entry.setEnergy(req.energy());
        entry.setGoalId(req.goalId());
        entry.setProjectId(req.projectId());

        return journalRepository.save(entry);
    }

    public JournalEntry update(Long userId, Long id, JournalDto.UpdateRequest req) {
        JournalEntry entry = getOwned(userId, id);
        if (req.title() != null) entry.setTitle(req.title());
        if (req.content() != null) entry.setContent(req.content());
        if (req.mood() != null) entry.setMood(req.mood());
        if (req.energy() != null) entry.setEnergy(req.energy());
        if (req.goalId() != null) entry.setGoalId(req.goalId());
        if (req.projectId() != null) entry.setProjectId(req.projectId());

        return journalRepository.save(entry);
    }

    public void delete(Long userId, Long id) {
        journalRepository.delete(getOwned(userId, id));
    }

    @Transactional(readOnly = true)
    public List<JournalEntry> getEntries(Long userId, LocalDate start, LocalDate end) {
        if (start != null && end != null) {
            return journalRepository.findByUserIdAndEntryDateBetweenOrderByEntryDateDesc(userId, start, end);
        }
        return journalRepository.findByUserIdOrderByEntryDateDesc(userId);
    }

    @Transactional(readOnly = true)
    public Optional<JournalEntry> getByDate(Long userId, LocalDate date) {
        return journalRepository.findByUserIdAndEntryDate(userId, date);
    }

    public JournalDto.JournalResponse toResponse(JournalEntry e) {
        return new JournalDto.JournalResponse(
            e.getId(),
            e.getEntryDate(),
            e.getTitle(),
            e.getContent(),
            e.getMood(),
            e.getEnergy(),
            e.getGoalId(),
            e.getProjectId(),
            e.getCreatedAt(),
            e.getUpdatedAt()
        );
    }

    private JournalEntry getOwned(Long userId, Long id) {
        JournalEntry entry = journalRepository.findById(id)
            .orElseThrow(() -> new ResourceNotFoundException("JournalEntry", id));
        if (!entry.getUserId().equals(userId)) {
            throw new ResourceNotFoundException("JournalEntry", id);
        }
        return entry;
    }
}
