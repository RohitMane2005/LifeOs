package com.lifeos.expenses;

import com.lifeos.common.BaseEntity;
import jakarta.persistence.*;

@Entity
@Table(name = "expense_categories")
public class ExpenseCategory extends BaseEntity {

    @Column(name = "user_id")
    private Long userId;

    @Column(nullable = false)
    private String name;

    private String icon;

    @Column(name = "transaction_type", nullable = false)
    @Enumerated(EnumType.STRING)
    private Transaction.TransactionType transactionType;

    @Column(name = "is_default")
    private boolean isDefault;

    @Column(name = "sort_order")
    private int sortOrder;

    // Getters and setters
    public Long getUserId() { return userId; }
    public void setUserId(Long userId) { this.userId = userId; }

    public String getName() { return name; }
    public void setName(String name) { this.name = name; }

    public String getIcon() { return icon; }
    public void setIcon(String icon) { this.icon = icon; }

    public Transaction.TransactionType getTransactionType() { return transactionType; }
    public void setTransactionType(Transaction.TransactionType type) { this.transactionType = type; }

    public boolean isDefault() { return isDefault; }
    public void setDefault(boolean aDefault) { isDefault = aDefault; }

    public int getSortOrder() { return sortOrder; }
    public void setSortOrder(int sortOrder) { this.sortOrder = sortOrder; }
}
