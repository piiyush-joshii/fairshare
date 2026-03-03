'use client';

import { useState } from 'react';
import { useAppStore } from '@/store/useAppStore';
import { formatCurrency, getUserName, getCategoryInfo, formatDate, exportToCSV, downloadCSV } from '@/lib/utils';
import { EXPENSE_CATEGORIES, CURRENCIES } from '@/lib/constants';
import { Search, Filter, Download, SortAsc, SortDesc, X, Crown, Calendar, Tag } from 'lucide-react';

export default function AllExpenses() {
    const { expenses, searchQuery, setSearchQuery, deleteExpense, currentUserId } = useAppStore();
    const [sortBy, setSortBy] = useState<'date' | 'amount'>('date');
    const [sortDir, setSortDir] = useState<'asc' | 'desc'>('desc');
    const [filterCategory, setFilterCategory] = useState<string>('all');
    const [filterCurrency, setFilterCurrency] = useState<string>('all');
    const [showFilters, setShowFilters] = useState(false);

    let filtered = [...expenses];

    // Search
    if (searchQuery) {
        const q = searchQuery.toLowerCase();
        filtered = filtered.filter(e =>
            e.description.toLowerCase().includes(q) ||
            e.category.toLowerCase().includes(q) ||
            getUserName(e.paidBy).toLowerCase().includes(q) ||
            e.notes?.toLowerCase().includes(q)
        );
    }

    // Category filter
    if (filterCategory !== 'all') {
        filtered = filtered.filter(e => e.category === filterCategory);
    }

    // Currency filter
    if (filterCurrency !== 'all') {
        filtered = filtered.filter(e => e.currency === filterCurrency);
    }

    // Sort
    filtered.sort((a, b) => {
        let cmp = 0;
        if (sortBy === 'date') cmp = new Date(a.date).getTime() - new Date(b.date).getTime();
        else cmp = a.amount - b.amount;
        return sortDir === 'asc' ? cmp : -cmp;
    });

    const handleExport = () => {
        const csv = exportToCSV(filtered);
        downloadCSV(csv, `splitwise-expenses-${new Date().toISOString().split('T')[0]}.csv`);
    };

    return (
        <div className="all-expenses">
            <div className="all-expenses__header">
                <div>
                    <h1 className="all-expenses__title">All Expenses</h1>
                    <p className="all-expenses__count">{filtered.length} expenses</p>
                </div>
                <button className="btn btn--secondary" onClick={handleExport}>
                    <Download size={16} />
                    Export CSV
                </button>
            </div>

            {/* Search & Filter Bar */}
            <div className="all-expenses__toolbar">
                <div className="search-bar">
                    <Search size={18} />
                    <input
                        type="text"
                        placeholder="Search expenses..."
                        value={searchQuery}
                        onChange={e => setSearchQuery(e.target.value)}
                        className="search-bar__input"
                    />
                    {searchQuery && (
                        <button className="search-bar__clear" onClick={() => setSearchQuery('')}>
                            <X size={16} />
                        </button>
                    )}
                </div>

                <div className="all-expenses__toolbar-actions">
                    <button
                        className={`btn btn--ghost btn--sm ${showFilters ? 'btn--active' : ''}`}
                        onClick={() => setShowFilters(!showFilters)}
                    >
                        <Filter size={16} />
                        Filters
                    </button>
                    <button
                        className="btn btn--ghost btn--sm"
                        onClick={() => setSortDir(sortDir === 'asc' ? 'desc' : 'asc')}
                    >
                        {sortDir === 'asc' ? <SortAsc size={16} /> : <SortDesc size={16} />}
                        {sortBy === 'date' ? 'Date' : 'Amount'}
                    </button>
                </div>
            </div>

            {/* Filters Panel */}
            {showFilters && (
                <div className="filters-panel">
                    <div className="filters-panel__group">
                        <label><Tag size={14} /> Category</label>
                        <select value={filterCategory} onChange={e => setFilterCategory(e.target.value)}>
                            <option value="all">All Categories</option>
                            {EXPENSE_CATEGORIES.map(cat => (
                                <option key={cat.value} value={cat.value}>{cat.icon} {cat.label}</option>
                            ))}
                        </select>
                    </div>
                    <div className="filters-panel__group">
                        <label><Calendar size={14} /> Sort By</label>
                        <select value={sortBy} onChange={e => setSortBy(e.target.value as 'date' | 'amount')}>
                            <option value="date">Date</option>
                            <option value="amount">Amount</option>
                        </select>
                    </div>
                    <div className="filters-panel__group">
                        <label>💱 Currency</label>
                        <select value={filterCurrency} onChange={e => setFilterCurrency(e.target.value)}>
                            <option value="all">All Currencies</option>
                            {CURRENCIES.map(c => (
                                <option key={c.code} value={c.code}>{c.symbol} {c.name}</option>
                            ))}
                        </select>
                    </div>
                    <button className="btn btn--ghost btn--sm" onClick={() => {
                        setFilterCategory('all');
                        setFilterCurrency('all');
                    }}>
                        Clear Filters
                    </button>
                </div>
            )}

            {/* Expense List */}
            <div className="expense-list expense-list--full">
                {filtered.length === 0 ? (
                    <div className="empty-state">
                        <span className="empty-state__icon">📭</span>
                        <h3>No expenses found</h3>
                        <p>Try adjusting your search or filters</p>
                    </div>
                ) : (
                    filtered.map(expense => {
                        const catInfo = getCategoryInfo(expense.category);
                        const userSplit = expense.splits.find(s => s.userId === currentUserId);
                        const isPayer = expense.paidBy === currentUserId;

                        return (
                            <div key={expense.id} className="expense-item expense-item--full">
                                <div className="expense-item__icon" style={{ backgroundColor: catInfo.color + '20', color: catInfo.color }}>
                                    <span>{catInfo.icon}</span>
                                </div>
                                <div className="expense-item__details">
                                    <span className="expense-item__name">{expense.description}</span>
                                    <span className="expense-item__meta">
                                        {getUserName(expense.paidBy)} paid {formatCurrency(expense.amount, expense.currency)}
                                        {expense.groupId && ' · '}
                                        {expense.isRecurring && (
                                            <span className="expense-item__recurring">🔄 {expense.recurringFrequency}</span>
                                        )}
                                    </span>
                                </div>
                                <div className="expense-item__date">
                                    {formatDate(expense.date)}
                                </div>
                                <div className="expense-item__split-type">
                                    <span className="badge badge--split">{expense.splitType}</span>
                                    <span className="badge badge--currency">{expense.currency}</span>
                                </div>
                                <div className="expense-item__amount">
                                    {isPayer ? (
                                        <span className="expense-item__lent">
                                            you lent<br />
                                            <strong>{formatCurrency(expense.amount - (userSplit?.amount || 0), expense.currency)}</strong>
                                        </span>
                                    ) : userSplit ? (
                                        <span className="expense-item__borrowed">
                                            you borrowed<br />
                                            <strong>{formatCurrency(userSplit.amount, expense.currency)}</strong>
                                        </span>
                                    ) : (
                                        <span className="expense-item__not-involved">not involved</span>
                                    )}
                                </div>
                                <button
                                    className="btn btn--ghost btn--icon btn--sm expense-item__delete"
                                    onClick={() => deleteExpense(expense.id)}
                                    aria-label="Delete expense"
                                >
                                    <X size={14} />
                                </button>
                            </div>
                        );
                    })
                )}
            </div>
        </div>
    );
}
