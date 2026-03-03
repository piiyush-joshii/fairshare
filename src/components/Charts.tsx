'use client';

import { useAppStore } from '@/store/useAppStore';
import { getMonthlySpending, getCategorySpending, formatCurrency } from '@/lib/utils';
import { Crown, TrendingUp, PieChart, BarChart3 } from 'lucide-react';
import { useState } from 'react';

export default function Charts() {
    const { expenses, currentUserId } = useAppStore();
    const [view, setView] = useState<'monthly' | 'category'>('monthly');

    const monthlyData = getMonthlySpending(expenses, currentUserId);
    const categoryData = getCategorySpending(expenses, currentUserId);

    const maxMonthly = Math.max(...monthlyData.map(d => d.amount), 1);
    const totalSpending = categoryData.reduce((sum, d) => sum + d.amount, 0);

    return (
        <div className="charts">
            <div className="charts__header">
                <div>
                    <h1>
                        Charts & Reports
                    </h1>
                    <p>Visualize your spending patterns</p>
                </div>
                <div className="charts__toggle">
                    <button
                        className={`charts__toggle-btn ${view === 'monthly' ? 'charts__toggle-btn--active' : ''}`}
                        onClick={() => setView('monthly')}
                    >
                        <BarChart3 size={16} /> Monthly
                    </button>
                    <button
                        className={`charts__toggle-btn ${view === 'category' ? 'charts__toggle-btn--active' : ''}`}
                        onClick={() => setView('category')}
                    >
                        <PieChart size={16} /> By Category
                    </button>
                </div>
            </div>

            {/* Summary Cards */}
            <div className="charts__summary">
                <div className="charts__summary-card">
                    <span className="charts__summary-label">Total Spending</span>
                    <span className="charts__summary-value">{formatCurrency(totalSpending)}</span>
                </div>
                <div className="charts__summary-card">
                    <span className="charts__summary-label">Categories Used</span>
                    <span className="charts__summary-value">{categoryData.length}</span>
                </div>
                <div className="charts__summary-card">
                    <span className="charts__summary-label">Months Tracked</span>
                    <span className="charts__summary-value">{monthlyData.length}</span>
                </div>
            </div>

            {view === 'monthly' ? (
                <div className="chart-container">
                    <h2><TrendingUp size={18} /> Monthly Spending Trend</h2>
                    <div className="bar-chart">
                        {monthlyData.map((data, i) => (
                            <div key={i} className="bar-chart__item">
                                <div className="bar-chart__bar-container">
                                    <div
                                        className="bar-chart__bar"
                                        style={{
                                            height: `${(data.amount / maxMonthly) * 100}%`,
                                            background: `linear-gradient(180deg, #5BC5A7 0%, #2D9F83 100%)`,
                                        }}
                                    >
                                        <span className="bar-chart__value">{formatCurrency(data.amount)}</span>
                                    </div>
                                </div>
                                <span className="bar-chart__label">{data.month}</span>
                            </div>
                        ))}
                    </div>
                </div>
            ) : (
                <div className="chart-container">
                    <h2><PieChart size={18} /> Spending by Category</h2>

                    {/* Visual Pie Chart */}
                    <div className="pie-chart-container">
                        <svg viewBox="0 0 200 200" className="pie-chart">
                            {(() => {
                                let cumulativePercent = 0;
                                return categoryData.map((data, i) => {
                                    const percent = totalSpending > 0 ? (data.amount / totalSpending) * 100 : 0;
                                    const startAngle = cumulativePercent * 3.6;
                                    const endAngle = (cumulativePercent + percent) * 3.6;
                                    cumulativePercent += percent;

                                    const startRad = ((startAngle - 90) * Math.PI) / 180;
                                    const endRad = ((endAngle - 90) * Math.PI) / 180;
                                    const largeArc = percent > 50 ? 1 : 0;

                                    const x1 = 100 + 80 * Math.cos(startRad);
                                    const y1 = 100 + 80 * Math.sin(startRad);
                                    const x2 = 100 + 80 * Math.cos(endRad);
                                    const y2 = 100 + 80 * Math.sin(endRad);

                                    return (
                                        <path
                                            key={i}
                                            d={`M 100 100 L ${x1} ${y1} A 80 80 0 ${largeArc} 1 ${x2} ${y2} Z`}
                                            fill={data.color}
                                            stroke="var(--bg-primary)"
                                            strokeWidth="2"
                                            className="pie-chart__segment"
                                        >
                                            <title>{data.category}: {formatCurrency(data.amount)}</title>
                                        </path>
                                    );
                                });
                            })()}
                        </svg>
                    </div>

                    {/* Category List */}
                    <div className="category-list">
                        {categoryData.map((data, i) => (
                            <div key={i} className="category-item">
                                <div className="category-item__left">
                                    <span className="category-item__dot" style={{ backgroundColor: data.color }} />
                                    <span className="category-item__icon">{data.icon}</span>
                                    <span className="category-item__name">{data.category}</span>
                                </div>
                                <div className="category-item__right">
                                    <div className="category-item__bar-bg">
                                        <div
                                            className="category-item__bar"
                                            style={{
                                                width: `${(data.amount / (categoryData[0]?.amount || 1)) * 100}%`,
                                                backgroundColor: data.color,
                                            }}
                                        />
                                    </div>
                                    <span className="category-item__amount">{formatCurrency(data.amount)}</span>
                                    <span className="category-item__percent">
                                        {totalSpending > 0 ? ((data.amount / totalSpending) * 100).toFixed(1) : 0}%
                                    </span>
                                </div>
                            </div>
                        ))}
                    </div>
                </div>
            )}
        </div>
    );
}
