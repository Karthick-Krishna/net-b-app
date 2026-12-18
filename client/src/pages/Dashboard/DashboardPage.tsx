import React, { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import {
  ArrowRight,
  Eye,
  EyeOff,
  Snowflake,
  Copy,
  Bell,
  FileText,
  Send,
  KeyRound,
  Award,
  Shield,
  MessageSquare,
  PiggyBank,
  Layers,
  X,
  ChevronRight,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useBanking } from '../../context/BankingContext';
import { AnimatedPageTransition } from '../../components/AnimatedPageTransition';
import toast from 'react-hot-toast';

type AssetTab = 'ALL' | 'SAVINGS' | 'DEPOSITS' | 'INVEST';

export const DashboardPage: React.FC = () => {
  const navigate = useNavigate();
  const { currentUser } = useAuth();
  const {
    accounts,
    transactions,
    cards,
    deposits,
    wealth,
    notifications,
    unreadNotificationsCount,
    markNotificationAsRead,
    hideBalances,
    toggleBalanceVisibility,
    totalBalanceGbpOrInr,
    formatCurrency,
  } = useBanking();

  const [activeSlide, setActiveSlide] = useState<number>(0); // 0: Total Assets | 1: Savings | 2: Deposits
  const [showAssetsOverlay, setShowAssetsOverlay] = useState(false);
  const [overlayTab, setOverlayTab] = useState<AssetTab>('ALL');

  const recentTransactions = transactions.slice(0, 6);
  const recentAlerts = notifications.slice(0, 3);
  const primaryAccount = accounts[0];
  const premierCard = cards.find(c => c.cardTier === 'PREMIER_WORLD_ELITE') || cards[0];
  const premierPoints = premierCard?.rewardPoints ?? 82636;

  // Compute live Wealth holding total (persisted Wealth funds + fallback)
  const wealthTotal = useMemo(() => {
    try {
      const saved = localStorage.getItem(`hsbc_wealth_funds_v15_${currentUser?.uid || 'cust-karthick-8829'}`);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) {
          return parsed.reduce((sum: number, f: any) => sum + (Number(f.heldAmount) || 0), 0);
        }
      }
    } catch {
      // Ignore parse error
    }
    return wealth?.totalPortfolioValue || 0;
  }, [currentUser?.uid, wealth]);

  const depositsTotal = useMemo(
    () => Math.round(deposits.reduce((sum, d) => sum + (Number(d.principalAmount) || 0), 0) * 100) / 100,
    [deposits]
  );

  const totalAssets = useMemo(
    () => Math.round((totalBalanceGbpOrInr + depositsTotal + wealthTotal) * 100) / 100,
    [totalBalanceGbpOrInr, depositsTotal, wealthTotal]
  );

  const selectSlide = (idx: number) => {
    setActiveSlide(idx);
  };

  const openBreakdown = (tab: AssetTab) => {
    setOverlayTab(tab);
    setShowAssetsOverlay(true);
  };

  const handleCopyAccountDetails = () => {
    if (!primaryAccount) return;
    navigator.clipboard?.writeText(
      `Account: ${primaryAccount.accountNumber} | IFSC: ${primaryAccount.ifscCode}`
    );
    toast.success('Account number and IFSC copied');
  };

  const savingsPct = totalAssets > 0 ? Math.round((totalBalanceGbpOrInr / totalAssets) * 100) : 100;
  const depositsPct = totalAssets > 0 ? Math.round((depositsTotal / totalAssets) * 100) : 0;
  const wealthPct = Math.max(0, 100 - savingsPct - depositsPct);

  return (
    <AnimatedPageTransition className="pb-6 sm:pb-10">
      <div className="bg-white md:rounded-2xl md:border md:border-gray-200/80 md:shadow-xs overflow-hidden">
        {/* REAL HSBC MOBILE-FIRST & DESKTOP PREMIER HERO WITH OVERLAPPING ASSET & DEPOSIT SLIDES */}
        <div className="bg-white text-[#1f1f1f] px-4 sm:px-6 md:px-8 pt-4 pb-5 sm:py-6 md:py-7 border-b border-gray-100">
          <div className="grid grid-cols-1 lg:grid-cols-12 lg:items-center gap-5 lg:gap-8">
            {/* Balance & Assets Interactive Overlapping Slide Carousel (7 cols on Desktop) */}
            <div className="lg:col-span-7 space-y-2.5 min-w-0">
              {/* Segmented Switcher Tabs + Privacy Eye Toggle */}
              <div className="flex items-center justify-between gap-2">
                <div className="inline-flex items-center bg-[#F4F5F7] p-0.5 rounded-[2px] border border-gray-200">
                  {[
                    { idx: 0, label: 'Total Assets' },
                    { idx: 1, label: 'Savings' },
                    { idx: 2, label: 'Deposits' },
                  ].map(tab => (
                    <button
                      key={tab.idx}
                      type="button"
                      onClick={() => selectSlide(tab.idx)}
                      className={`px-2.5 sm:px-3 py-1 rounded-[2px] text-[11px] font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                        activeSlide === tab.idx
                          ? 'bg-white text-[#1f1f1f] shadow-2xs border border-gray-200/80'
                          : 'text-[#555555] hover:text-[#1f1f1f]'
                      }`}
                    >
                      {tab.label}
                    </button>
                  ))}
                </div>

                <button
                  type="button"
                  onClick={toggleBalanceVisibility}
                  aria-label={hideBalances ? 'Show Balances' : 'Hide Balances'}
                  className="min-h-[30px] px-2.5 py-1 flex items-center gap-1.5 rounded-[2px] border border-gray-300 bg-white hover:bg-gray-50 text-[11px] font-medium text-[#1f1f1f] transition-colors cursor-pointer shrink-0"
                >
                  {hideBalances ? (
                    <>
                      <Eye className="w-3.5 h-3.5 text-[#DB0011]" aria-hidden="true" />
                      <span>Show</span>
                    </>
                  ) : (
                    <>
                      <EyeOff className="w-3.5 h-3.5 text-[#555555]" aria-hidden="true" />
                      <span>Hide</span>
                    </>
                  )}
                </button>
              </div>

              {/* Vertical Overlapping Card Stack (One below another; clicking any card brings it to the front) */}
              <div className="relative flex flex-col pt-0.5">
                {[0, 1, 2]
                  .filter(id => id !== activeSlide)
                  .concat([activeSlide])
                  .map((cardId, stackPos) => {
                    const isFront = cardId === activeSlide;
                    const zClass = stackPos === 0 ? 'z-10 mx-2' : stackPos === 1 ? 'z-20 mx-1 -mt-2' : 'z-30 -mt-2';

                    const meta =
                      cardId === 0
                        ? {
                            title: 'Total Assets',
                            amount: totalAssets,
                            accent: 'bg-[#DB0011]',
                            bg: isFront ? 'bg-white' : 'bg-[#FAFAFB] hover:bg-white',
                          }
                        : cardId === 1
                        ? {
                            title: 'Premier Savings',
                            amount: totalBalanceGbpOrInr,
                            accent: 'bg-[#DB0011]',
                            bg: isFront ? 'bg-white' : 'bg-[#F8F9FA] hover:bg-white',
                          }
                        : {
                            title: `Term & Fixed Deposits (${deposits.length})`,
                            amount: depositsTotal,
                            accent: 'bg-[#1f1f1f]',
                            bg: isFront ? 'bg-white' : 'bg-[#F4F5F7] hover:bg-white',
                          };

                    return (
                      <motion.div
                        key={cardId}
                        layout
                        transition={{ type: 'spring', stiffness: 360, damping: 32 }}
                        onClick={() => {
                          if (!isFront) selectSlide(cardId);
                        }}
                        role={isFront ? undefined : 'button'}
                        tabIndex={isFront ? undefined : 0}
                        onKeyDown={e => {
                          if (!isFront && (e.key === 'Enter' || e.key === ' ')) {
                            e.preventDefault();
                            selectSlide(cardId);
                          }
                        }}
                        aria-label={isFront ? undefined : `Bring ${meta.title} to front`}
                        className={`relative rounded-[4px] border transition-shadow ${zClass} ${meta.bg} ${
                          isFront
                            ? 'border-[#1f1f1f] shadow-[0_10px_28px_rgba(15,23,42,0.10)] p-4 sm:p-5'
                            : 'border-gray-300 shadow-xs px-3.5 sm:px-4 pt-2.5 pb-4 cursor-pointer'
                        }`}
                      >
                        {!isFront ? (
                          <div className="flex items-center justify-between gap-3">
                            <div className="flex items-center gap-2 min-w-0">
                              <span className={`w-1 h-3.5 ${meta.accent} shrink-0`} aria-hidden="true" />
                              <span className="text-[12px] sm:text-[13px] font-semibold text-[#333333] truncate">
                                {meta.title}
                              </span>
                            </div>
                            <span className="text-[13px] sm:text-[14px] font-semibold text-[#1f1f1f] tabular-nums shrink-0">
                              {formatCurrency(meta.amount, 'INR')}
                            </span>
                          </div>
                        ) : cardId === 0 ? (
                          <div>
                            <div className="flex items-center justify-between gap-2">
                              <div className="flex items-center gap-2 min-w-0">
                                <span className="w-1 h-4 bg-[#DB0011] shrink-0" aria-hidden="true" />
                                <span className="text-[13px] sm:text-[14px] font-semibold text-[#1f1f1f] truncate">
                                  Total Assets
                                </span>
                              </div>
                              <button
                                type="button"
                                onClick={e => {
                                  e.stopPropagation();
                                  openBreakdown('ALL');
                                }}
                                className="text-[11px] font-semibold text-[#DB0011] hover:underline flex items-center gap-1 cursor-pointer shrink-0"
                              >
                                <Layers className="w-3.5 h-3.5" aria-hidden="true" />
                                <span>Breakdown</span>
                              </button>
                            </div>

                            <div className="mt-2.5">
                              <div className="text-[11px] font-medium text-[#666666]">
                                Savings + Deposits{wealthTotal > 0 ? ' + Wealth' : ''}
                              </div>
                              <button
                                type="button"
                                onClick={() => openBreakdown('ALL')}
                                className="text-left group cursor-pointer"
                              >
                                <div className="text-[26px] min-[375px]:text-[30px] sm:text-[34px] font-semibold tracking-tight text-[#1f1f1f] leading-tight tabular-nums mt-0.5 group-hover:text-[#DB0011] transition-colors">
                                  {formatCurrency(totalAssets, 'INR')}
                                </div>
                              </button>
                            </div>

                            <div className="mt-3 h-1.5 w-full bg-gray-100 rounded-full overflow-hidden flex">
                              <div style={{ width: `${savingsPct}%` }} className="bg-[#DB0011]" />
                              <div style={{ width: `${depositsPct}%` }} className="bg-[#1f1f1f]" />
                              {wealthPct > 0 && <div style={{ width: `${wealthPct}%` }} className="bg-[#00875A]" />}
                            </div>

                            <div className="mt-3.5 pt-2.5 border-t border-gray-100 grid grid-cols-2 sm:grid-cols-3 gap-2 text-[11px]">
                              <button
                                type="button"
                                onClick={() => openBreakdown('SAVINGS')}
                                className="text-left p-1.5 -m-1.5 rounded-[2px] hover:bg-[#F5F6F8] transition-colors cursor-pointer"
                              >
                                <span className="text-[#666666] flex items-center gap-1">
                                  <span className="w-1.5 h-1.5 rounded-full bg-[#DB0011]" />
                                  Savings ({savingsPct}%)
                                </span>
                                <span className="font-semibold text-[#1f1f1f] tabular-nums block truncate mt-0.5">
                                  {formatCurrency(totalBalanceGbpOrInr, 'INR')}
                                </span>
                              </button>
                              <button
                                type="button"
                                onClick={() => openBreakdown('DEPOSITS')}
                                className="text-left p-1.5 -m-1.5 rounded-[2px] hover:bg-[#F5F6F8] transition-colors cursor-pointer"
                              >
                                <span className="text-[#666666] flex items-center gap-1">
                                  <span className="w-1.5 h-1.5 rounded-full bg-[#1f1f1f]" />
                                  Deposits ({depositsPct}%)
                                </span>
                                <span className="font-semibold text-[#1f1f1f] tabular-nums block truncate mt-0.5">
                                  {formatCurrency(depositsTotal, 'INR')}
                                </span>
                              </button>
                              <button
                                type="button"
                                onClick={() => openBreakdown('INVEST')}
                                className="col-span-2 sm:col-span-1 text-left p-1.5 -m-1.5 rounded-[2px] hover:bg-[#F5F6F8] transition-colors cursor-pointer"
                              >
                                <span className="text-[#666666] flex items-center gap-1">
                                  <span className="w-1.5 h-1.5 rounded-full bg-[#00875A]" />
                                  Investments
                                </span>
                                <span className="font-semibold text-[#1f1f1f] tabular-nums block truncate mt-0.5">
                                  {formatCurrency(wealthTotal, 'INR')}
                                </span>
                              </button>
                            </div>
                          </div>
                        ) : cardId === 1 ? (
                          <div>
                            <div className="flex items-center justify-between gap-2">
                              <div className="flex items-center gap-2 min-w-0">
                                <span className="w-1 h-4 bg-[#DB0011] shrink-0" aria-hidden="true" />
                                <span className="text-[13px] sm:text-[14px] font-semibold text-[#1f1f1f] truncate">
                                  Premier Savings
                                </span>
                              </div>
                              <button
                                type="button"
                                onClick={() => navigate('/accounts')}
                                className="text-[11px] font-semibold text-[#DB0011] hover:underline cursor-pointer shrink-0"
                              >
                                Account details →
                              </button>
                            </div>

                            <div className="mt-2.5">
                              <div className="text-[11px] font-medium text-[#666666]">
                                Available cash balance
                              </div>
                              <div className="text-[26px] min-[375px]:text-[30px] sm:text-[34px] font-semibold tracking-tight text-[#1f1f1f] leading-tight tabular-nums mt-0.5">
                                {formatCurrency(totalBalanceGbpOrInr, 'INR')}
                              </div>
                            </div>

                            <div className="mt-3.5 pt-2.5 border-t border-gray-100 flex flex-wrap items-center justify-between gap-2 text-[11px] text-[#555555]">
                              <span className="font-mono truncate">
                                {primaryAccount?.accountNumber
                                  ? `${primaryAccount.accountNumber.slice(0, 6)}-${primaryAccount.accountNumber.slice(6, 12)}-${primaryAccount.accountNumber.slice(12)}`
                                  : '064100-882941-01'} · {primaryAccount?.ifscCode || 'HSBC0641002'}
                              </span>
                              <button
                                type="button"
                                onClick={handleCopyAccountDetails}
                                className="inline-flex items-center gap-1 text-[#DB0011] hover:underline font-semibold cursor-pointer min-h-[28px] shrink-0"
                              >
                                <Copy className="w-3 h-3" aria-hidden="true" />
                                <span>Copy</span>
                              </button>
                            </div>
                          </div>
                        ) : (
                          <div>
                            <div className="flex items-center justify-between gap-2">
                              <div className="flex items-center gap-2 min-w-0">
                                <span className="w-1 h-4 bg-[#1f1f1f] shrink-0" aria-hidden="true" />
                                <span className="text-[13px] sm:text-[14px] font-semibold text-[#1f1f1f] truncate">
                                  Term &amp; Fixed Deposits ({deposits.length})
                                </span>
                              </div>
                              <button
                                type="button"
                                onClick={() => navigate('/deposits')}
                                className="text-[11px] font-semibold text-[#DB0011] hover:underline cursor-pointer shrink-0"
                              >
                                Open / Manage →
                              </button>
                            </div>

                            <div className="mt-2.5">
                              <div className="text-[11px] font-medium text-[#666666]">
                                Total deposited principal
                              </div>
                              <div className="text-[26px] min-[375px]:text-[30px] sm:text-[34px] font-semibold tracking-tight text-[#1f1f1f] leading-tight tabular-nums mt-0.5">
                                {formatCurrency(depositsTotal, 'INR')}
                              </div>
                            </div>

                            <div className="mt-3.5 pt-2.5 border-t border-gray-100 flex items-center justify-between gap-2 text-[11px]">
                              <span className="text-[#555555] truncate">
                                {deposits[0]
                                  ? `${deposits[0].depositNumber} · ${deposits[0].interestRate}% p.a. (${deposits[0].maturityDate})`
                                  : 'No active term deposits'}
                              </span>
                              <button
                                type="button"
                                onClick={() => openBreakdown('DEPOSITS')}
                                className="text-[#DB0011] font-semibold hover:underline cursor-pointer shrink-0"
                              >
                                All {deposits.length}
                              </button>
                            </div>
                          </div>
                        )}
                      </motion.div>
                    );
                  })}
              </div>

              {/* Stack Hint & Overlay Shortcut */}
              <div className="flex items-center justify-between text-[11px] text-[#666666] pt-0.5">
                <span>Tap any layered card above to bring it forward</span>
                <button
                  type="button"
                  onClick={() => openBreakdown('ALL')}
                  className="text-[11px] font-semibold text-[#1f1f1f] hover:text-[#DB0011] cursor-pointer shrink-0"
                >
                  Full breakdown →
                </button>
              </div>
            </div>

            {/* 4-COLUMN CIRCULAR QUICK ACTIONS (RIGHT OF BALANCE ON DESKTOP, BELOW ON MOBILE) */}
            <div className="lg:col-span-5">
              <div className="hidden lg:block text-[11px] font-bold uppercase tracking-wider text-[#777777] mb-3.5">
                Quick Actions
              </div>
              <div className="pt-1 pb-1 grid grid-cols-4 gap-1.5 sm:gap-3 max-w-md sm:max-w-xl lg:max-w-none mx-auto">
                {[
                  {
                    label: 'Send\nmoney',
                    path: '/payments',
                    icon: (
                      <svg viewBox="0 0 32 32" className="w-6 h-6 min-[360px]:w-7 min-[360px]:h-7" fill="none" aria-hidden="true">
                        <rect x="4" y="6" width="24" height="20" rx="3" fill="white" stroke="#252525" strokeWidth="1.5" />
                        <path d="M9 13h14M17 9l4 4-4 4" stroke="#DB0011" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                        <circle cx="11" cy="20" r="1.4" fill="#1f1f1f" />
                        <circle cx="16" cy="20" r="1.4" fill="#1f1f1f" />
                        <circle cx="21" cy="20" r="1.4" fill="#1f1f1f" />
                      </svg>
                    ),
                  },
                  {
                    label: 'Card\ncontrols',
                    path: '/cards',
                    icon: (
                      <svg viewBox="0 0 32 32" className="w-6 h-6 min-[360px]:w-7 min-[360px]:h-7" fill="none" aria-hidden="true">
                        <rect x="4" y="8" width="24" height="16" rx="2.5" fill="white" stroke="#252525" strokeWidth="1.5" />
                        <path d="M4 13h24" stroke="#DB0011" strokeWidth="2" />
                        <rect x="7" y="18" width="6" height="3" rx="0.5" fill="#DB0011" />
                        <circle cx="23" cy="19.5" r="1.5" fill="#252525" />
                      </svg>
                    ),
                  },
                  {
                    label: 'Term\ndeposits',
                    path: '/deposits',
                    icon: (
                      <svg viewBox="0 0 32 32" className="w-6 h-6 min-[360px]:w-7 min-[360px]:h-7" fill="none" aria-hidden="true">
                        <circle cx="16" cy="16" r="11" stroke="#252525" strokeWidth="1.5" fill="white" />
                        <rect x="14" y="9" width="4" height="14" rx="1" fill="#DB0011" />
                        <circle cx="16" cy="16" r="4.5" fill="#F5F6F8" stroke="#252525" strokeWidth="1.2" />
                        <text x="16" y="19" textAnchor="middle" fill="#DB0011" fontSize="9" fontWeight="bold">₹</text>
                      </svg>
                    ),
                  },
                  {
                    label: 'e-Statements\n& tax',
                    path: '/statements',
                    icon: (
                      <svg viewBox="0 0 32 32" className="w-6 h-6 min-[360px]:w-7 min-[360px]:h-7" fill="none" aria-hidden="true">
                        <rect x="7" y="5" width="18" height="22" rx="2.5" fill="white" stroke="#252525" strokeWidth="1.5" />
                        <path d="M11 11h10M11 15h10M11 19h6" stroke="#DB0011" strokeWidth="1.8" strokeLinecap="round" />
                      </svg>
                    ),
                  },
                ].map((btn, i) => (
                  <button
                    key={i}
                    type="button"
                    onClick={() => navigate(btn.path)}
                    className="flex flex-col items-center group cursor-pointer"
                  >
                    <div className="w-14 h-14 min-[360px]:w-16 min-[360px]:h-16 rounded-full bg-[#F5F6F8] group-hover:bg-[#EBECEF] active:scale-[0.96] transition-all flex items-center justify-center shadow-xs">
                      {btn.icon}
                    </div>
                    <span className="text-[11px] min-[360px]:text-[12px] text-[#1f1f1f] font-medium leading-tight mt-2 text-center whitespace-pre-line">
                      {btn.label}
                    </span>
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* RESPONSIVE 2-COLUMN WORKSPACE */}
        <div className="grid grid-cols-1 lg:grid-cols-12 divide-y lg:divide-y-0 lg:divide-x divide-gray-200">
          {/* LEFT COLUMN: ACCOUNT PORTFOLIO & CARDS */}
          <div className="lg:col-span-7 px-4 sm:px-6 md:px-8 py-5 sm:py-6 space-y-6">
            {/* Primary Account Section */}
            <section>
              <div className="flex items-center justify-between mb-2.5">
                <h2 className="text-[15px] sm:text-[16px] font-bold text-[#1f1f1f]">
                  Personal Account ({accounts.length})
                </h2>
                <button
                  type="button"
                  onClick={() => navigate('/accounts')}
                  className="text-xs font-semibold text-[#DB0011] hover:underline flex items-center gap-1 cursor-pointer min-h-[32px]"
                >
                  <span>Account details</span>
                  <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                </button>
              </div>

              <div className="border border-gray-200/80 rounded-2xl overflow-hidden divide-y divide-gray-100 bg-white">
                {accounts.map(account => (
                  <button
                    key={account.accountId}
                    type="button"
                    onClick={() => navigate('/accounts')}
                    className="w-full min-h-[58px] p-3.5 sm:p-4 flex items-center justify-between gap-2.5 sm:gap-3 hover:bg-[#F9FAFB] transition-colors text-left group cursor-pointer"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="w-11 h-11 min-[360px]:w-12 min-[360px]:h-12 rounded-2xl bg-[#F5F6F8] flex items-center justify-center shrink-0">
                        <svg viewBox="0 0 28 28" className="w-6 h-6" fill="none" aria-hidden="true">
                          <rect x="5" y="7" width="18" height="14" rx="2.5" fill="#DB0011" />
                          <rect x="8" y="9.5" width="12" height="2" rx="1" fill="white" />
                          <circle cx="14" cy="15.5" r="1.6" fill="white" />
                          <line x1="14" y1="16.5" x2="14" y2="18.5" stroke="white" strokeWidth="1.3" strokeLinecap="round" />
                        </svg>
                      </div>
                      <div className="min-w-0">
                        <div className="text-[14px] sm:text-[15px] font-semibold text-[#1f1f1f] truncate">
                          Manage account
                        </div>
                        <div className="text-[11px] sm:text-[12px] text-[#777777] font-mono mt-0.5 truncate">
                          A/C {account.maskedAccountNumber} · {account.branchName}
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 sm:gap-3 shrink-0">
                      <div className="text-right">
                        <div className="text-[14px] sm:text-[15px] font-bold text-[#1f1f1f] tabular-nums">
                          {formatCurrency(account.managedBalance, account.currency)}
                        </div>
                        <div className="text-[11px] text-[#666666] font-medium">
                          Savings account
                        </div>
                      </div>
                      <ArrowRight className="w-5 h-5 text-gray-400 group-hover:text-[#1f1f1f] transition-colors shrink-0" aria-hidden="true" />
                    </div>
                  </button>
                ))}
              </div>
            </section>

            {/* Term & Fixed Deposits Direct Overview Section */}
            <section>
              <div className="flex items-center justify-between mb-2.5">
                <h2 className="text-[15px] sm:text-[16px] font-bold text-[#1f1f1f]">
                  Term &amp; Fixed Deposits ({deposits.length})
                </h2>
                <button
                  type="button"
                  onClick={() => navigate('/deposits')}
                  className="text-xs font-semibold text-[#DB0011] hover:underline flex items-center gap-1 cursor-pointer min-h-[32px]"
                >
                  <span>Manage deposits</span>
                  <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                </button>
              </div>

              <div className="border border-gray-200/80 rounded-2xl overflow-hidden divide-y divide-gray-100 bg-white">
                {deposits.map(dep => (
                  <button
                    key={dep.depositId}
                    type="button"
                    onClick={() => navigate('/deposits')}
                    className="w-full min-h-[58px] p-3.5 sm:p-4 flex items-center justify-between gap-2.5 sm:gap-3 hover:bg-[#F9FAFB] transition-colors text-left group cursor-pointer"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="w-11 h-11 min-[360px]:w-12 min-[360px]:h-12 rounded-2xl bg-[#F5F6F8] flex items-center justify-center shrink-0">
                        <PiggyBank className="w-5 h-5 text-[#DB0011] stroke-[1.8]" aria-hidden="true" />
                      </div>
                      <div className="min-w-0">
                        <div className="text-[14px] sm:text-[15px] font-semibold text-[#1f1f1f] truncate">
                          {dep.depositType === 'FIXED' ? 'Fixed Deposit' : 'Recurring Deposit'}
                        </div>
                        <div className="text-[11px] sm:text-[12px] text-[#777777] font-mono mt-0.5 truncate">
                          {dep.depositNumber} · {dep.interestRate}% p.a. · Due {dep.maturityDate}
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 sm:gap-3 shrink-0">
                      <div className="text-right">
                        <div className="text-[14px] sm:text-[15px] font-bold text-[#1f1f1f] tabular-nums">
                          {formatCurrency(dep.principalAmount, 'INR')}
                        </div>
                        <div className="text-[11px] text-[#00875A] font-semibold">
                          Matures {formatCurrency(dep.expectedMaturityAmount, 'INR')}
                        </div>
                      </div>
                      <ArrowRight className="w-5 h-5 text-gray-400 group-hover:text-[#1f1f1f] transition-colors shrink-0" aria-hidden="true" />
                    </div>
                  </button>
                ))}
              </div>
            </section>

            {/* Featured Cards (Strict 2-Card Executive Preview) */}
            <section>
              <div className="flex items-center justify-between mb-2.5">
                <h2 className="text-[15px] sm:text-[16px] font-bold text-[#1f1f1f]">
                  Cards ({Math.min(2, cards.length)} of {cards.length})
                </h2>
                <button
                  type="button"
                  onClick={() => navigate('/cards')}
                  className="text-xs font-semibold text-[#DB0011] hover:underline flex items-center gap-1 cursor-pointer min-h-[32px]"
                >
                  <span>View all {cards.length}</span>
                  <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                {cards.slice(0, 2).map(card => {
                  const frozen = card.cardStatus === 'FROZEN' || card.cardStatus === 'BLOCKED';
                  const tier = card.cardTier;
                  const isLightCard = tier === 'VISA_PLATINUM';
                  const cardTheme =
                    tier === 'PREMIER_WORLD_ELITE'
                      ? 'bg-gradient-to-br from-[#1A0D10] via-[#2B1218] to-[#0E0709] text-white border-red-900/50'
                      : tier === 'TRAVEL_ONE'
                        ? 'bg-gradient-to-br from-[#0F2A44] via-[#17517E] to-[#0B1E30] text-white border-sky-800/50'
                        : tier === 'LIVE_PLUS'
                          ? 'bg-gradient-to-br from-[#DB0011] via-[#B8000E] to-[#8C000A] text-white border-red-900/40'
                          : tier === 'VISA_PLATINUM'
                            ? 'bg-gradient-to-br from-[#F3F5F8] via-[#E3E7EE] to-[#CDD3DE] text-[#1f1f1f] border-gray-300'
                            : 'bg-gradient-to-br from-[#14161A] via-[#1E2229] to-[#0B0C0F] text-white border-neutral-800';

                  return (
                    <button
                      key={card.cardId}
                      type="button"
                      onClick={() => navigate('/cards')}
                      className={`p-4 sm:p-5 rounded-2xl text-left shadow-md relative overflow-hidden transition-shadow hover:shadow-lg active:scale-[0.99] cursor-pointer border ${cardTheme}`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-1.5 min-w-0">
                          <img src="/logo.png" alt="HSBC" className="w-5 h-5 object-contain shrink-0" />
                          <span className="text-xs font-bold truncate">
                            {card.cardName || `HSBC ${card.cardType} Card`}
                          </span>
                        </div>
                        {frozen ? (
                          <span className="px-2 py-0.5 rounded-full bg-[#DB0011] text-white text-[10px] font-bold flex items-center gap-1 shrink-0">
                            <Snowflake className="w-2.5 h-2.5" aria-hidden="true" />
                            FROZEN
                          </span>
                        ) : (
                          <span className={`text-[10px] font-bold uppercase tracking-wider shrink-0 ${isLightCard ? 'text-gray-600' : 'text-white/80'}`}>
                            {card.cardType}
                          </span>
                        )}
                      </div>

                      <div className="mt-4 font-mono text-sm font-bold tracking-wider">
                        •••• •••• •••• {card.maskedCardNumber.slice(-4)}
                      </div>

                      <div className="mt-3 flex items-end justify-between text-[11px]">
                        <div>
                          <div className={`font-bold uppercase tracking-wide ${isLightCard ? 'text-[#1f1f1f]' : 'text-white'}`}>
                            {card.cardholderName || currentUser?.displayName || 'KARTHICK KRISHNA'}
                          </div>
                          <span className={`font-mono text-[10px] ${isLightCard ? 'text-gray-600' : 'text-white/75'}`}>
                            Exp {card.expiryMonth}/{card.expiryYear}
                          </span>
                        </div>
                        <span className={`font-black italic text-base ${isLightCard ? 'text-[#1434CB]' : 'text-white'}`}>
                          {card.network === 'MASTERCARD' ? 'MC' : 'VISA'}
                        </span>
                      </div>
                    </button>
                  );
                })}
              </div>
            </section>
          </div>

          {/* RIGHT COLUMN: LEDGER ACTIVITY, ALERTS & CONCIERGE LIST */}
          <div className="lg:col-span-5 px-4 sm:px-6 md:px-8 py-5 sm:py-6 space-y-6">
            {/* Recent Verified Transactions */}
            <section>
              <div className="flex items-center justify-between mb-2.5">
                <h2 className="text-[15px] sm:text-[16px] font-bold text-[#1f1f1f]">
                  Recent Activity
                </h2>
                <button
                  type="button"
                  onClick={() => navigate('/transactions')}
                  className="text-xs font-semibold text-[#DB0011] hover:underline flex items-center gap-1 cursor-pointer min-h-[32px]"
                >
                  <span>View all</span>
                  <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                </button>
              </div>

              <div className="border border-gray-200 rounded-[4px] divide-y divide-gray-100 bg-white overflow-hidden">
                {recentTransactions.map(tx => {
                  const isCredit = tx.transactionType === 'CREDIT';
                  return (
                    <button
                      key={tx.transactionId}
                      type="button"
                      onClick={() => navigate('/transactions')}
                      className="w-full px-3.5 py-3 flex items-center justify-between gap-2.5 text-left hover:bg-[#FAFAFB] transition-colors cursor-pointer group"
                    >
                      <div className="min-w-0 flex-1">
                        <div className="text-[13px] font-semibold text-[#1f1f1f] truncate">
                          {tx.counterpartyName || tx.description}
                        </div>
                        <div className="text-[11px] text-[#666666] truncate mt-0.5">
                          {tx.description}
                        </div>
                        <div className="text-[10px] text-[#777777] font-mono truncate mt-0.5">
                          {tx.transactionDate}
                        </div>
                      </div>

                      <div className="flex items-center gap-1.5 shrink-0">
                        <div className={`text-[13px] font-semibold tabular-nums ${isCredit ? 'text-[#00875A]' : 'text-[#1f1f1f]'}`}>
                          {isCredit ? '+' : '-'} {formatCurrency(tx.amount, tx.currency)}
                        </div>
                        <ArrowRight className="w-4 h-4 text-gray-300 group-hover:text-[#1f1f1f] transition-colors" aria-hidden="true" />
                      </div>
                    </button>
                  );
                })}
              </div>
            </section>

            {/* Security & Account Notifications Feed */}
            <section className="border border-gray-200/80 rounded-2xl overflow-hidden bg-white">
              <div className="px-4 py-3 bg-[#F5F6F8] border-b border-gray-200/70 flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Bell className="w-4 h-4 text-[#DB0011]" aria-hidden="true" />
                  <h2 className="text-xs font-bold text-[#1f1f1f]">
                    Security &amp; Alerts
                  </h2>
                </div>
                <span className="text-[10px] font-bold px-2.5 py-0.5 rounded-full bg-[#1f1f1f] text-white">
                  {unreadNotificationsCount} Unread
                </span>
              </div>

              <div className="divide-y divide-gray-100">
                {recentAlerts.map(alert => (
                  <div
                    key={alert.notificationId}
                    className={`p-3.5 text-xs ${alert.read ? 'bg-white' : 'bg-[#F9FAFB]'}`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-bold text-[#1f1f1f]">{alert.title}</span>
                      {!alert.read && (
                        <button
                          type="button"
                          onClick={() => markNotificationAsRead(alert.notificationId)}
                          className="text-[10px] font-semibold text-[#DB0011] hover:underline cursor-pointer shrink-0"
                        >
                          Mark read
                        </button>
                      )}
                    </div>
                    <p className="text-[11px] text-[#555555] mt-1 leading-snug">{alert.message}</p>
                  </div>
                ))}
              </div>
            </section>

            {/* Quick HSBC Mobile App Services List (Matching Cards List Row Design) */}
            <section className="divide-y divide-gray-100 border-t border-b border-gray-100 bg-white">
              {[
                { label: 'App-Lock & MPIN Security', sub: '6-digit PIN, biometrics & active devices', path: '/security', icon: KeyRound },
                { label: 'Premier Rewards', sub: `${premierPoints.toLocaleString('en-IN')} Premier points available`, path: '/rewards', icon: Award },
                { label: 'Insurance & Protection', sub: 'Canara HSBC Life & Tata AIG active', path: '/insurance', icon: Shield },
                { label: 'Statements & Tax Certificates', sub: 'Download certified PDF & Form 16A', path: '/statements', icon: FileText },
                { label: '24/7 Premier Concierge', sub: 'Direct priority assistance & messaging', path: '/support', icon: MessageSquare },
              ].map(row => {
                const Icon = row.icon;
                return (
                  <button
                    key={row.path}
                    type="button"
                    onClick={() => navigate(row.path)}
                    className="w-full min-h-[58px] py-3 px-1 flex items-center justify-between gap-3 text-left hover:bg-gray-50/70 transition-colors group cursor-pointer"
                  >
                    <div className="flex items-center gap-3.5 min-w-0">
                      <div className="w-11 h-11 rounded-2xl bg-[#F5F6F8] flex items-center justify-center shrink-0">
                        <Icon className="w-5 h-5 text-[#DB0011] stroke-[1.8]" aria-hidden="true" />
                      </div>
                      <div className="min-w-0">
                        <div className="text-[14px] sm:text-[15px] font-semibold text-[#1f1f1f] truncate">{row.label}</div>
                        <div className="text-[11px] text-[#777777] truncate">{row.sub}</div>
                      </div>
                    </div>
                    <ArrowRight className="w-5 h-5 text-gray-400 group-hover:text-[#1f1f1f] transition-colors shrink-0" aria-hidden="true" />
                  </button>
                );
              })}
            </section>
          </div>
        </div>
      </div>

      {/* OVERLAYING SLIDE: TOTAL ASSETS & DEPOSITS BREAKDOWN (SEPARATELY & TOGETHER) */}
      <AnimatePresence>
        {showAssetsOverlay && (
          <div className="fixed inset-0 z-50 flex items-end md:items-stretch md:justify-end" role="dialog" aria-modal="true" aria-label="Total Assets and Deposits Slide">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setShowAssetsOverlay(false)}
              className="fixed inset-0 bg-slate-950/60 backdrop-blur-[2px]"
            />

            <motion.div
              initial={{ y: '100%', x: 0 }}
              animate={{ y: 0, x: 0 }}
              exit={{ y: '100%', x: 0 }}
              transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
              className="relative z-10 w-full md:max-w-md bg-white max-h-[88dvh] md:max-h-dvh md:h-dvh rounded-t-2xl md:rounded-none shadow-2xl border-t md:border-t-0 md:border-l border-gray-200 flex flex-col overflow-hidden"
            >
              {/* Slide Header */}
              <div className="px-5 py-4 border-b border-gray-200 flex items-center justify-between gap-3 bg-white">
                <div>
                  <span className="text-[10px] font-bold uppercase tracking-wider text-[#666666]">
                    HSBC India Premier Portfolio
                  </span>
                  <h2 className="text-base font-bold text-[#1f1f1f]">
                    Assets &amp; Deposits Overview
                  </h2>
                </div>
                <button
                  type="button"
                  onClick={() => setShowAssetsOverlay(false)}
                  aria-label="Close Assets Overview"
                  className="min-w-[40px] min-h-[40px] -mr-2 flex items-center justify-center rounded-full text-gray-500 hover:text-[#1f1f1f] hover:bg-gray-100 cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              {/* Combined Total Assets Hero Banner */}
              <div className="px-5 py-4 bg-[#FAFAFB] border-b border-gray-200">
                <div className="flex items-center justify-between text-xs text-[#666666]">
                  <span>Total Combined Assets</span>
                  <button
                    type="button"
                    onClick={toggleBalanceVisibility}
                    className="text-[#DB0011] font-semibold hover:underline cursor-pointer"
                  >
                    {hideBalances ? 'Show values' : 'Hide values'}
                  </button>
                </div>
                <div className="text-2xl font-bold text-[#1f1f1f] tabular-nums mt-1">
                  {formatCurrency(totalAssets, 'INR')}
                </div>

                {/* Filter Tabs: Together vs Separate Views */}
                <div className="mt-3.5 flex items-center gap-1.5 overflow-x-auto no-scrollbar">
                  {[
                    { id: 'ALL' as const, label: 'All Together' },
                    { id: 'SAVINGS' as const, label: 'Savings Only' },
                    { id: 'DEPOSITS' as const, label: 'Deposits Only' },
                    { id: 'INVEST' as const, label: 'Wealth' },
                  ].map(tab => (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => setOverlayTab(tab.id)}
                      className={`px-3 py-1.5 rounded-[2px] text-[11px] font-semibold border whitespace-nowrap cursor-pointer transition-colors ${
                        overlayTab === tab.id
                          ? 'bg-[#1f1f1f] text-white border-[#1f1f1f]'
                          : 'bg-white text-[#444444] border-gray-300 hover:bg-gray-50'
                      }`}
                    >
                      {tab.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Scrollable Breakdown List */}
              <div className="flex-1 overflow-y-auto p-5 space-y-4 text-xs">
                {(overlayTab === 'ALL' || overlayTab === 'SAVINGS') && (
                  <div className="border border-gray-200 rounded-[4px] overflow-hidden bg-white">
                    <div className="px-4 py-2.5 bg-[#F4F5F7] border-b border-gray-200 flex items-center justify-between">
                      <span className="font-bold text-[#1f1f1f]">Savings Balance ({savingsPct}%)</span>
                      <span className="font-bold text-[#1f1f1f] tabular-nums">
                        {formatCurrency(totalBalanceGbpOrInr, 'INR')}
                      </span>
                    </div>
                    {accounts.map(acc => (
                      <button
                        key={acc.accountId}
                        type="button"
                        onClick={() => {
                          setShowAssetsOverlay(false);
                          navigate('/accounts');
                        }}
                        className="w-full px-4 py-3 flex items-center justify-between gap-2 text-left hover:bg-[#FAFAFB] transition-colors cursor-pointer"
                      >
                        <div>
                          <div className="font-semibold text-[#1f1f1f]">Premier Savings</div>
                          <div className="text-[11px] font-mono text-[#666666]">{acc.maskedAccountNumber} · {acc.ifscCode}</div>
                        </div>
                        <div className="flex items-center gap-1.5 font-bold text-[#1f1f1f] tabular-nums">
                          <span>{formatCurrency(acc.managedBalance, acc.currency)}</span>
                          <ChevronRight className="w-4 h-4 text-gray-400" />
                        </div>
                      </button>
                    ))}
                  </div>
                )}

                {(overlayTab === 'ALL' || overlayTab === 'DEPOSITS') && (
                  <div className="border border-gray-200 rounded-[4px] overflow-hidden bg-white">
                    <div className="px-4 py-2.5 bg-[#F4F5F7] border-b border-gray-200 flex items-center justify-between">
                      <span className="font-bold text-[#1f1f1f]">Term &amp; Fixed Deposits ({depositsPct}%)</span>
                      <span className="font-bold text-[#1f1f1f] tabular-nums">
                        {formatCurrency(depositsTotal, 'INR')}
                      </span>
                    </div>
                    <div className="divide-y divide-gray-100">
                      {deposits.map(dep => (
                        <button
                          key={dep.depositId}
                          type="button"
                          onClick={() => {
                            setShowAssetsOverlay(false);
                            navigate('/deposits');
                          }}
                          className="w-full px-4 py-3 flex items-center justify-between gap-2 text-left hover:bg-[#FAFAFB] transition-colors cursor-pointer"
                        >
                          <div>
                            <div className="font-semibold text-[#1f1f1f]">
                              {dep.depositType === 'FIXED' ? 'Fixed Deposit' : 'Recurring Deposit'} · {dep.interestRate}% p.a.
                            </div>
                            <div className="text-[11px] font-mono text-[#666666]">
                              {dep.depositNumber} · Matures {dep.maturityDate}
                            </div>
                          </div>
                          <div className="flex items-center gap-1.5">
                            <div className="text-right">
                              <div className="font-bold text-[#1f1f1f] tabular-nums">{formatCurrency(dep.principalAmount, 'INR')}</div>
                              <div className="text-[10px] text-[#00875A] font-semibold">→ {formatCurrency(dep.expectedMaturityAmount, 'INR')}</div>
                            </div>
                            <ChevronRight className="w-4 h-4 text-gray-400" />
                          </div>
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                {(overlayTab === 'ALL' || overlayTab === 'INVEST') && (
                  <div className="border border-gray-200 rounded-[4px] overflow-hidden bg-white">
                    <div className="px-4 py-2.5 bg-[#F4F5F7] border-b border-gray-200 flex items-center justify-between">
                      <span className="font-bold text-[#1f1f1f]">Invested Wealth ({wealthPct}%)</span>
                      <span className="font-bold text-[#1f1f1f] tabular-nums">
                        {formatCurrency(wealthTotal, 'INR')}
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        setShowAssetsOverlay(false);
                        navigate('/wealth');
                      }}
                      className="w-full px-4 py-3 flex items-center justify-between gap-2 text-left hover:bg-[#FAFAFB] transition-colors cursor-pointer"
                    >
                      <div>
                        <div className="font-semibold text-[#1f1f1f]">Mutual Funds &amp; SIP Portfolio</div>
                        <div className="text-[11px] text-[#666666]">
                          {wealthTotal > 0 ? 'Active holdings synced' : 'Explore HSBC India equity & debt funds'}
                        </div>
                      </div>
                      <ChevronRight className="w-4 h-4 text-gray-400" />
                    </button>
                  </div>
                )}
              </div>

              {/* Drawer Footer CTAs */}
              <div className="p-4 border-t border-gray-200 bg-[#FAFAFB] grid grid-cols-2 gap-2.5 pb-[max(1rem,env(safe-area-inset-bottom,0px))]">
                <button
                  type="button"
                  onClick={() => {
                    setShowAssetsOverlay(false);
                    navigate('/deposits');
                  }}
                  className="min-h-[42px] px-3 bg-white hover:bg-gray-50 border border-[#333333] text-[#1f1f1f] rounded-[2px] text-xs font-semibold cursor-pointer"
                >
                  Open New Deposit
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setShowAssetsOverlay(false);
                    navigate('/statements');
                  }}
                  className="min-h-[42px] px-3 bg-[#DB0011] hover:bg-[#B0000D] text-white rounded-[2px] text-xs font-semibold cursor-pointer"
                >
                  Portfolio Statement
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </AnimatedPageTransition>
  );
};
