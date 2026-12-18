import React, { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Search,
  Download,
  CheckCircle2,
  Clock,
  ChevronRight,
  Printer,
  Copy,
  Eye,
  EyeOff,
  FileText,
  HelpCircle,
  X,
} from 'lucide-react';
import { useBanking } from '../../context/BankingContext';
import { TransactionRecord } from '@shared/types';
import { AnimatedPageTransition } from '../../components/AnimatedPageTransition';
import { ModalDialog } from '../../components/common/ModalDialog';
import { downloadTransactionReceiptHtml } from '../../utils/downloadHelper';
import toast from 'react-hot-toast';

function getDateGroupLabel(tx: TransactionRecord): string {
  if (!tx.createdAt) {
    return tx.transactionDate.split(',')[0] || tx.transactionDate;
  }
  const d = new Date(tx.createdAt);
  if (Number.isNaN(d.getTime())) {
    return tx.transactionDate.split(',')[0] || tx.transactionDate;
  }
  const today = new Date();
  const yest = new Date(Date.now() - 86400000);
  const sameDay = (a: Date, b: Date) =>
    a.getFullYear() === b.getFullYear() &&
    a.getMonth() === b.getMonth() &&
    a.getDate() === b.getDate();

  if (sameDay(d, today)) return 'Today';
  if (sameDay(d, yest)) return 'Yesterday';

  return new Intl.DateTimeFormat('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    timeZone: 'Asia/Kolkata',
  }).format(d);
}

function getTimeLabel(tx: TransactionRecord): string {
  const parts = tx.transactionDate.split(',');
  return parts[1] ? parts[1].trim() : '';
}

function getRailBadge(tx: TransactionRecord): string {
  const ref = tx.reference || '';
  if (ref.startsWith('TXN/RTGS/')) return 'RTGS';
  if (ref.startsWith('TXN/NEFT/')) return 'NEFT';
  if (ref.startsWith('TXN/SWIFT/')) return 'SWIFT';
  if (ref.startsWith('TXN/POS/')) return 'Card / POS';
  if (ref.startsWith('TXN/IMPS/')) return 'IMPS';
  if (ref.startsWith('TXN/BILL/') || ref.startsWith('BILL/')) return 'Bill Pay';
  if (ref.startsWith('HSBC/GLB/')) return 'Global Wire';
  if (ref.startsWith('MF/')) return 'Mutual Fund';
  if (ref.startsWith('FD-') || ref.startsWith('RD-')) return 'Term Deposit';
  return tx.category;
}

