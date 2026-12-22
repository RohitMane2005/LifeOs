package com.lifeos.expenses;

import com.lifeos.common.ResourceNotFoundException;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Nested;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;
import java.util.Optional;

import static org.assertj.core.api.Assertions.*;
import static org.mockito.ArgumentMatchers.*;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class TransactionServiceTest {

    @Mock
    private TransactionRepository transactionRepository;

    @Mock
    private ExpenseCategoryRepository categoryRepository;

    @InjectMocks
    private TransactionService transactionService;

    private static final Long USER_ID = 1L;
    private static final Long TX_ID = 10L;

    private Transaction createTestTransaction() {
        Transaction tx = new Transaction();
        tx.setId(TX_ID);
        tx.setUserId(USER_ID);
        tx.setTransactionType(Transaction.TransactionType.EXPENSE);
        tx.setAmount(new BigDecimal("50.00"));
        tx.setCategoryId(1L);
        tx.setDescription("Lunch");
        tx.setTransactionDate(LocalDate.of(2026, 10, 20));
        tx.setPaymentMethod("Credit Card");
        tx.setNotes("Restaurant");
        return tx;
    }

    private ExpenseCategory createTestCategory() {
        ExpenseCategory cat = new ExpenseCategory();
        cat.setId(1L);
        cat.setName("Food");
        cat.setIcon("utensils");
        cat.setTransactionType(Transaction.TransactionType.EXPENSE);
        return cat;
    }

    // ---- Create ----

    @Nested
    @DisplayName("create")
    class CreateTests {

        @Test
        @DisplayName("should create transaction with all fields")
        void shouldCreateWithAllFields() {
            TransactionDto.CreateRequest req = new TransactionDto.CreateRequest(
                Transaction.TransactionType.EXPENSE, new BigDecimal("100.50"),
                1L, "Dinner", LocalDate.of(2026, 10, 20),
                "Cash", "Business dinner"
            );

            when(transactionRepository.save(any(Transaction.class))).thenAnswer(inv -> {
                Transaction t = inv.getArgument(0);
                t.setId(1L);
                return t;
            });

            Transaction result = transactionService.create(USER_ID, req);

            assertThat(result.getUserId()).isEqualTo(USER_ID);
            assertThat(result.getTransactionType()).isEqualTo(Transaction.TransactionType.EXPENSE);
            assertThat(result.getAmount()).isEqualByComparingTo(new BigDecimal("100.50"));
            assertThat(result.getDescription()).isEqualTo("Dinner");
            assertThat(result.getPaymentMethod()).isEqualTo("Cash");
        }

        @Test
        @DisplayName("should default transactionDate to today when null")
        void shouldDefaultDate() {
            TransactionDto.CreateRequest req = new TransactionDto.CreateRequest(
                Transaction.TransactionType.INCOME, new BigDecimal("5000"),
                null, "Salary", null, null, null
            );

            when(transactionRepository.save(any(Transaction.class))).thenAnswer(inv -> inv.getArgument(0));

            Transaction result = transactionService.create(USER_ID, req);

            assertThat(result.getTransactionDate()).isEqualTo(LocalDate.now());
        }
    }

    // ---- Update ----

    @Nested
    @DisplayName("update")
    class UpdateTests {

        @Test
        @DisplayName("should update only non-null fields")
        void shouldPartialUpdate() {
            Transaction existing = createTestTransaction();
            when(transactionRepository.findById(TX_ID)).thenReturn(Optional.of(existing));
            when(transactionRepository.save(any(Transaction.class))).thenAnswer(inv -> inv.getArgument(0));

            TransactionDto.UpdateRequest req = new TransactionDto.UpdateRequest(
                null, new BigDecimal("75.00"), null, null, null, null, null
            );

            Transaction result = transactionService.update(USER_ID, TX_ID, req);

            assertThat(result.getAmount()).isEqualByComparingTo(new BigDecimal("75.00"));
            assertThat(result.getDescription()).isEqualTo("Lunch"); // unchanged
        }

        @Test
        @DisplayName("should throw when transaction not found")
        void shouldThrowNotFound() {
            when(transactionRepository.findById(99L)).thenReturn(Optional.empty());

            assertThatThrownBy(() -> transactionService.update(USER_ID, 99L,
                new TransactionDto.UpdateRequest(null, null, null, null, null, null, null)))
                .isInstanceOf(ResourceNotFoundException.class);
        }

        @Test
        @DisplayName("should throw when user does not own the transaction")
        void shouldThrowNotOwned() {
            Transaction tx = createTestTransaction();
            tx.setUserId(999L);
            when(transactionRepository.findById(TX_ID)).thenReturn(Optional.of(tx));

            assertThatThrownBy(() -> transactionService.update(USER_ID, TX_ID,
                new TransactionDto.UpdateRequest(null, null, null, null, null, null, null)))
                .isInstanceOf(ResourceNotFoundException.class);
        }
    }

    // ---- Delete ----

    @Nested
    @DisplayName("delete")
    class DeleteTests {

        @Test
        @DisplayName("should delete owned transaction")
        void shouldDelete() {
            Transaction tx = createTestTransaction();
            when(transactionRepository.findById(TX_ID)).thenReturn(Optional.of(tx));

            transactionService.delete(USER_ID, TX_ID);

            verify(transactionRepository).delete(tx);
        }
    }

    // ---- Get Transactions ----

    @Nested
    @DisplayName("getTransactions")
    class GetTransactionsTests {

        @Test
        @DisplayName("should filter by date range when start and end provided")
        void shouldFilterByDateRange() {
            LocalDate start = LocalDate.of(2026, 10, 1);
            LocalDate end = LocalDate.of(2026, 10, 31);

            transactionService.getTransactions(USER_ID, start, end);

            verify(transactionRepository).findByUserIdAndTransactionDateBetweenOrderByTransactionDateDesc(
                USER_ID, start, end);
        }

        @Test
        @DisplayName("should return all when no date range specified")
        void shouldReturnAll() {
            transactionService.getTransactions(USER_ID, null, null);

            verify(transactionRepository).findByUserIdOrderByTransactionDateDesc(USER_ID);
        }
    }

    // ---- Monthly Summary ----

    @Nested
    @DisplayName("getMonthlySummary")
    class MonthlySummaryTests {

        @Test
        @DisplayName("should calculate net savings and savings rate")
        void shouldCalculateSummary() {
            LocalDate start = LocalDate.of(2026, 10, 1);
            LocalDate end = LocalDate.of(2026, 10, 31);

            when(transactionRepository.sumByTypeAndDateRange(USER_ID, Transaction.TransactionType.INCOME, start, end))
                .thenReturn(new BigDecimal("10000"));
            when(transactionRepository.sumByTypeAndDateRange(USER_ID, Transaction.TransactionType.EXPENSE, start, end))
                .thenReturn(new BigDecimal("7000"));

            TransactionDto.MonthlySummary summary = transactionService.getMonthlySummary(USER_ID, start, end);

            assertThat(summary.totalIncome()).isEqualByComparingTo(new BigDecimal("10000"));
            assertThat(summary.totalExpense()).isEqualByComparingTo(new BigDecimal("7000"));
            assertThat(summary.netSavings()).isEqualByComparingTo(new BigDecimal("3000"));
            assertThat(summary.savingsRate()).isEqualTo(30.0);
        }

        @Test
        @DisplayName("should return 0 savings rate when no income")
        void shouldHandleZeroIncome() {
            LocalDate start = LocalDate.of(2026, 10, 1);
            LocalDate end = LocalDate.of(2026, 10, 31);

            when(transactionRepository.sumByTypeAndDateRange(USER_ID, Transaction.TransactionType.INCOME, start, end))
                .thenReturn(BigDecimal.ZERO);
            when(transactionRepository.sumByTypeAndDateRange(USER_ID, Transaction.TransactionType.EXPENSE, start, end))
                .thenReturn(new BigDecimal("500"));

            TransactionDto.MonthlySummary summary = transactionService.getMonthlySummary(USER_ID, start, end);

            assertThat(summary.savingsRate()).isEqualTo(0.0);
            assertThat(summary.netSavings()).isEqualByComparingTo(new BigDecimal("-500"));
        }
    }

    // ---- Response Mapping ----

    @Nested
    @DisplayName("toResponse")
    class ToResponseTests {

        @Test
        @DisplayName("should include category name when category exists")
        void shouldIncludeCategoryName() {
            Transaction tx = createTestTransaction();
            ExpenseCategory cat = createTestCategory();

            when(categoryRepository.findById(1L)).thenReturn(Optional.of(cat));

            TransactionDto.TransactionResponse response = transactionService.toResponse(tx);

            assertThat(response.categoryName()).isEqualTo("Food");
            assertThat(response.categoryId()).isEqualTo(1L);
        }

        @Test
        @DisplayName("should handle null categoryId gracefully")
        void shouldHandleNullCategory() {
            Transaction tx = createTestTransaction();
            tx.setCategoryId(null);

            TransactionDto.TransactionResponse response = transactionService.toResponse(tx);

            assertThat(response.categoryName()).isNull();
        }

        @Test
        @DisplayName("should handle missing category gracefully")
        void shouldHandleMissingCategory() {
            Transaction tx = createTestTransaction();
            when(categoryRepository.findById(1L)).thenReturn(Optional.empty());

            TransactionDto.TransactionResponse response = transactionService.toResponse(tx);

            assertThat(response.categoryName()).isNull();
        }
    }

    @Nested
    @DisplayName("toCategoryResponse")
    class CategoryResponseTests {

        @Test
        @DisplayName("should map category to response")
        void shouldMap() {
            ExpenseCategory cat = createTestCategory();

            TransactionDto.CategoryResponse response = transactionService.toCategoryResponse(cat);

            assertThat(response.id()).isEqualTo(1L);
            assertThat(response.name()).isEqualTo("Food");
            assertThat(response.icon()).isEqualTo("utensils");
            assertThat(response.transactionType()).isEqualTo(Transaction.TransactionType.EXPENSE);
        }
    }

    // ---- Get Categories ----

    @Nested
    @DisplayName("getCategories")
    class GetCategoriesTests {

        @Test
        @DisplayName("should return categories for user")
        void shouldReturnCategories() {
            when(categoryRepository.findByUserIdIsNullOrUserIdOrderBySortOrderAsc(USER_ID))
                .thenReturn(List.of(createTestCategory()));

            List<ExpenseCategory> result = transactionService.getCategories(USER_ID);

            assertThat(result).hasSize(1);
        }
    }
}
