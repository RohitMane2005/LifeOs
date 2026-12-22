-- =============================================
-- V2: Expense Categories
-- =============================================

CREATE TABLE expense_categories (
    id                  BIGSERIAL PRIMARY KEY,
    user_id             BIGINT REFERENCES users(id) ON DELETE CASCADE,
    name                VARCHAR(100) NOT NULL,
    transaction_type    VARCHAR(10) NOT NULL CHECK (transaction_type IN ('INCOME', 'EXPENSE')),
    icon                VARCHAR(50),
    sort_order          INT NOT NULL DEFAULT 0,
    is_default          BOOLEAN NOT NULL DEFAULT FALSE,
    created_at          TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
    updated_at          TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
    UNIQUE (user_id, name, transaction_type)
);

CREATE INDEX idx_expense_categories_user ON expense_categories(user_id);
CREATE INDEX idx_expense_categories_type ON expense_categories(transaction_type);
