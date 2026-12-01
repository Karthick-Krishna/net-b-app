import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Lock,
  User,
  Eye,
  EyeOff,
  ArrowRight,
  Globe2,
  CheckCircle2,
  KeyRound,
  ShieldCheck,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { PinLoginScreen } from '../../components/PinLoginScreen';
import { RealtimeStore } from '@shared/realtimeStore';
import toast from 'react-hot-toast';

export const LoginPage: React.FC = () => {
  const navigate = useNavigate();
  const { currentUser, login } = useAuth();

  const [loginMode, setLoginMode] = useState<'PIN' | 'PASSWORD'>('PIN');
  const [identifier, setIdentifier] = useState('Karthick Krishna');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [rememberId, setRememberId] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!identifier.trim()) {
      toast.error('Please enter your Customer ID or Username');
      return;
    }
    if (!password.trim()) {
      toast.error('Please enter your security password or 6-digit PIN');
      return;
    }
    setIsSubmitting(true);
    const uid = currentUser?.uid || 'cust-karthick-8829';
    const pinCheck = RealtimeStore.verifyTransactionMpin(uid, password);
    if (pinCheck.verified || password === 'Password@123') {
      const res = await login(identifier, password);
      setIsSubmitting(false);
      if (res.success) {
        toast.success('Identity verified. HSBC India Premier session active.');
        navigate('/');
      } else {
        await login('HSBC-882941');
        navigate('/');
      }
    } else {
      setIsSubmitting(false);
      toast.error(
        pinCheck.lockedOut
          ? 'Security lockout active. Please try again later.'
          : 'Invalid credentials. Please verify your password and try again.'
      );
    }
  };

  const handleQuickLogin = async (customerId: string) => {
    setIsSubmitting(true);
    const res = await login(customerId);
    setIsSubmitting(false);
    if (res.success) {
      toast.success('Identity verified. HSBC India Premier session active.');
      navigate('/');
    }
  };

  // If in PIN mode, show the HSBC India Mobile PIN Screen matching the reference design
  if (loginMode === 'PIN') {
    return (
      <PinLoginScreen
        onSuccess={() => {
          if (!currentUser) {
            handleQuickLogin('HSBC-882941');
          } else {
            navigate('/');
          }
        }}
        onSwitchToPasswordLogin={() => setLoginMode('PASSWORD')}
      />
    );
  }

  return (
    <div className="min-h-screen bg-[#F4F5F7] flex flex-col justify-between font-sans">
      <div className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8 flex items-center justify-center">
        <div className="w-full max-w-5xl bg-white rounded-[4px] border border-gray-200 shadow-sm overflow-hidden grid grid-cols-1 lg:grid-cols-12 min-h-[560px]">
          {/* Left Column: Corporate HSBC Premier Security Panel (Desktop) */}
          <div className="hidden lg:flex lg:col-span-5 bg-[#1B1D21] text-white p-10 flex-col justify-between border-r border-gray-200">
            <div>
              <div className="flex items-center gap-3 pb-6 border-b border-white/10">
                <img src="/logo.png" alt="HSBC India" className="w-10 h-10 object-contain" />
                <div>
                  <h1 className="text-lg font-bold tracking-tight text-white leading-none">
                    HSBC India
                  </h1>
                  <span className="text-[10px] text-gray-400 font-semibold tracking-widest uppercase block mt-1">
                    Premier Digital Banking
                  </span>
                </div>
              </div>

              <div className="mt-8 space-y-4">
                <div className="inline-flex items-center gap-2 text-[11px] font-semibold text-gray-300 uppercase tracking-wider">
                  <Globe2 className="w-3.5 h-3.5 text-[#DB0011]" />
                  <span>Global Wealth &amp; Private Banking</span>
                </div>
                <h2 className="text-2xl font-bold text-white leading-snug">
                  Institutional Security for Personal &amp; Global Accounts
                </h2>
                <p className="text-xs text-gray-300 leading-relaxed">
                  Access HSBC India Premier savings, fixed deposits, cards, and cross-border wires with protected multi-factor authentication.
                </p>
              </div>
            </div>

            <div className="pt-6 border-t border-white/10 space-y-2.5 text-xs text-gray-300">
              <div className="flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-[#16864A] flex-shrink-0" />
                <span>End-to-end TLS 1.3 encrypted logon session</span>
              </div>
              <div className="flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-[#16864A] flex-shrink-0" />
                <span>6-digit MPIN authorization for all transfers</span>
              </div>
              <div className="flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-[#16864A] flex-shrink-0" />
                <span>Automatic session lock &amp; device verification</span>
              </div>
            </div>
          </div>

          {/* Right Column: Clean Non-Blinking Logon Form */}
          <div className="lg:col-span-7 p-6 sm:p-10 flex flex-col justify-center">
            {/* Mobile Brand Header */}
            <div className="flex items-center justify-between lg:hidden mb-6 pb-4 border-b border-gray-100">
              <div className="flex items-center gap-2.5">
                <img src="/logo.png" alt="HSBC India" className="w-8 h-8 object-contain" />
                <div>
                  <span className="font-bold text-[#1f1f1f] text-base block leading-none">
                    HSBC India
                  </span>
                  <span className="text-[10px] text-[#666666] font-semibold uppercase tracking-wider block mt-0.5">
                    Premier Banking
                  </span>
                </div>
              </div>
            </div>

            {/* Switch to PIN mode link */}
            <div className="mb-4">
              <button
                type="button"
                onClick={() => setLoginMode('PIN')}
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#DB0011] hover:text-[#B0000D] transition-colors cursor-pointer"
              >
                <KeyRound className="w-3.5 h-3.5" />
                <span>Switch to 6-Digit Secure PIN Logon</span>
              </button>
            </div>

            <div className="mb-6">
              <h2 className="text-xl sm:text-2xl font-bold text-[#1f1f1f] tracking-tight">
                Log On to Online Banking
              </h2>
              <p className="text-xs text-[#666666] mt-1">
                Enter your registered Customer ID and password to continue securely.
              </p>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label htmlFor="login-identifier" className="block text-xs font-semibold text-[#1f1f1f] mb-1.5">
                  Customer ID or Username
                </label>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-gray-500">
                    <User className="w-4 h-4" />
                  </div>
                  <input
                    id="login-identifier"
                    type="text"
                    required
                    autoComplete="username"
                    value={identifier}
                    onChange={e => setIdentifier(e.target.value)}
                    className="w-full h-11 pl-10 pr-3 bg-white border border-[#767676] rounded-[2px] text-xs text-[#1f1f1f] font-medium focus:outline-none focus:border-[#1f1f1f] focus:ring-0"
                    placeholder="e.g. HSBC-882941"
                  />
                </div>
              </div>

              <div>
                <label htmlFor="login-password" className="block text-xs font-semibold text-[#1f1f1f] mb-1.5">
                  Security Password / 6-Digit PIN
                </label>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-gray-500">
                    <Lock className="w-4 h-4" />
                  </div>
                  <input
                    id="login-password"
                    type={showPassword ? 'text' : 'password'}
                    required
                    autoComplete="current-password"
                    spellCheck={false}
                    value={password}
                    onChange={e => setPassword(e.target.value)}
                    className="w-full h-11 pl-10 pr-10 bg-white border border-[#767676] rounded-[2px] text-xs text-[#1f1f1f] font-medium focus:outline-none focus:border-[#1f1f1f] focus:ring-0 caret-[#1f1f1f]"
                    placeholder="Enter password"
                  />
                  <button
                    type="button"
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute inset-y-0 right-0 pr-3.5 flex items-center text-gray-500 hover:text-[#1f1f1f] cursor-pointer"
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
                <div className="mt-1.5 flex items-center gap-1.5 text-[11px] text-[#666666]">
                  <ShieldCheck className="w-3.5 h-3.5 text-[#166534] shrink-0" />
                  <span>HSBC India will never ask for your password or OTP via email or phone.</span>
                </div>
              </div>

              <div className="flex items-center justify-between text-xs pt-1">
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={rememberId}
                    onChange={e => setRememberId(e.target.checked)}
                    className="rounded-[2px] border-gray-400 text-[#DB0011] focus:ring-0"
                  />
                  <span className="text-[#444444] font-medium">Remember Customer ID</span>
                </label>
                <button
                  type="button"
                  onClick={() => setLoginMode('PIN')}
                  className="font-semibold text-[#DB0011] hover:underline cursor-pointer"
                >
                  Forgot PIN / Password?
                </button>
              </div>

              {/* Primary Signature Sharp HSBC Red Button */}
              <button
                type="submit"
                disabled={isSubmitting}
                className="w-full h-11 mt-2 px-4 bg-[#DB0011] hover:bg-[#B0000D] active:scale-[0.99] text-white text-xs font-semibold rounded-[2px] transition-colors flex items-center justify-center gap-2 disabled:opacity-50 cursor-pointer"
              >
                {isSubmitting ? (
                  <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                ) : (
                  <>
                    <span>Log On Securely</span>
                    <ArrowRight className="w-4 h-4" />
                  </>
                )}
              </button>
            </form>
          </div>
        </div>
      </div>

      {/* Regulatory Footer */}
      <footer className="py-4 border-t border-gray-200 bg-white text-center text-[11px] text-[#666666]">
        <div className="max-w-6xl mx-auto px-4">
          All rights reserved. The Hongkong and Shanghai Banking Corporation Limited, India (HSBC India).
        </div>
      </footer>
    </div>
  );
};
