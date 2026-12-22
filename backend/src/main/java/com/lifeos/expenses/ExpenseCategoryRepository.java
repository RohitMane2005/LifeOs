package com.lifeos.expenses;

import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface ExpenseCategoryRepository extends JpaRepository<ExpenseCategory, Long> {

    List<ExpenseCategory> findByUserIdIsNullOrUserIdOrderBySortOrderAsc(Long userId);

    List<ExpenseCategory> findByTransactionTypeAndUserIdIsNullOrUserIdOrderBySortOrderAsc(
        Transaction.TransactionType type, Long userId);
}
