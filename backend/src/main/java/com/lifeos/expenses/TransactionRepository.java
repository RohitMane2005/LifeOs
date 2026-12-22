package com.lifeos.expenses;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;

public interface TransactionRepository extends JpaRepository<Transaction, Long> {

    List<Transaction> findByUserIdAndTransactionDateBetweenOrderByTransactionDateDesc(
        Long userId, LocalDate start, LocalDate end);

    List<Transaction> findByUserIdOrderByTransactionDateDesc(Long userId);

    @Query("SELECT COALESCE(SUM(t.amount), 0) FROM Transaction t " +
           "WHERE t.userId = :userId AND t.transactionType = :type " +
           "AND t.transactionDate BETWEEN :start AND :end")
    BigDecimal sumByTypeAndDateRange(@Param("userId") Long userId,
                                     @Param("type") Transaction.TransactionType type,
                                     @Param("start") LocalDate start,
                                     @Param("end") LocalDate end);

    @Query("SELECT t.categoryId, COALESCE(SUM(t.amount), 0) FROM Transaction t " +
           "WHERE t.userId = :userId AND t.transactionType = 'EXPENSE' " +
           "AND t.transactionDate BETWEEN :start AND :end " +
           "GROUP BY t.categoryId ORDER BY SUM(t.amount) DESC")
    List<Object[]> sumExpensesByCategory(@Param("userId") Long userId,
                                         @Param("start") LocalDate start,
                                         @Param("end") LocalDate end);
}
