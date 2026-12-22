-- =============================================
-- V8: Seed default expense categories
-- =============================================
-- These are system defaults (user_id IS NULL).
-- When a user registers, copies are created for their account.

INSERT INTO expense_categories (user_id, name, transaction_type, icon, sort_order, is_default) VALUES
    -- Expense categories
    (NULL, 'Food',           'EXPENSE', 'utensils',      1,  TRUE),
    (NULL, 'Transportation', 'EXPENSE', 'car',           2,  TRUE),
    (NULL, 'Education',      'EXPENSE', 'book',          3,  TRUE),
    (NULL, 'Shopping',       'EXPENSE', 'shopping-bag',  4,  TRUE),
    (NULL, 'Bills',          'EXPENSE', 'file-text',     5,  TRUE),
    (NULL, 'Subscriptions',  'EXPENSE', 'repeat',        6,  TRUE),
    (NULL, 'Health',         'EXPENSE', 'heart',         7,  TRUE),
    (NULL, 'Entertainment',  'EXPENSE', 'film',          8,  TRUE),
    (NULL, 'Personal',       'EXPENSE', 'user',          9,  TRUE),
    (NULL, 'Other',          'EXPENSE', 'more-horizontal', 10, TRUE),
    -- Income categories
    (NULL, 'Salary',         'INCOME',  'briefcase',     1,  TRUE),
    (NULL, 'Freelancing',    'INCOME',  'code',          2,  TRUE),
    (NULL, 'Business',       'INCOME',  'trending-up',   3,  TRUE),
    (NULL, 'Interest',       'INCOME',  'percent',       4,  TRUE),
    (NULL, 'Gifts',          'INCOME',  'gift',          5,  TRUE),
    (NULL, 'Other',          'INCOME',  'more-horizontal', 6, TRUE);
