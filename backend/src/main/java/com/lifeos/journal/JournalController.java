package com.lifeos.journal;

import com.lifeos.common.ApiResponse;
import jakarta.validation.Valid;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDate;
import java.util.List;

@RestController
@RequestMapping("/api/v1/journal")
public class JournalController {

    private final JournalService journalService;
    private static final Long DEMO_USER_ID = 1L;

    public JournalController(JournalService journalService) {
        this.journalService = journalService;
    }

    @GetMapping
    public ResponseEntity<ApiResponse<List<JournalDto.JournalResponse>>> getAll(
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate start,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate end) {
        List<JournalDto.JournalResponse> entries = journalService.getEntries(DEMO_USER_ID, start, end)
                .stream()
                .map(journalService::toResponse)
                .toList();
        return ResponseEntity.ok(ApiResponse.ok(entries));
    }

    @GetMapping("/by-date")
    public ResponseEntity<ApiResponse<JournalDto.JournalResponse>> getByDate(
            @RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate date) {
        return journalService.getByDate(DEMO_USER_ID, date)
                .map(e -> ResponseEntity.ok(ApiResponse.ok(journalService.toResponse(e))))
                .orElse(ResponseEntity.ok(ApiResponse.ok(null)));
    }

    @PostMapping
    public ResponseEntity<ApiResponse<JournalDto.JournalResponse>> createOrUpdate(
            @Valid @RequestBody JournalDto.CreateRequest req) {
        JournalEntry entry = journalService.createOrUpdateForDate(DEMO_USER_ID, req);
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(ApiResponse.ok(journalService.toResponse(entry), "Journal entry saved"));
    }

    @PatchMapping("/{id}")
    public ResponseEntity<ApiResponse<JournalDto.JournalResponse>> update(
            @PathVariable Long id,
            @RequestBody JournalDto.UpdateRequest req) {
        JournalEntry entry = journalService.update(DEMO_USER_ID, id, req);
        return ResponseEntity.ok(ApiResponse.ok(journalService.toResponse(entry), "Journal entry updated"));
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<ApiResponse<Void>> delete(@PathVariable Long id) {
        journalService.delete(DEMO_USER_ID, id);
        return ResponseEntity.ok(ApiResponse.ok(null, "Journal entry deleted"));
    }
}