export const TransactionsPage: React.FC = () => {
  const navigate = useNavigate();
  const {
    accounts,
    transactions,
    hideBalances,
    toggleBalanceVisibility,
    totalBalanceGbpOrInr,
    formatCurrency,
  } = useBanking();

  const [searchTerm, setSearchTerm] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<string>('ALL');
  const [dateRangeFilter, setDateRangeFilter] = useState<'7DAYS' | '30DAYS' | '3MONTHS' | 'ALL'>('ALL');
  const [selectedTx, setSelectedTx] = useState<TransactionRecord | null>(null);

  const primaryAccount = accounts[0];
  const anchorMs = transactions[0]?.createdAt ? new Date(transactions[0].createdAt).getTime() : Date.now();

  const filtered = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return transactions.filter(t => {
      const matchesSearch =
        !q ||
        t.description.toLowerCase().includes(q) ||
        t.reference.toLowerCase().includes(q) ||
        t.counterpartyName.toLowerCase().includes(q) ||
        t.amount.toFixed(2).includes(q) ||
        String(Math.round(t.amount)).includes(q);

      const matchesCategory =
        categoryFilter === 'ALL' ||
        (categoryFilter === 'CREDIT' && t.transactionType === 'CREDIT') ||
        (categoryFilter === 'DEBIT' && t.transactionType === 'DEBIT') ||
        (categoryFilter === 'PENDING' && t.status === 'PENDING') ||
        t.category === categoryFilter;

      let matchesDate = true;
      if (dateRangeFilter !== 'ALL' && t.createdAt) {
        const txMs = new Date(t.createdAt).getTime();
        const diffDays = (anchorMs - txMs) / (1000 * 60 * 60 * 24);
        if (dateRangeFilter === '7DAYS') matchesDate = diffDays <= 7;
        else if (dateRangeFilter === '30DAYS') matchesDate = diffDays <= 30;
        else if (dateRangeFilter === '3MONTHS') matchesDate = diffDays <= 90;
      }

      return matchesSearch && matchesCategory && matchesDate;
    });
  }, [transactions, searchTerm, categoryFilter, dateRangeFilter, anchorMs]);

  const { totalIn, totalOut } = useMemo(() => {
    let creditPaise = 0;
    let debitPaise = 0;
    for (const tx of filtered) {
      const p = Math.round(tx.amount * 100);
      if (tx.transactionType === 'CREDIT') creditPaise += p;
      else debitPaise += p;
    }
    return { totalIn: creditPaise / 100, totalOut: debitPaise / 100 };
  }, [filtered]);

  // Separate any pending items cleanly at the very top per HSBC pattern, then group cleared items by date
  const pendingItems = useMemo(() => filtered.filter(t => t.status === 'PENDING'), [filtered]);
  const postedGroups = useMemo(() => {
    const groups: Array<{ label: string; items: TransactionRecord[] }> = [];
    const byLabel = new Map<string, TransactionRecord[]>();

    for (const tx of filtered) {
      if (tx.status === 'PENDING') continue;
      const label = getDateGroupLabel(tx);
      let list = byLabel.get(label);
      if (!list) {
        list = [];
        byLabel.set(label, list);
        groups.push({ label, items: list });
      }
      list.push(tx);
    }
    return groups;
  }, [filtered]);

  const formattedAccountNum = primaryAccount?.accountNumber
    ? `${primaryAccount.accountNumber.slice(0, 6)}-${primaryAccount.accountNumber.slice(6, 12)}-${primaryAccount.accountNumber.slice(12)}`
    : '064100-882941-01';

  return (
    <AnimatedPageTransition className="pb-10">
      <div className="bg-white md:border md:border-gray-200 md:rounded-[4px]">
        {/* 1. AUTHENTIC HSBC ACCOUNT CONTEXT HEADER */}
        <div className="px-4 sm:px-6 md:px-8 pt-5 pb-4 border-b border-gray-200 bg-white">
          <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <span className="w-1 h-4 bg-[#DB0011] shrink-0" aria-hidden="true" />
                <span className="text-[11px] font-semibold uppercase tracking-wider text-[#666666]">
                  Premier Savings · {formattedAccountNum}
                </span>
              </div>
              <div className="mt-1.5 flex items-baseline gap-3 flex-wrap">
                <h1 className="text-[24px] sm:text-[28px] font-semibold text-[#1f1f1f] tracking-tight tabular-nums leading-none">
                  {formatCurrency(totalBalanceGbpOrInr, 'INR')}
                </h1>
                <button
                  type="button"
                  onClick={toggleBalanceVisibility}
                  className="inline-flex items-center gap-1 text-[11px] font-medium text-[#555555] hover:text-[#1f1f1f] cursor-pointer"
                >
                  {hideBalances ? <Eye className="w-3.5 h-3.5 text-[#DB0011]" /> : <EyeOff className="w-3.5 h-3.5" />}
                  <span>{hideBalances ? 'Show' : 'Hide'}</span>
                </button>
              </div>
              <p className="text-[11px] text-[#666666] mt-1">
                Available balance · Cleared funds
              </p>
            </div>

            <div className="flex items-center gap-2 shrink-0 flex-wrap">
              <button
                type="button"
                onClick={() => navigate('/statements')}
                className="min-h-[38px] px-3.5 bg-white hover:bg-gray-50 border border-[#333333] rounded-[2px] text-xs font-semibold text-[#1f1f1f] flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap"
              >
                <FileText className="w-3.5 h-3.5 text-[#DB0011]" aria-hidden="true" />
                <span>Statements</span>
              </button>
              <button
                type="button"
                onClick={() => navigate('/payments')}
                className="min-h-[38px] px-4 bg-[#DB0011] hover:bg-[#B0000D] rounded-[2px] text-xs font-semibold text-white transition-colors cursor-pointer whitespace-nowrap"
              >
                Make a payment
              </button>
            </div>
          </div>

          {/* Period Money In / Out Summary Strip (Responsive on 320px–375px screens) */}
          <div className="mt-4 pt-3.5 border-t border-gray-100 grid grid-cols-2 sm:grid-cols-3 gap-x-4 gap-y-2.5 text-xs">
            <div className="min-w-0">
              <span className="text-[10px] font-semibold uppercase tracking-wider text-[#666666] block">
                Money In
              </span>
              <span className="font-semibold text-[#00875A] tabular-nums mt-0.5 block truncate">
                + {formatCurrency(totalIn, 'INR')}
              </span>
            </div>
            <div className="min-w-0 text-right sm:text-left">
              <span className="text-[10px] font-semibold uppercase tracking-wider text-[#666666] block">
                Money Out
              </span>
              <span className="font-semibold text-[#1f1f1f] tabular-nums mt-0.5 block truncate">
                - {formatCurrency(totalOut, 'INR')}
              </span>
            </div>
            <div className="col-span-2 sm:col-span-1 pt-2 sm:pt-0 border-t sm:border-t-0 border-gray-100 flex sm:block items-center justify-between sm:text-right">
              <span className="text-[10px] font-semibold uppercase tracking-wider text-[#666666]">
                Entries shown
              </span>
              <span className="font-semibold text-[#1f1f1f] tabular-nums sm:mt-0.5 sm:block">
                {filtered.length} transactions
              </span>
            </div>
          </div>
        </div>

        {/* 2. STICKY SEARCH & FILTER TOOLBAR */}
        <div className="px-4 sm:px-6 md:px-8 py-3.5 bg-[#FAFAFB] border-b border-gray-200 space-y-3">
          <div className="flex flex-col md:flex-row gap-2.5 md:items-center justify-between">
            {/* Sharp Search Box */}
            <div className="relative flex-1 md:max-w-sm">
              <Search className="w-4 h-4 absolute left-3 top-3 text-[#666666]" aria-hidden="true" />
              <input
                type="text"
                placeholder="Search payee, reference or amount"
                aria-label="Search transactions"
                value={searchTerm}
                onChange={e => setSearchTerm(e.target.value)}
                className="w-full h-10 pl-9 pr-8 text-xs bg-white border border-[#767676] rounded-[2px] text-[#1f1f1f] placeholder:text-[#777777] focus:outline-none focus:border-[#1f1f1f]"
              />
              {searchTerm && (
                <button
                  type="button"
                  aria-label="Clear search"
                  onClick={() => setSearchTerm('')}
                  className="absolute right-2 top-2.5 p-0.5 text-[#666666] hover:text-[#1f1f1f] cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              )}
            </div>

            {/* Date Window Tabs */}
            <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar">
              {[
                { id: 'ALL' as const, label: 'All dates' },
                { id: '7DAYS' as const, label: '7 days' },
                { id: '30DAYS' as const, label: '30 days' },
                { id: '3MONTHS' as const, label: '3 months' },
              ].map(tab => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setDateRangeFilter(tab.id)}
                  className={`min-h-[34px] px-3.5 rounded-[2px] text-xs font-medium whitespace-nowrap cursor-pointer border transition-colors ${
                    dateRangeFilter === tab.id
                      ? 'bg-[#1f1f1f] text-white border-[#1f1f1f]'
                      : 'bg-white text-[#333333] border-gray-300 hover:bg-gray-50'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>

          {/* Horizontal Category Filter Bar */}
          <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pt-0.5 text-xs">
            {[
              { id: 'ALL', label: 'All' },
              { id: 'CREDIT', label: 'Money in' },
              { id: 'DEBIT', label: 'Money out' },
              { id: 'SALARY', label: 'Salaries' },
              { id: 'TRANSFER', label: 'Wires & transfers' },
              { id: 'SHOPPING', label: 'Hardware' },
              { id: 'UTILITIES', label: 'Gemini Pro & bills' },
              { id: 'INVESTMENT', label: 'Wealth & deposits' },
            ].map(cat => (
              <button
                key={cat.id}
                type="button"
                onClick={() => setCategoryFilter(cat.id)}
                className={`px-3 py-1.5 min-h-[30px] rounded-[2px] text-[11px] font-semibold whitespace-nowrap transition-colors border cursor-pointer ${
                  categoryFilter === cat.id
                    ? 'bg-[#DB0011] text-white border-[#DB0011]'
                    : 'bg-white text-[#444444] border-gray-300 hover:border-[#1f1f1f]'
                }`}
              >
                {cat.label}
              </button>
            ))}
          </div>
        </div>

        {/* 3. CHRONOLOGICAL DATE-GROUPED HSBC TRANSACTION LEDGER */}
        {filtered.length === 0 ? (
          <div className="py-14 px-4 text-center space-y-2.5">
            <p className="text-sm font-semibold text-[#1f1f1f]">No matching transactions</p>
            <p className="text-xs text-[#666666]">
              Try adjusting your search keywords, date range, or category filter.
            </p>
            {(searchTerm || categoryFilter !== 'ALL' || dateRangeFilter !== 'ALL') && (
              <button
                type="button"
                onClick={() => {
                  setSearchTerm('');
                  setCategoryFilter('ALL');
                  setDateRangeFilter('ALL');
                }}
                className="mt-1 px-4 py-2 bg-white border border-[#333333] rounded-[2px] text-xs font-semibold text-[#1f1f1f] hover:bg-gray-50 cursor-pointer"
              >
                Reset all filters
              </button>
            )}
          </div>
        ) : (
          <div>
            {/* Dedicated Pending Section (Shown when pending items exist) */}
            {pendingItems.length > 0 && (
              <div>
                <div className="px-4 sm:px-6 md:px-8 py-2 bg-[#FFFBEB] border-b border-amber-200 flex items-center justify-between">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-amber-800 flex items-center gap-1.5">
                    <Clock className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Pending</span>
                  </span>
                  <span className="text-[11px] font-medium text-amber-800">
                    {pendingItems.length} item{pendingItems.length > 1 ? 's' : ''}
                  </span>
                </div>
                <div className="divide-y divide-gray-100">
                  {pendingItems.map(tx => {
                    const isCredit = tx.transactionType === 'CREDIT';
                    return (
                      <button
                        key={tx.transactionId}
                        type="button"
                        onClick={() => setSelectedTx(tx)}
                        className="w-full px-4 sm:px-6 md:px-8 py-3.5 hover:bg-[#FAFAFB] transition-colors flex items-center justify-between gap-3 text-left group cursor-pointer"
                      >
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-2">
                            <span className="text-[14px] font-semibold text-[#1f1f1f] truncate">
                              {tx.counterpartyName || tx.description}
                            </span>
                            <span className="px-1.5 py-0.5 text-[10px] font-semibold bg-amber-100 text-amber-800 rounded-[2px] shrink-0">
                              Pending
                            </span>
                          </div>
                          <div className="text-[12px] text-[#666666] truncate mt-0.5">
                            {tx.description}
                          </div>
                        </div>
                        <div className="flex items-center gap-2 shrink-0">
                          <span className={`text-[14px] font-semibold tabular-nums ${isCredit ? 'text-[#00875A]' : 'text-[#1f1f1f]'}`}>
                            {isCredit ? '+' : '-'} {formatCurrency(tx.amount, tx.currency)}
                          </span>
                          <ChevronRight className="w-4 h-4 text-gray-400 group-hover:text-[#1f1f1f]" aria-hidden="true" />
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Cleared Transactions Grouped by Calendar Date */}
            {postedGroups.map(group => (
              <section key={group.label} aria-label={`Transactions on ${group.label}`}>
                <div className="sticky top-[56px] md:top-[64px] z-10 px-4 sm:px-6 md:px-8 py-2 bg-[#F4F5F7] border-y border-gray-200 flex items-center justify-between">
                  <h2 className="text-[12px] font-bold text-[#333333] tracking-wide">
                    {group.label}
                  </h2>
                  <span className="text-[11px] font-medium text-[#666666] tabular-nums">
                    {group.items.length} {group.items.length === 1 ? 'entry' : 'entries'}
                  </span>
                </div>

                <div className="divide-y divide-gray-100 bg-white">
                  {group.items.map(tx => {
                    const isCredit = tx.transactionType === 'CREDIT';
                    const timeStr = getTimeLabel(tx);
                    const rail = getRailBadge(tx);
                    return (
                      <button
                        key={tx.transactionId}
                        type="button"
                        onClick={() => setSelectedTx(tx)}
                        className="w-full px-4 sm:px-6 md:px-8 py-3.5 hover:bg-[#FAFAFB] transition-colors flex items-center justify-between gap-3 text-left group cursor-pointer"
                      >
                        <div className="min-w-0 flex-1">
                          <div className="text-[14px] font-semibold text-[#1f1f1f] truncate">
                            {tx.counterpartyName}
                          </div>
                          <div className="text-[12px] text-[#555555] truncate mt-0.5">
                            {tx.description}
                          </div>
                          <div className="mt-1 flex items-center gap-2 text-[11px] text-[#777777]">
                            <span className="font-medium text-[#444444]">{rail}</span>
                            {timeStr && (
                              <>
                                <span aria-hidden="true">·</span>
                                <span className="font-mono">{timeStr}</span>
                              </>
                            )}
                          </div>
                        </div>

                        <div className="flex items-center gap-2.5 shrink-0">
                          <div className="text-right">
                            <div
                              className={`text-[14px] sm:text-[15px] font-semibold tabular-nums ${
                                isCredit ? 'text-[#00875A]' : 'text-[#1f1f1f]'
                              }`}
                            >
                              {isCredit ? '+' : '-'} {formatCurrency(tx.amount, tx.currency)}
                            </div>
                          </div>
                          <ChevronRight className="w-4 h-4 text-gray-400 group-hover:text-[#1f1f1f] transition-colors shrink-0" aria-hidden="true" />
                        </div>
                      </button>
                    );
                  })}
                </div>
              </section>
            ))}
          </div>
        )}
      </div>

      {/* 4. AUTHENTIC HSBC TRANSACTION RECEIPT & DETAILS SHEET */}
      <ModalDialog
        open={!!selectedTx}
        onClose={() => setSelectedTx(null)}
        title="Transaction details"
        subtitle={selectedTx ? `${getRailBadge(selectedTx)} · ${selectedTx.status}` : ''}
        maxWidthClass="max-w-md"
      >
        {selectedTx && (
          <div className="space-y-4">
            {/* Top Confirmation Hero */}
            <div className="pb-4 border-b border-gray-200 flex items-start justify-between gap-3">
              <div className="min-w-0">
                <div className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-[#00875A]">
                  <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>{selectedTx.status === 'PENDING' ? 'Processing' : 'Completed'}</span>
                </div>
                <div
                  className={`text-2xl font-bold tabular-nums mt-1 ${
                    selectedTx.transactionType === 'CREDIT' ? 'text-[#00875A]' : 'text-[#1f1f1f]'
                  }`}
                >
                  {selectedTx.transactionType === 'CREDIT' ? '+' : '-'}{' '}
                  {formatCurrency(selectedTx.amount, selectedTx.currency)}
                </div>
                <div className="text-xs font-semibold text-[#1f1f1f] mt-1">
                  {selectedTx.counterpartyName}
                </div>
                <p className="text-[11px] text-[#666666] mt-0.5 leading-snug">
                  {selectedTx.description}
                </p>
              </div>
            </div>

            {/* Structured Receipt Details */}
            <div className="divide-y divide-gray-100 text-xs border border-gray-200 rounded-[2px] bg-[#FAFAFB] px-3.5">
              <div className="py-2.5 flex justify-between items-center gap-3">
                <span className="text-[#666666]">Reference / UTR</span>
                <div className="flex items-center gap-2 min-w-0">
                  <span className="font-mono font-semibold text-[#1f1f1f] truncate">
                    {selectedTx.reference}
                  </span>
                  <button
                    type="button"
                    aria-label="Copy reference"
                    onClick={() => {
                      navigator.clipboard?.writeText(selectedTx.reference);
                      toast.success('Reference copied');
                    }}
                    className="text-[#DB0011] hover:underline shrink-0 cursor-pointer"
                  >
                    <Copy className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
              <div className="py-2.5 flex justify-between gap-3">
                <span className="text-[#666666]">Date &amp; Time</span>
                <span className="font-medium text-[#1f1f1f] text-right">{selectedTx.transactionDate}</span>
              </div>
              <div className="py-2.5 flex justify-between gap-3">
                <span className="text-[#666666]">Payment Method</span>
                <span className="font-medium text-[#1f1f1f] text-right">{getRailBadge(selectedTx)}</span>
              </div>
              {selectedTx.counterpartyBank && (
                <div className="py-2.5 flex justify-between gap-3">
                  <span className="text-[#666666]">Counterparty Bank</span>
                  <span className="font-medium text-[#1f1f1f] text-right">{selectedTx.counterpartyBank}</span>
                </div>
              )}
              {selectedTx.counterpartyAccount && (
                <div className="py-2.5 flex justify-between gap-3">
                  <span className="text-[#666666]">Counterparty A/C</span>
                  <span className="font-mono font-medium text-[#1f1f1f] text-right">{selectedTx.counterpartyAccount}</span>
                </div>
              )}
              <div className="py-2.5 flex justify-between gap-3">
                <span className="text-[#666666]">Bank Charges</span>
                <span className="font-medium text-[#1f1f1f]">₹0.00</span>
              </div>
            </div>

            {/* Bottom Receipt Actions */}
            <div className="grid grid-cols-2 gap-2.5 pt-1">
              <button
                type="button"
                onClick={() => {
                  downloadTransactionReceiptHtml(selectedTx);
                  toast.success('Official receipt downloaded');
                }}
                className="min-h-[42px] px-3 bg-[#DB0011] hover:bg-[#B0000D] text-white rounded-[2px] text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Download Receipt</span>
              </button>
              <button
                type="button"
                onClick={() => window.print()}
                className="min-h-[42px] px-3 bg-white hover:bg-gray-50 border border-[#333333] text-[#1f1f1f] rounded-[2px] text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
              >
                <Printer className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Print</span>
              </button>
            </div>

            <button
              type="button"
              onClick={() => {
                setSelectedTx(null);
                navigate('/support');
              }}
              className="w-full py-2 text-xs font-semibold text-[#555555] hover:text-[#DB0011] flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <HelpCircle className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Need help with this transaction?</span>
            </button>
          </div>
        )}
      </ModalDialog>
    </AnimatedPageTransition>
  );
};
