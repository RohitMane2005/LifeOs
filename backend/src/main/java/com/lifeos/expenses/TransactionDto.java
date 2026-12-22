package com.lifeos.expenses;

import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Positive;

import java.math.BigDecimal;
import java.time.LocalDate;

public class TransactionDto {

    public record CreateRequest(
        @NotNull Transaction.TransactionType transactionType,
        @NotNull @Positive BigDecimal amount,
        Long categoryId,
        String description,
        LocalDate transactionDate,
        String paymentMethod,
        String notes
    ) {}

    public record UpdateRequest(
        Transaction.TransactionType transactionType,
        @Positive BigDecimal amount,
        Long categoryId,
        String description,
        LocalDate transactionDate,
        String paymentMethod,
        String notes
    ) {}

    public record TransactionResponse(
        Long id,
        Transaction.TransactionType transactionType,
        BigDecimal amount,
        Long categoryId,
        String categoryName,
        String description,
        LocalDate transactionDate,
        String paymentMethod,
        String notes,
        boolean isRecurring
    ) {}

    public record CategoryResponse(
        Long id,
        String name,
        String icon,
        Transaction.TransactionType transactionType
    ) {}

    public record MonthlySummary(
        BigDecimal totalIncome,
        BigDecimal totalExpense,
        BigDecimal netSavings,
        double savingsRate
    ) {}
}
