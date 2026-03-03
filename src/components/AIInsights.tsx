'use client';

import { useState, useEffect } from 'react';
import { useAppStore } from '@/store/useAppStore';
import { formatCurrency } from '@/lib/utils';
import {
    Sparkles, TrendingUp, TrendingDown, AlertTriangle, Lightbulb,
    PiggyBank, Users, ArrowRight, Brain, Zap, Target, RefreshCw,
} from 'lucide-react';

interface AIInsight {
    id: string;
    type: 'saving' | 'warning' | 'tip' | 'pattern' | 'prediction';
    title: string;
    description: string;
    icon: React.ReactNode;
    color: string;
    bgColor: string;
    action?: string;
}

function generateInsights(expenses: any[], friends: any[], groups: any[], payments: any[]): AIInsight[] {
    const insights: AIInsight[] = [];
    const totalExpenses = expenses.reduce((sum, e) => sum + e.amount, 0);
    const avgExpense = expenses.length > 0 ? totalExpenses / expenses.length : 0;

    // Spending pattern analysis
    if (expenses.length > 0) {
        const categories: Record<string, number> = {};
        expenses.forEach(e => {
            categories[e.category] = (categories[e.category] || 0) + e.amount;
        });
        const topCategory = Object.entries(categories).sort((a, b) => b[1] - a[1])[0];
        if (topCategory) {
            insights.push({
                id: 'top-category',
                type: 'pattern',
                title: 'Top Spending Category',
                description: `You spend the most on ${topCategory[0]} — ${formatCurrency(topCategory[1], 'INR')} total. Consider setting a monthly budget for this category.`,
                icon: <TrendingUp size={20} />,
                color: '#8B5CF6',
                bgColor: 'rgba(139,92,246,0.12)',
            });
        }
    }

    // Large expense warning
    const largeExpenses = expenses.filter(e => e.amount > avgExpense * 2);
    if (largeExpenses.length > 0) {
        insights.push({
            id: 'large-expenses',
            type: 'warning',
            title: 'Unusually Large Expenses Detected',
            description: `${largeExpenses.length} expense(s) are more than 2x your average (${formatCurrency(avgExpense, 'INR')}). Review them to ensure accuracy.`,
            icon: <AlertTriangle size={20} />,
            color: '#F5A623',
            bgColor: 'rgba(245,166,35,0.12)',
        });
    }

    // Debt optimization
    const friendsOwingYou = friends.filter(f => f.balance > 0);
    const totalOwed = friendsOwingYou.reduce((sum, f) => sum + f.balance, 0);
    if (totalOwed > 0) {
        insights.push({
            id: 'collect-debts',
            type: 'tip',
            title: 'Outstanding Debts to Collect',
            description: `${friendsOwingYou.length} friend(s) owe you a total of ${formatCurrency(totalOwed, 'INR')}. Send them a gentle reminder to settle up!`,
            icon: <PiggyBank size={20} />,
            color: '#5BC5A7',
            bgColor: 'rgba(91,197,167,0.12)',
            action: 'Send Reminders',
        });
    }

    // Group insight
    if (groups.length > 0) {
        const largestGroup = groups.sort((a, b) => b.members.length - a.members.length)[0];
        insights.push({
            id: 'group-activity',
            type: 'pattern',
            title: 'Most Active Group',
            description: `"${largestGroup.name}" has ${largestGroup.members.length} members. Groups with more members benefit most from debt simplification.`,
            icon: <Users size={20} />,
            color: '#5B9BD5',
            bgColor: 'rgba(91,155,213,0.12)',
        });
    }

    // Spending prediction
    if (expenses.length >= 3) {
        const recentExpenses = expenses.slice(0, 5);
        const recentAvg = recentExpenses.reduce((sum, e) => sum + e.amount, 0) / recentExpenses.length;
        const trend = recentAvg > avgExpense ? 'increasing' : 'decreasing';
        insights.push({
            id: 'spending-trend',
            type: 'prediction',
            title: `Spending is ${trend === 'increasing' ? 'Trending Up' : 'Trending Down'}`,
            description: `Your recent average (${formatCurrency(recentAvg, 'INR')}) is ${trend === 'increasing' ? 'higher' : 'lower'} than your overall average (${formatCurrency(avgExpense, 'INR')}). ${trend === 'increasing' ? 'Consider reviewing upcoming expenses.' : 'Great job managing your spending!'}`,
            icon: trend === 'increasing' ? <TrendingUp size={20} /> : <TrendingDown size={20} />,
            color: trend === 'increasing' ? '#EF6B6B' : '#5BC5A7',
            bgColor: trend === 'increasing' ? 'rgba(239,107,107,0.12)' : 'rgba(91,197,167,0.12)',
        });
    }

    // Smart tip
    insights.push({
        id: 'smart-tip',
        type: 'tip',
        title: 'Pro Tip: Use Equal Splits Wisely',
        description: 'For restaurant bills, try percentage-based splits instead of equal — it accounts for people who ordered more or less, reducing disputes.',
        icon: <Lightbulb size={20} />,
        color: '#F5A623',
        bgColor: 'rgba(245,166,35,0.12)',
    });

    // Recurring expense optimization
    const recurringExpenses = expenses.filter(e => e.isRecurring);
    if (recurringExpenses.length > 0) {
        const recurringTotal = recurringExpenses.reduce((sum, e) => sum + e.amount, 0);
        insights.push({
            id: 'recurring-optimize',
            type: 'saving',
            title: 'Recurring Expense Optimization',
            description: `You have ${recurringExpenses.length} recurring expense(s) totaling ${formatCurrency(recurringTotal, 'INR')}. Review these periodically — subscriptions and utilities often have room for savings.`,
            icon: <Target size={20} />,
            color: '#EC4899',
            bgColor: 'rgba(236,72,153,0.12)',
        });
    }

    return insights;
}

