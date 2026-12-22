-- =============================================
-- V4: Transactions and Budgets
-- =============================================

CREATE TABLE transactions (
    id                  BIGSERIAL PRIMARY KEY,
    user_id             BIGINT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    type                VARCHAR(10) NOT NULL CHECK (type IN ('INCOME', 'EXPENSE')),
    amount              NUMERIC(15, 2) NOT NULL CHECK (amount > 0),
    category_id         BIGINT REFERENCES expense_categories(id) ON DELETE SET NULL,
    description         VARCHAR(500),
    transaction_date    DATE NOT NULL,
    payment_method      VARCHAR(50),
    notes               TEXT,
    created_at          TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
    updated_at          TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW()
);

CREATE TABLE budgets (
    id              BIGSERIAL PRIMARY KEY,
    user_id         BIGINT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    category_id     BIGINT REFERENCES expense_categories(id) ON DELETE CASCADE,
    period_start    DATE NOT NULL,
    amount          NUMERIC(15, 2) NOT NULL CHECK (amount >= 0),
    warning_pct     INT NOT NULL DEFAULT 80,
    created_at      TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
    updated_at      TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
    UNIQUE (user_id, category_id, period_start)
);

CREATE INDEX idx_transactions_user ON transactions(user_id);
CREATE INDEX idx_transactions_type ON transactions(type);
CREATE INDEX idx_transactions_date ON transactions(transaction_date);
CREATE INDEX idx_transactions_category ON transactions(category_id);
CREATE INDEX idx_transactions_user_date ON transactions(user_id, transaction_date);
CREATE INDEX idx_budgets_user ON budgets(user_id);
CREATE INDEX idx_budgets_period ON budgets(period_start);
