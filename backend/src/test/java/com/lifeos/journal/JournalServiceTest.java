package com.lifeos.journal;

import com.lifeos.common.ResourceNotFoundException;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Nested;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.time.LocalDate;
import java.time.OffsetDateTime;
import java.util.List;
import java.util.Optional;

import static org.assertj.core.api.Assertions.*;
import static org.mockito.ArgumentMatchers.*;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class JournalServiceTest {

    @Mock
    private JournalRepository journalRepository;

    @InjectMocks
    private JournalService journalService;

    private static final Long USER_ID = 1L;
    private static final Long ENTRY_ID = 10L;

    private JournalEntry createTestEntry() {
        JournalEntry entry = new JournalEntry();
        entry.setId(ENTRY_ID);
        entry.setUserId(USER_ID);
        entry.setEntryDate(LocalDate.of(2026, 10, 20));
        entry.setTitle("Productive Day");
        entry.setContent("Completed all my tasks and exercised.");
        entry.setMood("happy");
        entry.setEnergy(8);
        return entry;
    }

    // ---- Create / Update for Date ----

    @Nested
    @DisplayName("createOrUpdateForDate")
    class CreateOrUpdateTests {

        @Test
        @DisplayName("should create new entry when none exists for date")
        void shouldCreateNew() {
            LocalDate date = LocalDate.of(2026, 10, 21);
            when(journalRepository.findByUserIdAndEntryDate(USER_ID, date))
                .thenReturn(Optional.empty());
            when(journalRepository.save(any(JournalEntry.class))).thenAnswer(inv -> {
                JournalEntry e = inv.getArgument(0);
                e.setId(1L);
                return e;
            });

            JournalDto.CreateRequest req = new JournalDto.CreateRequest(
                date, "New Entry", "Content here", "focused", 7, null, null
            );

            JournalEntry result = journalService.createOrUpdateForDate(USER_ID, req);

            assertThat(result.getUserId()).isEqualTo(USER_ID);
            assertThat(result.getEntryDate()).isEqualTo(date);
            assertThat(result.getTitle()).isEqualTo("New Entry");
            assertThat(result.getMood()).isEqualTo("focused");
            assertThat(result.getEnergy()).isEqualTo(7);
        }

        @Test
        @DisplayName("should update existing entry for the same date")
        void shouldUpdateExisting() {
            JournalEntry existing = createTestEntry();
            LocalDate date = existing.getEntryDate();

            when(journalRepository.findByUserIdAndEntryDate(USER_ID, date))
                .thenReturn(Optional.of(existing));
            when(journalRepository.save(any(JournalEntry.class))).thenAnswer(inv -> inv.getArgument(0));

            JournalDto.CreateRequest req = new JournalDto.CreateRequest(
                date, "Updated Title", "Updated content", "tired", 3, null, null
            );

            JournalEntry result = journalService.createOrUpdateForDate(USER_ID, req);

            assertThat(result.getId()).isEqualTo(ENTRY_ID); // same entry
            assertThat(result.getTitle()).isEqualTo("Updated Title");
            assertThat(result.getContent()).isEqualTo("Updated content");
            assertThat(result.getMood()).isEqualTo("tired");
        }
    }

    // ---- Update ----

    @Nested
    @DisplayName("update")
    class UpdateTests {

        @Test
        @DisplayName("should update only non-null fields")
        void shouldPartialUpdate() {
            JournalEntry existing = createTestEntry();
            when(journalRepository.findById(ENTRY_ID)).thenReturn(Optional.of(existing));
            when(journalRepository.save(any(JournalEntry.class))).thenAnswer(inv -> inv.getArgument(0));

            JournalDto.UpdateRequest req = new JournalDto.UpdateRequest(
                "New Title", null, null, null, null, null
            );

            JournalEntry result = journalService.update(USER_ID, ENTRY_ID, req);

            assertThat(result.getTitle()).isEqualTo("New Title");
            assertThat(result.getContent()).isEqualTo("Completed all my tasks and exercised."); // unchanged
            assertThat(result.getMood()).isEqualTo("happy"); // unchanged
        }

        @Test
        @DisplayName("should throw when entry not found")
        void shouldThrowNotFound() {
            when(journalRepository.findById(99L)).thenReturn(Optional.empty());

            assertThatThrownBy(() -> journalService.update(USER_ID, 99L,
                new JournalDto.UpdateRequest(null, null, null, null, null, null)))
                .isInstanceOf(ResourceNotFoundException.class);
        }

        @Test
        @DisplayName("should throw when user does not own the entry")
        void shouldThrowNotOwned() {
            JournalEntry entry = createTestEntry();
            entry.setUserId(999L);
            when(journalRepository.findById(ENTRY_ID)).thenReturn(Optional.of(entry));

            assertThatThrownBy(() -> journalService.update(USER_ID, ENTRY_ID,
                new JournalDto.UpdateRequest(null, null, null, null, null, null)))
                .isInstanceOf(ResourceNotFoundException.class);
        }

        @Test
        @DisplayName("should update mood and energy")
        void shouldUpdateMoodAndEnergy() {
            JournalEntry existing = createTestEntry();
            when(journalRepository.findById(ENTRY_ID)).thenReturn(Optional.of(existing));
            when(journalRepository.save(any(JournalEntry.class))).thenAnswer(inv -> inv.getArgument(0));

            JournalDto.UpdateRequest req = new JournalDto.UpdateRequest(
                null, null, "stressed", 2, null, null
            );

            JournalEntry result = journalService.update(USER_ID, ENTRY_ID, req);

            assertThat(result.getMood()).isEqualTo("stressed");
            assertThat(result.getEnergy()).isEqualTo(2);
        }
    }

    // ---- Delete ----

    @Nested
    @DisplayName("delete")
    class DeleteTests {

        @Test
        @DisplayName("should delete owned entry")
        void shouldDelete() {
            JournalEntry entry = createTestEntry();
            when(journalRepository.findById(ENTRY_ID)).thenReturn(Optional.of(entry));

            journalService.delete(USER_ID, ENTRY_ID);

            verify(journalRepository).delete(entry);
        }

        @Test
        @DisplayName("should throw when deleting non-existent entry")
        void shouldThrowNotFound() {
            when(journalRepository.findById(99L)).thenReturn(Optional.empty());

            assertThatThrownBy(() -> journalService.delete(USER_ID, 99L))
                .isInstanceOf(ResourceNotFoundException.class);
        }
    }

    // ---- Get Entries ----

    @Nested
    @DisplayName("getEntries")
    class GetEntriesTests {

        @Test
        @DisplayName("should filter by date range when start and end provided")
        void shouldFilterByDateRange() {
            LocalDate start = LocalDate.of(2026, 10, 1);
            LocalDate end = LocalDate.of(2026, 10, 31);

            journalService.getEntries(USER_ID, start, end);

            verify(journalRepository).findByUserIdAndEntryDateBetweenOrderByEntryDateDesc(
                USER_ID, start, end);
        }

        @Test
        @DisplayName("should return all entries when no date range")
        void shouldReturnAll() {
            journalService.getEntries(USER_ID, null, null);

            verify(journalRepository).findByUserIdOrderByEntryDateDesc(USER_ID);
        }
    }

    // ---- Get By Date ----

    @Nested
    @DisplayName("getByDate")
    class GetByDateTests {

        @Test
        @DisplayName("should return entry for specific date")
        void shouldReturnEntry() {
            JournalEntry entry = createTestEntry();
            LocalDate date = LocalDate.of(2026, 10, 20);

            when(journalRepository.findByUserIdAndEntryDate(USER_ID, date))
                .thenReturn(Optional.of(entry));

            Optional<JournalEntry> result = journalService.getByDate(USER_ID, date);

            assertThat(result).isPresent();
            assertThat(result.get().getTitle()).isEqualTo("Productive Day");
        }

        @Test
        @DisplayName("should return empty when no entry for date")
        void shouldReturnEmpty() {
            LocalDate date = LocalDate.of(2026, 10, 25);

            when(journalRepository.findByUserIdAndEntryDate(USER_ID, date))
                .thenReturn(Optional.empty());

            Optional<JournalEntry> result = journalService.getByDate(USER_ID, date);

            assertThat(result).isEmpty();
        }
    }

    // ---- Response Mapping ----

    @Nested
    @DisplayName("toResponse")
    class ToResponseTests {

        @Test
        @DisplayName("should map all fields correctly")
        void shouldMapAllFields() {
            JournalEntry entry = createTestEntry();
            entry.setGoalId(5L);
            entry.setProjectId(3L);

            JournalDto.JournalResponse response = journalService.toResponse(entry);

            assertThat(response.id()).isEqualTo(ENTRY_ID);
            assertThat(response.entryDate()).isEqualTo(LocalDate.of(2026, 10, 20));
            assertThat(response.title()).isEqualTo("Productive Day");
            assertThat(response.content()).isEqualTo("Completed all my tasks and exercised.");
            assertThat(response.mood()).isEqualTo("happy");
            assertThat(response.energy()).isEqualTo(8);
            assertThat(response.goalId()).isEqualTo(5L);
            assertThat(response.projectId()).isEqualTo(3L);
        }
    }
}