export default function AIInsights() {
    const { expenses, friends, groups, payments } = useAppStore();
    const [insights, setInsights] = useState<AIInsight[]>([]);
    const [isGenerating, setIsGenerating] = useState(false);
    const [activeInsight, setActiveInsight] = useState<string | null>(null);

    useEffect(() => {
        generateNewInsights();
    }, []);

    const generateNewInsights = () => {
        setIsGenerating(true);
        // Simulate AI processing time
        setTimeout(() => {
            const newInsights = generateInsights(expenses, friends, groups, payments);
            setInsights(newInsights);
            setIsGenerating(false);
        }, 800);
    };

    const totalExpenses = expenses.reduce((sum, e) => sum + e.amount, 0);
    const totalFriends = friends.length;
    const pendingSettlements = friends.filter(f => f.balance !== 0).length;

    return (
        <div>
            {/* Header */}
            <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', marginBottom: '1.5rem', flexWrap: 'wrap', gap: '1rem' }}>
                <div>
                    <h1 style={{ fontSize: '1.75rem', fontWeight: 800, display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                        <Sparkles size={24} style={{ color: '#8B5CF6' }} />
                        AI Insights
                    </h1>
                    <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem', marginTop: '0.25rem' }}>
                        Smart analysis of your spending patterns and group dynamics
                    </p>
                </div>
                <button
                    className="btn btn--secondary"
                    onClick={generateNewInsights}
                    disabled={isGenerating}
                >
                    <RefreshCw size={16} className={isGenerating ? 'spin' : ''} />
                    {isGenerating ? 'Analyzing...' : 'Refresh Insights'}
                </button>
            </div>

            {/* AI Summary Cards */}
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '1rem', marginBottom: '1.5rem' }}>
                <div className="card">
                    <div className="card__icon" style={{ background: 'rgba(139,92,246,0.12)', color: '#8B5CF6' }}>
                        <Brain size={22} />
                    </div>
                    <div>
                        <span className="card__label">AI Score</span>
                        <span className="card__value" style={{ color: '#8B5CF6' }}>
                            {expenses.length > 5 ? '92' : expenses.length > 0 ? '78' : '—'}/100
                        </span>
                    </div>
                </div>
                <div className="card">
                    <div className="card__icon" style={{ background: 'rgba(91,197,167,0.12)', color: 'var(--green)' }}>
                        <Zap size={22} />
                    </div>
                    <div>
                        <span className="card__label">Insights Found</span>
                        <span className="card__value" style={{ color: 'var(--green)' }}>{insights.length}</span>
                    </div>
                </div>
                <div className="card">
                    <div className="card__icon" style={{ background: 'rgba(245,166,35,0.12)', color: 'var(--orange)' }}>
                        <Target size={22} />
                    </div>
                    <div>
                        <span className="card__label">Action Items</span>
                        <span className="card__value" style={{ color: 'var(--orange)' }}>
                            {insights.filter(i => i.action).length}
                        </span>
                    </div>
                </div>
            </div>

            {/* Loading State */}
            {isGenerating && (
                <div style={{
                    textAlign: 'center', padding: '3rem', background: 'var(--bg-card)',
                    border: '1px solid var(--border)', borderRadius: 'var(--radius)',
                    marginBottom: '1rem',
                }}>
                    <Brain size={40} style={{ color: '#8B5CF6', marginBottom: '0.75rem', animation: 'pulse 1.5s ease-in-out infinite' }} />
                    <p style={{ fontWeight: 600 }}>AI is analyzing your data...</p>
                    <p style={{ color: 'var(--text-secondary)', fontSize: '0.85rem' }}>
                        Scanning expenses, patterns, and group dynamics
                    </p>
                </div>
            )}

            {/* Insights List */}
            {!isGenerating && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                    {insights.map(insight => (
                        <div
                            key={insight.id}
                            style={{
                                padding: '1.25rem', background: 'var(--bg-card)',
                                borderTop: `1px solid ${activeInsight === insight.id ? insight.color : 'var(--border)'}`,
                                borderRight: `1px solid ${activeInsight === insight.id ? insight.color : 'var(--border)'}`,
                                borderBottom: `1px solid ${activeInsight === insight.id ? insight.color : 'var(--border)'}`,
                                borderLeft: `4px solid ${insight.color}`,
                                borderRadius: 'var(--radius)', cursor: 'pointer',
                                transition: 'all 0.2s ease',
                            }}
                            onClick={() => setActiveInsight(activeInsight === insight.id ? null : insight.id)}
                        >
                            <div style={{ display: 'flex', alignItems: 'flex-start', gap: '1rem' }}>
                                <div style={{
                                    width: '40px', height: '40px', borderRadius: '10px',
                                    background: insight.bgColor, color: insight.color,
                                    display: 'flex', alignItems: 'center', justifyContent: 'center',
                                    flexShrink: 0,
                                }}>
                                    {insight.icon}
                                </div>
                                <div style={{ flex: 1 }}>
                                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.25rem' }}>
                                        <h3 style={{ fontSize: '0.95rem', fontWeight: 700 }}>{insight.title}</h3>
                                        <span style={{
                                            padding: '0.1rem 0.4rem', borderRadius: '4px',
                                            fontSize: '0.6rem', fontWeight: 700, textTransform: 'uppercase',
                                            letterSpacing: '0.5px', background: insight.bgColor, color: insight.color,
                                        }}>
                                            {insight.type}
                                        </span>
                                    </div>
                                    <p style={{ color: 'var(--text-secondary)', fontSize: '0.85rem', lineHeight: 1.5 }}>
                                        {insight.description}
                                    </p>
                                    {insight.action && (
                                        <button
                                            className="btn btn--sm"
                                            style={{ marginTop: '0.75rem', background: insight.bgColor, color: insight.color, border: `1px solid ${insight.color}30` }}
                                        >
                                            {insight.action} <ArrowRight size={14} />
                                        </button>
                                    )}
                                </div>
                            </div>
                        </div>
                    ))}

                    {insights.length === 0 && !isGenerating && (
                        <div className="empty-state">
                            <span className="empty-state__icon">🤖</span>
                            <h3>No insights yet</h3>
                            <p>Add some expenses and friends to get AI-powered insights about your spending patterns.</p>
                        </div>
                    )}
                </div>
            )}

            {/* Style for spin animation */}
            <style>{`
        .spin { animation: spin 1s linear infinite; }
        @keyframes spin { from { transform: rotate(0deg); } to { transform: rotate(360deg); } }
      `}</style>
        </div>
    );
}
