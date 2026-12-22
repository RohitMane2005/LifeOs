package com.lifeos.expenses;

import com.lifeos.common.ResourceNotFoundException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.LocalDate;
import java.util.*;

@Service
@Transactional
public class TransactionService {

    private final TransactionRepository transactionRepository;
    private final ExpenseCategoryRepository categoryRepository;

    public TransactionService(TransactionRepository transactionRepository,
                              ExpenseCategoryRepository categoryRepository) {
        this.transactionRepository = transactionRepository;
        this.categoryRepository = categoryRepository;
    }

    public Transaction create(Long userId, TransactionDto.CreateRequest req) {
        Transaction tx = new Transaction();
        tx.setUserId(userId);
        tx.setTransactionType(req.transactionType());
        tx.setAmount(req.amount());
        tx.setCategoryId(req.categoryId());
        tx.setDescription(req.description());
        tx.setTransactionDate(req.transactionDate() != null ? req.transactionDate() : LocalDate.now());
        tx.setPaymentMethod(req.paymentMethod());
        tx.setNotes(req.notes());
        return transactionRepository.save(tx);
    }

    public Transaction update(Long userId, Long txId, TransactionDto.UpdateRequest req) {
        Transaction tx = getOwned(userId, txId);
        if (req.transactionType() != null) tx.setTransactionType(req.transactionType());
        if (req.amount() != null) tx.setAmount(req.amount());
        if (req.categoryId() != null) tx.setCategoryId(req.categoryId());
        if (req.description() != null) tx.setDescription(req.description());
        if (req.transactionDate() != null) tx.setTransactionDate(req.transactionDate());
        if (req.paymentMethod() != null) tx.setPaymentMethod(req.paymentMethod());
        if (req.notes() != null) tx.setNotes(req.notes());
        return transactionRepository.save(tx);
    }

    public void delete(Long userId, Long txId) {
        Transaction tx = getOwned(userId, txId);
        transactionRepository.delete(tx);
    }

    @Transactional(readOnly = true)
    public List<Transaction> getTransactions(Long userId, LocalDate start, LocalDate end) {
        if (start != null && end != null) {
            return transactionRepository.findByUserIdAndTransactionDateBetweenOrderByTransactionDateDesc(
                userId, start, end);
        }
        return transactionRepository.findByUserIdOrderByTransactionDateDesc(userId);
    }

    @Transactional(readOnly = true)
    public TransactionDto.MonthlySummary getMonthlySummary(Long userId, LocalDate monthStart, LocalDate monthEnd) {
        BigDecimal income = transactionRepository.sumByTypeAndDateRange(
            userId, Transaction.TransactionType.INCOME, monthStart, monthEnd);
        BigDecimal expense = transactionRepository.sumByTypeAndDateRange(
            userId, Transaction.TransactionType.EXPENSE, monthStart, monthEnd);

        BigDecimal net = income.subtract(expense);
        double savingsRate = income.compareTo(BigDecimal.ZERO) > 0
            ? net.divide(income, 4, RoundingMode.HALF_UP).doubleValue() * 100
            : 0.0;

        return new TransactionDto.MonthlySummary(income, expense, net, Math.round(savingsRate * 100.0) / 100.0);
    }

    @Transactional(readOnly = true)
    public List<ExpenseCategory> getCategories(Long userId) {
        return categoryRepository.findByUserIdIsNullOrUserIdOrderBySortOrderAsc(userId);
    }

    // Response mapping
    public TransactionDto.TransactionResponse toResponse(Transaction tx) {
        String categoryName = null;
        if (tx.getCategoryId() != null) {
            categoryName = categoryRepository.findById(tx.getCategoryId())
                .map(ExpenseCategory::getName).orElse(null);
        }
        return new TransactionDto.TransactionResponse(
            tx.getId(), tx.getTransactionType(), tx.getAmount(),
            tx.getCategoryId(), categoryName, tx.getDescription(),
            tx.getTransactionDate(), tx.getPaymentMethod(), tx.getNotes(),
            tx.isRecurring()
        );
    }

    public TransactionDto.CategoryResponse toCategoryResponse(ExpenseCategory cat) {
        return new TransactionDto.CategoryResponse(cat.getId(), cat.getName(), cat.getIcon(), cat.getTransactionType());
    }

    private Transaction getOwned(Long userId, Long txId) {
        Transaction tx = transactionRepository.findById(txId)
            .orElseThrow(() -> new ResourceNotFoundException("Transaction", txId));
        if (!tx.getUserId().equals(userId)) {
            throw new ResourceNotFoundException("Transaction", txId);
        }
        return tx;
    }
}
