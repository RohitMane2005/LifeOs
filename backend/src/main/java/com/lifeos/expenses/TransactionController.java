package com.lifeos.expenses;

import com.lifeos.common.ApiResponse;
import jakarta.validation.Valid;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDate;
import java.util.List;

@RestController
@RequestMapping("/api/v1")
public class TransactionController {

    private final TransactionService transactionService;
    private static final Long CURRENT_USER_ID = 1L;

    public TransactionController(TransactionService transactionService) {
        this.transactionService = transactionService;
    }

    // ---- Categories ----

    @GetMapping("/categories")
    public ResponseEntity<ApiResponse<List<TransactionDto.CategoryResponse>>> getCategories() {
        List<TransactionDto.CategoryResponse> cats = transactionService.getCategories(CURRENT_USER_ID)
            .stream().map(transactionService::toCategoryResponse).toList();
        return ResponseEntity.ok(ApiResponse.ok(cats));
    }

    // ---- Transactions ----

    @GetMapping("/transactions")
    public ResponseEntity<ApiResponse<List<TransactionDto.TransactionResponse>>> getTransactions(
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate start,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate end) {
        List<TransactionDto.TransactionResponse> txs = transactionService
            .getTransactions(CURRENT_USER_ID, start, end)
            .stream().map(transactionService::toResponse).toList();
        return ResponseEntity.ok(ApiResponse.ok(txs));
    }

    @PostMapping("/transactions")
    public ResponseEntity<ApiResponse<TransactionDto.TransactionResponse>> createTransaction(
            @Valid @RequestBody TransactionDto.CreateRequest request) {
        Transaction tx = transactionService.create(CURRENT_USER_ID, request);
        return ResponseEntity.status(HttpStatus.CREATED)
            .body(ApiResponse.ok(transactionService.toResponse(tx)));
    }

    @PatchMapping("/transactions/{id}")
    public ResponseEntity<ApiResponse<TransactionDto.TransactionResponse>> updateTransaction(
            @PathVariable Long id,
            @Valid @RequestBody TransactionDto.UpdateRequest request) {
        Transaction tx = transactionService.update(CURRENT_USER_ID, id, request);
        return ResponseEntity.ok(ApiResponse.ok(transactionService.toResponse(tx)));
    }

    @DeleteMapping("/transactions/{id}")
    public ResponseEntity<Void> deleteTransaction(@PathVariable Long id) {
        transactionService.delete(CURRENT_USER_ID, id);
        return ResponseEntity.noContent().build();
    }

    // ---- Summary ----

    @GetMapping("/transactions/summary")
    public ResponseEntity<ApiResponse<TransactionDto.MonthlySummary>> getMonthlySummary(
            @RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate start,
            @RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate end) {
        return ResponseEntity.ok(
            ApiResponse.ok(transactionService.getMonthlySummary(CURRENT_USER_ID, start, end)));
    }
}
