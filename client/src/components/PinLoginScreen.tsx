import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  HelpCircle,
  ScanFace,
  ShieldCheck,
  CheckCircle2,
  AlertCircle,
  Copy,
  ArrowRight,
  X,
  Lock,
  Eye,
  EyeOff,
  RotateCcw,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useAppLock } from '../context/AppLockContext';
import { useActionFeedback } from '../context/ActionFeedbackContext';
import { SecurePinBoxes } from './common/SecurePinBoxes';
import { RealtimeStore } from '@shared/realtimeStore';
import toast from 'react-hot-toast';

interface PinLoginScreenProps {
  onSuccess?: () => void;
  onSwitchToPasswordLogin?: () => void;
  isModal?: boolean;
}

export const PinLoginScreen: React.FC<PinLoginScreenProps> = ({
  onSuccess,
  onSwitchToPasswordLogin,
  isModal = false,
}) => {
  const { currentUser } = useAuth();
  const { verifyPin, unlockApp, resetMpin, biometricsEnabled, setBiometricsEnabled, remainingAttempts, lockedUntil } = useAppLock();
  const { requestAction } = useActionFeedback();

  const [pin, setPin] = useState<string>('');
  const [errorMsg, setErrorMsg] = useState<string>('');
  const [isVerifying, setIsVerifying] = useState<boolean>(false);
  const [shake, setShake] = useState<boolean>(false);

  // Modals & Sheets
  const [showForgotPinModal, setShowForgotPinModal] = useState<boolean>(false);
  const [showSecurityCodeModal, setShowSecurityCodeModal] = useState<boolean>(false);
  const [showBiometricsModal, setShowBiometricsModal] = useState<boolean>(false);
  const [faceIdStep, setFaceIdStep] = useState<'NOT_SETUP' | 'ENROLL_PIN' | 'SCANNING'>('NOT_SETUP');
  const [faceIdEnrollPin, setFaceIdEnrollPin] = useState<string>('');
  const [faceIdEnrollError, setFaceIdEnrollError] = useState<string>('');
  const [showHelpModal, setShowHelpModal] = useState<boolean>(false);
  const [showMenuDropdown, setShowMenuDropdown] = useState<boolean>(false);
  const [showKeypad, setShowKeypad] = useState<boolean>(true);

  // Forgot PIN Flow States
  const [forgotStep, setForgotStep] = useState<'IDENTITY' | 'OTP' | 'NEW_PIN'>('IDENTITY');
  const [regPhone, setRegPhone] = useState<string>('+91 6379791151');
  const [panNumber, setPanNumber] = useState<string>('');
  const [otpInput, setOtpInput] = useState<string>('');
  const [generatedOtp, setGeneratedOtp] = useState<string>('');
  const [otpTimer, setOtpTimer] = useState<number>(30);
  const [newPin, setNewPin] = useState<string>('');
  const [confirmNewPin, setConfirmNewPin] = useState<string>('');
  const [showNewPinText, setShowNewPinText] = useState<boolean>(false);

  // Security Code Flow
  const [securityCode, setSecurityCode] = useState<string>('729 416');
  const [securityTimer, setSecurityTimer] = useState<number>(30);

  // Input ref only used when user explicitly switches to system keyboard mode
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!showKeypad) {
      inputRef.current?.focus();
    }
  }, [showKeypad]);

  const handleDigitInput = (digit: string) => {
    if (pin.length < 6 && !isVerifying) {
      const next = (pin + digit).slice(0, 6);
      setPin(next);
      setErrorMsg('');

      if (next.length === 6) {
        submitPinVerification(next);
      }
    }
  };

  const handleDeleteDigit = () => {
    if (pin.length > 0 && !isVerifying) {
      setPin(prev => prev.slice(0, -1));
      setErrorMsg('');
    }
  };

  const submitPinVerification = (pinToVerify: string) => {
    if (isVerifying) return;
    setIsVerifying(true);
    setTimeout(() => {
      const res = verifyPin(pinToVerify);
      if (res.success) {
        if (onSuccess) onSuccess();
        else unlockApp();
      } else {
        setShake(true);
        setTimeout(() => setShake(false), 500);
        setErrorMsg(res.message || 'Incorrect PIN entered. Please try again.');
        setPin('');
        setIsVerifying(false);
      }
    }, 180);
  };

  // Keyboard navigation listener (desktop physical typing 0-9 & backspace)
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (showForgotPinModal || showSecurityCodeModal || showBiometricsModal || showHelpModal) {
        return;
      }
      // If user is focused on the input or any input/textarea, let the native input handle it
      // to avoid double digit registration!
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) {
        return;
      }

      if (e.key >= '0' && e.key <= '9') {
        e.preventDefault();
        handleDigitInput(e.key);
      } else if (e.key === 'Backspace') {
        e.preventDefault();
        handleDeleteDigit();
      } else if (e.key === 'Escape') {
        setShowMenuDropdown(false);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [pin, isVerifying, showForgotPinModal, showSecurityCodeModal, showBiometricsModal, showHelpModal]);

  // Security Code 30s Countdown
  useEffect(() => {
    if (!showSecurityCodeModal) return;
    const interval = setInterval(() => {
      setSecurityTimer(prev => {
        if (prev <= 1) {
          const c1 = Math.floor(100 + Math.random() * 900);
          const c2 = Math.floor(100 + Math.random() * 900);
          setSecurityCode(`${c1} ${c2}`);
          return 30;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(interval);
  }, [showSecurityCodeModal]);

  // OTP Countdown timer
  useEffect(() => {
    if (forgotStep !== 'OTP' || !showForgotPinModal) return;
    const interval = setInterval(() => {
      setOtpTimer(prev => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => clearInterval(interval);
  }, [forgotStep, showForgotPinModal]);

  // Face ID Trigger: prompt setup when unenrolled, or run biometric verification when enrolled
  const handleFaceIdTrigger = () => {
    setFaceIdEnrollPin('');
    setFaceIdEnrollError('');
    if (!biometricsEnabled) {
      setFaceIdStep('NOT_SETUP');
      setShowBiometricsModal(true);
      return;
    }
    setFaceIdStep('SCANNING');
    setShowBiometricsModal(true);
    setTimeout(() => {
      setShowBiometricsModal(false);
      if (onSuccess) onSuccess();
      else unlockApp();
    }, 950);
  };

  const handleEnrollFaceIdSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const uid = currentUser?.uid || 'cust-karthick-8829';
    const check = RealtimeStore.verifyTransactionMpin(uid, faceIdEnrollPin);
    if (!check.verified) {
      setFaceIdEnrollError(
        check.lockedOut
          ? 'Security lock active. Too many failed attempts.'
          : `Incorrect 6-digit PIN. ${check.remainingAttempts} attempts remaining.`
      );
      setFaceIdEnrollPin('');
      return;
    }
    setFaceIdEnrollError('');
    setFaceIdStep('SCANNING');
    setTimeout(() => {
      setBiometricsEnabled(true);
      setShowBiometricsModal(false);
      toast.success('Face ID enrolled and active');
      if (onSuccess) onSuccess();
      else unlockApp();
    }, 1100);
  };

  // Forgot PIN Flow Handlers
  const handleSendOtp = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanPhone = regPhone.replace(/\D/g, '');
    if (cleanPhone.length < 10 || !cleanPhone.endsWith('6379791151')) {
      toast.error('Mobile number does not match our registered record.');
      return;
    }
    if (panNumber.trim().length < 6) {
      toast.error('Please enter your registered PAN or Date of Birth');
      return;
    }
    const nextOtp = String(Math.floor(100000 + Math.random() * 900000));
    setGeneratedOtp(nextOtp);
    setOtpInput('');
    setOtpTimer(30);
    setForgotStep('OTP');
    toast.success(`HSBC SMS OTP to ••151: ${nextOtp}`, { duration: 8000 });
  };

  const handleVerifyOtp = (e: React.FormEvent) => {
    e.preventDefault();
    if (generatedOtp && otpInput.trim() === generatedOtp) {
      setForgotStep('NEW_PIN');
    } else {
      toast.error('Invalid OTP. Please enter the 6-digit verification code sent to ••151.');
    }
  };

  const handleSaveNewPin = (e: React.FormEvent) => {
    e.preventDefault();
    if (newPin.length !== 6 || !/^\d{6}$/.test(newPin)) {
      toast.error('PIN must be exactly 6 numeric digits');
      return;
    }
    if (newPin === '123456' || newPin === '111111' || newPin === '000000') {
      toast.error('Weak PIN. Sequential or repetitive numbers are not permitted.');
      return;
    }
    if (newPin !== confirmNewPin) {
      toast.error('PIN confirmation does not match');
      return;
    }

    if (currentUser) {
      RealtimeStore.setAppLockPin(currentUser.uid, newPin);
    }
    resetMpin(newPin);
    toast.success('6-digit PIN updated. HSBC India Premier session active.');
    setShowForgotPinModal(false);
    if (onSuccess) onSuccess();
    else unlockApp();
  };

  return (
    <div className="relative w-full min-h-dvh bg-white md:bg-[#F6F7F9] flex flex-col md:items-center md:justify-center md:py-8 select-none font-sans">
      <div className="w-full max-w-md mx-auto flex-1 md:flex-initial bg-white md:rounded-2xl md:border md:border-gray-200/80 md:shadow-sm md:min-h-[680px] flex flex-col justify-between overflow-hidden">
      {/* TOP NAVIGATION BAR */}
      <header className="w-full max-w-md mx-auto pt-8 pb-4 px-6 flex items-center justify-between z-20">
        {/* Left: HSBC Logo + "India" */}
        <div className="flex items-center gap-2">
          <img
            src="/logo.png"
            alt="HSBC"
            className="w-8 h-8 object-contain"
          />
          <span className="text-[17px] font-semibold text-[#1f1f1f] tracking-tight">
            India
          </span>
        </div>

        {/* Right: Three red dots "..." */}
        <div className="relative">
          <button
            type="button"
            onClick={() => setShowMenuDropdown(!showMenuDropdown)}
            className="w-10 h-10 flex items-center justify-center rounded-full text-[#DB0011] hover:bg-red-50/50 active:bg-red-100/50 transition-colors"
            aria-label="Options Menu"
          >
            <div className="flex items-center gap-1">
              <span className="w-1.5 h-1.5 rounded-full bg-[#DB0011]" />
              <span className="w-1.5 h-1.5 rounded-full bg-[#DB0011]" />
              <span className="w-1.5 h-1.5 rounded-full bg-[#DB0011]" />
            </div>
          </button>

          {/* Options Dropdown */}
          <AnimatePresence>
            {showMenuDropdown && (
              <motion.div
                initial={{ opacity: 0, scale: 0.96, y: -4 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.96, y: -4 }}
                className="absolute right-0 mt-1 w-64 bg-white rounded-xl shadow-xl border border-gray-100 py-2 z-50 text-xs text-[#222222]"
              >
                <div className="px-4 py-2 border-b border-gray-100 text-[11px] font-bold text-gray-500 uppercase tracking-wider">
                  Logon Options
                </div>

                <button
                  type="button"
                  onClick={() => {
                    setShowMenuDropdown(false);
                    setShowKeypad(!showKeypad);
                  }}
                  className="w-full px-4 py-2.5 text-left hover:bg-gray-50 flex items-center justify-between"
                >
                  <span>{showKeypad ? 'Use System Keyboard' : 'Show Keypad'}</span>
                  <span className="text-[10px] text-gray-400">Toggle</span>
                </button>

                {onSwitchToPasswordLogin && (
                  <button
                    type="button"
                    onClick={() => {
                      setShowMenuDropdown(false);
                      onSwitchToPasswordLogin();
                    }}
                    className="w-full px-4 py-2.5 text-left hover:bg-gray-50 flex items-center justify-between"
                  >
                    <span>Log on with User ID & Password</span>
                    <Lock className="w-3.5 h-3.5 text-gray-400" />
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => {
                    setShowMenuDropdown(false);
                    setForgotStep('IDENTITY');
                    setShowForgotPinModal(true);
                  }}
                  className="w-full px-4 py-2.5 text-left hover:bg-gray-50 flex items-center justify-between text-[#DB0011] font-semibold cursor-pointer"
                >
                  <span>Recover / Reset PIN</span>
                  <RotateCcw className="w-3.5 h-3.5 text-[#DB0011]" />
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setShowMenuDropdown(false);
                    setShowHelpModal(true);
                  }}
                  className="w-full px-4 py-2.5 text-left hover:bg-gray-50 flex items-center justify-between"
                >
                  <span>Security Information</span>
                  <HelpCircle className="w-3.5 h-3.5 text-gray-400" />
                </button>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </header>

      {/* MAIN CONTENT AREA */}
      <main className="w-full max-w-md mx-auto px-6 flex-1 flex flex-col justify-between relative z-10">
        {/* UPPER SECTION: GREETING & SECURE PIN ENTRY */}
        <div className="pt-2">
          {/* Greeting */}
          <h1 className="text-[24px] sm:text-[26px] font-bold text-[#1f1f1f] tracking-tight">
            Hi Karthick *****
          </h1>

          {/* Subtitle: "Enter your 6-digit PIN (?)" */}
          <div className="mt-4 flex items-center justify-between gap-2">
            <div className="flex items-center gap-1.5">
              <span className="text-[14px] text-[#222222] font-medium">
                Enter your 6-digit PIN
              </span>
              <button
                type="button"
                onClick={() => setShowHelpModal(true)}
                className="text-[#555555] hover:text-[#DB0011] transition-colors p-0.5 cursor-pointer"
                aria-label="PIN Security Information"
              >
                <HelpCircle className="w-4 h-4" />
              </button>
            </div>
            <span className="text-[11px] font-mono text-[#666666] tabular-nums">
              {pin.length}/6
            </span>
          </div>

          {/* NON-BLINKING 6-SLOT MASKED HSBC PIN INPUT */}
          <motion.div
            animate={shake ? { x: [-5, 5, -3, 3, 0] } : { x: 0 }}
            transition={{ duration: 0.2, ease: 'easeOut' }}
            className="mt-3.5"
          >
            <SecurePinBoxes
              value={pin}
              hasError={!!errorMsg}
              disabled={isVerifying}
              allowSoftKeyboard={!showKeypad}
              autoFocus={!showKeypad}
              ariaLabel="Enter 6-digit PIN"
              onChange={val => {
                if (isVerifying) return;
                setPin(val);
                setErrorMsg('');
                if (val.length === 6) submitPinVerification(val);
              }}
            />
          </motion.div>

          {/* Attempt Warning / Lockout / Error Message */}
          {lockedUntil && new Date(lockedUntil) > new Date() ? (
            <div className="mt-3 text-xs text-[#D92D20] font-semibold flex items-center gap-1.5" role="alert">
              <AlertCircle className="w-4 h-4 flex-shrink-0" />
              <span>Account temporarily locked until {new Date(lockedUntil).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}.</span>
            </div>
          ) : errorMsg ? (
            <div className="mt-3 text-xs text-[#D92D20] font-semibold flex items-center gap-1.5" role="alert">
              <AlertCircle className="w-4 h-4 flex-shrink-0" />
              <span>
                {errorMsg} ({remainingAttempts} {remainingAttempts === 1 ? 'attempt' : 'attempts'} left)
              </span>
            </div>
          ) : null}

          {/* Steady Verifying Status */}
          {isVerifying && (
            <div className="mt-3 text-xs text-[#444444] font-medium flex items-center gap-2">
              <div className="w-3.5 h-3.5 border-2 border-[#DB0011] border-t-transparent rounded-full animate-spin" />
              <span>Verifying encrypted credentials...</span>
            </div>
          )}

          {/* Optional System Keyboard / On-Screen Keypad Toggle */}
          <div className="mt-4 flex items-center justify-between">
            <span className="text-[11px] text-[#666666] flex items-center gap-1">
              <ShieldCheck className="w-3.5 h-3.5 text-[#166534]" aria-hidden="true" />
              <span>{showKeypad ? 'HSBC Secure Keypad Active' : 'Keyboard Input Active'}</span>
            </span>
            <button
              type="button"
              onClick={() => setShowKeypad(prev => !prev)}
              className="text-[11px] font-semibold text-[#333333] hover:text-[#DB0011] underline underline-offset-2 transition-colors cursor-pointer min-h-[28px]"
            >
              {showKeypad ? 'Use keyboard' : 'Use secure keypad'}
            </button>
          </div>
        </div>

        {/* CLEAN STRUCTURAL SPACER */}
        {!showKeypad && <div className="my-auto py-8" />}

        {/* OPTIONAL CLEAN BANKING NUMERIC KEYPAD */}
        {showKeypad && (
          <div className="py-4">
            <div className="grid grid-cols-3 gap-2 max-w-[300px] mx-auto">
              {['1', '2', '3', '4', '5', '6', '7', '8', '9'].map(num => (
                <button
                  key={num}
                  type="button"
                  onClick={() => handleDigitInput(num)}
                  className="h-12 rounded-[2px] bg-white hover:bg-[#F5F6F8] active:bg-[#EBECEF] text-[#1f1f1f] text-[17px] font-semibold transition-colors duration-75 flex items-center justify-center border border-[#D1D5DB] focus:outline-none select-none cursor-pointer"
                >
                  {num}
                </button>
              ))}
              <button
                type="button"
                onClick={() => {
                  setPin('');
                  setErrorMsg('');
                }}
                className="h-12 rounded-[2px] bg-[#FAFAFB] hover:bg-[#F2F4F7] active:bg-[#E5E7EB] text-[11px] font-semibold uppercase tracking-wider text-[#555555] transition-colors duration-75 flex items-center justify-center border border-[#D1D5DB] focus:outline-none select-none cursor-pointer"
              >
                Clear
              </button>
              <button
                type="button"
                onClick={() => handleDigitInput('0')}
                className="h-12 rounded-[2px] bg-white hover:bg-[#F5F6F8] active:bg-[#EBECEF] text-[#1f1f1f] text-[17px] font-semibold transition-colors duration-75 flex items-center justify-center border border-[#D1D5DB] focus:outline-none select-none cursor-pointer"
              >
                0
              </button>
              <button
                type="button"
                onClick={handleDeleteDigit}
                className="h-12 rounded-[2px] bg-[#FAFAFB] hover:bg-[#F2F4F7] active:bg-[#E5E7EB] text-[#1f1f1f] text-sm font-semibold transition-colors duration-75 flex items-center justify-center border border-[#D1D5DB] focus:outline-none select-none cursor-pointer"
                aria-label="Backspace"
              >
                ⌫
              </button>
            </div>
          </div>
        )}

        {/* BOTTOM ACTION BUTTONS (Authentic HSBC Sharp Rectangular Box Style) */}
        <div className="pt-2 pb-7 space-y-3.5">
          {/* Primary Action Button: "Log on with Face ID" */}
          <button
            type="button"
            onClick={handleFaceIdTrigger}
            className="w-full h-12 bg-[#DB0011] hover:bg-[#B0000D] active:scale-[0.99] text-white text-[14px] font-semibold rounded-[2px] tracking-wide transition-colors flex items-center justify-center cursor-pointer"
          >
            Log on with Face ID
          </button>

          {/* Text Link: "Forgot your PIN?" */}
          <div className="text-center pt-0.5">
            <button
              type="button"
              onClick={() => {
                setForgotStep('IDENTITY');
                setShowForgotPinModal(true);
              }}
              className="text-[13px] text-[#222222] hover:text-[#DB0011] font-medium transition-colors cursor-pointer"
            >
              Forgot your PIN?
            </button>
          </div>

          {/* Secondary Action Button: "Generate a security code" */}
          <button
            type="button"
            onClick={() => {
              setSecurityTimer(30);
              setShowSecurityCodeModal(true);
            }}
            className="w-full h-12 bg-white hover:bg-gray-50 active:scale-[0.99] border border-[#333333] text-[#1f1f1f] text-[14px] font-semibold rounded-[2px] tracking-wide transition-colors flex items-center justify-center cursor-pointer"
          >
            Generate a security code
          </button>
        </div>
      </main>
      </div>

      {/* ========================================================= */}
      {/* 1. FORGOT PIN / PASSWORD RECOVERY MODAL                   */}
      {/* ========================================================= */}
      <AnimatePresence>
        {showForgotPinModal && (
          <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 10 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 10 }}
              className="w-full max-w-md bg-white rounded-2xl shadow-2xl overflow-hidden border border-gray-100"
            >
              {/* Modal Header */}
              <div className="px-6 py-4 border-b border-gray-100 flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <img src="/logo.png" alt="HSBC" className="w-6 h-6 object-contain" />
                  <span className="text-xs font-bold uppercase tracking-wider text-gray-600">
                    Security Key Reset
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => setShowForgotPinModal(false)}
                  className="p-1 rounded-full text-gray-400 hover:text-gray-700"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              {/* Step indicator */}
              <div className="px-6 pt-5 pb-2">
                <div className="flex items-center justify-between text-[11px] font-bold text-gray-400 mb-1">
                  <span className={forgotStep === 'IDENTITY' ? 'text-[#DB0011]' : ''}>1. Verify Details</span>
                  <span className={forgotStep === 'OTP' ? 'text-[#DB0011]' : ''}>2. SMS OTP</span>
                  <span className={forgotStep === 'NEW_PIN' ? 'text-[#DB0011]' : ''}>3. New 6-Digit PIN</span>
                </div>
                <div className="w-full bg-gray-100 h-1 rounded-full overflow-hidden">
                  <div
                    className="bg-[#DB0011] h-full transition-all duration-300"
                    style={{
                      width:
                        forgotStep === 'IDENTITY' ? '33%' : forgotStep === 'OTP' ? '66%' : '100%',
                    }}
                  />
                </div>
              </div>

              {/* Step 1: Identity Verification */}
              {forgotStep === 'IDENTITY' && (
                <form onSubmit={handleSendOtp} className="p-6 space-y-4">
                  <div>
                    <h3 className="text-base font-bold text-[#1f1f1f]">
                      Forgot your Application PIN?
                    </h3>
                    <p className="text-xs text-gray-500 mt-1 leading-relaxed">
                      Confirm your registered banking credentials to initiate an instantaneous PIN reset.
                    </p>
                  </div>

                  <div>
                    <label className="block text-[11px] font-bold uppercase tracking-wider text-gray-600 mb-1">
                      User Identifier
                    </label>
                    <input
                      type="text"
                      disabled
                      value="Karthick Krishna"
                      className="w-full px-3.5 py-2.5 bg-gray-100 border border-gray-200 rounded-lg text-xs font-semibold text-gray-700 cursor-not-allowed"
                    />
                  </div>

                  <div>
                    <label className="block text-[11px] font-bold uppercase tracking-wider text-gray-600 mb-1">
                      Registered Mobile Number
                    </label>
                    <input
                      type="text"
                      required
                      value={regPhone}
                      onChange={e => setRegPhone(e.target.value)}
                      placeholder="+91 6379791151"
                      className="w-full px-3.5 py-2.5 bg-gray-50 border border-gray-200 rounded-lg text-xs font-semibold text-[#222222] focus:outline-none focus:ring-2 focus:ring-[#DB0011]"
                    />
                  </div>

                  <div>
                    <label className="block text-[11px] font-bold uppercase tracking-wider text-gray-600 mb-1">
                      Registered PAN or Date of Birth
                    </label>
                    <input
                      type="text"
                      required
                      value={panNumber}
                      onChange={e => setPanNumber(e.target.value)}
                      placeholder="e.g. ABCDE1234F"
                      className="w-full px-3.5 py-2.5 bg-gray-50 border border-gray-200 rounded-lg text-xs font-semibold text-[#222222] focus:outline-none focus:ring-2 focus:ring-[#DB0011]"
                    />
                  </div>

                  <div className="pt-2">
                    <button
                      type="submit"
                      className="w-full py-3 bg-[#DB0011] hover:bg-[#B0000D] active:scale-[0.99] text-white text-xs font-bold rounded-[2px] transition-colors flex items-center justify-center gap-2 cursor-pointer"
                    >
                      <span>Send Verification Code</span>
                      <ArrowRight className="w-4 h-4" />
                    </button>
                  </div>
                </form>
              )}

              {/* Step 2: SMS OTP Verification */}
              {forgotStep === 'OTP' && (
                <form onSubmit={handleVerifyOtp} className="p-6 space-y-4">
                  <div>
                    <h3 className="text-base font-bold text-[#1f1f1f]">
                      Enter One-Time Password
                    </h3>
                    <p className="text-xs text-gray-500 mt-1">
                      A 6-digit security code was dispatched to registered mobile ending in <strong className="text-gray-800">••151</strong>.
                    </p>
                  </div>

                  <div>
                    <label className="block text-[11px] font-bold uppercase tracking-wider text-gray-600 mb-1">
                      6-Digit Security OTP
                    </label>
                    <input
                      type="text"
                      maxLength={6}
                      autoFocus
                      required
                      value={otpInput}
                      onChange={e => setOtpInput(e.target.value.replace(/\D/g, ''))}
                      placeholder="Enter 6-digit OTP"
                      className="w-full px-4 py-3 text-center tracking-[0.4em] font-mono text-base font-bold bg-gray-50 border border-gray-200 rounded-lg text-[#222222] focus:outline-none focus:ring-2 focus:ring-[#DB0011]"
                    />
                  </div>

                  <div className="flex items-center justify-between text-xs text-gray-500">
                    <span>
                      {otpTimer > 0 ? (
                        `Resend OTP in ${otpTimer}s`
                      ) : (
                        <button
                          type="button"
                          onClick={() => {
                            const nextOtp = String(Math.floor(100000 + Math.random() * 900000));
                            setGeneratedOtp(nextOtp);
                            setOtpTimer(30);
                            toast.success(`HSBC SMS OTP to ••151: ${nextOtp}`, { duration: 8000 });
                          }}
                          className="text-[#DB0011] font-bold hover:underline cursor-pointer"
                        >
                          Resend OTP Code
                        </button>
                      )}
                    </span>
                    <button
                      type="button"
                      onClick={() => setForgotStep('IDENTITY')}
                      className="text-gray-400 hover:text-gray-700"
                    >
                      Edit Mobile
                    </button>
                  </div>

                  <div className="pt-2">
                    <button
                      type="submit"
                      className="w-full py-3 bg-[#DB0011] hover:bg-[#B0000D] active:scale-[0.99] text-white text-xs font-bold rounded-[2px] transition-colors flex items-center justify-center gap-2 cursor-pointer"
                    >
                      <span>Verify Code</span>
                      <CheckCircle2 className="w-4 h-4" />
                    </button>
                  </div>
                </form>
              )}

              {/* Step 3: Choose New PIN */}
              {forgotStep === 'NEW_PIN' && (
                <form onSubmit={handleSaveNewPin} className="p-6 space-y-4">
                  <div>
                    <h3 className="text-base font-bold text-[#1f1f1f]">
                      Create New 6-Digit PIN
                    </h3>
                    <p className="text-xs text-gray-500 mt-1">
                      Choose a confidential 6-digit number to secure your mobile internet banking.
                    </p>
                  </div>

                  <div>
                    <div className="flex items-center justify-between mb-1">
                      <label className="text-[11px] font-bold uppercase tracking-wider text-gray-600">
                        New 6-Digit PIN
                      </label>
                      <button
                        type="button"
                        onClick={() => setShowNewPinText(!showNewPinText)}
                        className="text-[11px] text-gray-500 hover:text-gray-800 flex items-center gap-1"
                      >
                        {showNewPinText ? <EyeOff className="w-3 h-3" /> : <Eye className="w-3 h-3" />}
                        <span>{showNewPinText ? 'Hide' : 'Show'}</span>
                      </button>
                    </div>
                    <input
                      type={showNewPinText ? 'text' : 'password'}
                      maxLength={6}
                      required
                      value={newPin}
                      onChange={e => setNewPin(e.target.value.replace(/\D/g, ''))}
                      placeholder="••••••"
                      className="w-full px-4 py-2.5 tracking-widest text-sm font-mono font-bold bg-gray-50 border border-gray-200 rounded-lg text-[#222222] focus:outline-none focus:ring-2 focus:ring-[#DB0011]"
                    />
                  </div>

                  <div>
                    <label className="block text-[11px] font-bold uppercase tracking-wider text-gray-600 mb-1">
                      Confirm New 6-Digit PIN
                    </label>
                    <input
                      type={showNewPinText ? 'text' : 'password'}
                      maxLength={6}
                      required
                      value={confirmNewPin}
                      onChange={e => setConfirmNewPin(e.target.value.replace(/\D/g, ''))}
                      placeholder="••••••"
                      className="w-full px-4 py-2.5 tracking-widest text-sm font-mono font-bold bg-gray-50 border border-gray-200 rounded-lg text-[#222222] focus:outline-none focus:ring-2 focus:ring-[#DB0011]"
                    />
                  </div>

                  <div className="p-3 bg-gray-50 rounded-xl text-[11px] text-gray-600 space-y-1">
                    <div className="font-bold text-gray-700">Security Criteria:</div>
                    <div>• Exactly 6 numerical digits</div>
                    <div>• Avoid repetitive numbers (e.g. 111111)</div>
                    <div>• Avoid sequential patterns (e.g. 123456)</div>
                  </div>

                  <div className="pt-2">
                    <button
                      type="submit"
                      className="w-full py-3 bg-[#DB0011] hover:bg-[#B0000D] active:scale-[0.99] text-white text-xs font-bold rounded-[2px] transition-colors flex items-center justify-center gap-2 cursor-pointer"
                    >
                      <span>Reset PIN & Log On</span>
                      <ShieldCheck className="w-4 h-4" />
                    </button>
                  </div>
                </form>
              )}
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* ========================================================= */}
      {/* 2. GENERATE A SECURITY CODE (DIGITAL SECURE KEY) MODAL   */}
      {/* ========================================================= */}
      <AnimatePresence>
        {showSecurityCodeModal && (
          <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="w-full max-w-sm bg-white rounded-2xl shadow-2xl overflow-hidden border border-gray-100 text-center p-6"
            >
              <div className="flex justify-between items-center mb-4">
                <span className="text-[11px] font-bold text-gray-400 uppercase tracking-wider">
                  Digital Secure Key
                </span>
                <button
                  type="button"
                  onClick={() => setShowSecurityCodeModal(false)}
                  className="p-1 rounded-full text-gray-400 hover:text-gray-700"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <div className="w-14 h-14 mx-auto mb-3 rounded-full bg-red-50 text-[#DB0011] flex items-center justify-center">
                <ShieldCheck className="w-7 h-7" />
              </div>

              <h3 className="text-base font-bold text-[#1f1f1f]">
                HSBC Security Code
              </h3>
              <p className="text-xs text-gray-500 mt-1 max-w-xs mx-auto">
                Use this single-use authentication token to authorize phone banking or desktop Internet Banking logon.
              </p>

              {/* Rolling Code Display */}
              <div className="my-6 p-4 bg-gray-50 rounded-xl border border-gray-200 flex flex-col items-center justify-center">
                <span className="text-3xl font-extrabold tracking-[0.25em] font-mono text-[#1f1f1f]">
                  {securityCode}
                </span>

                <div className="w-full mt-3 flex items-center gap-2 text-[11px] text-gray-500 font-mono">
                  <div className="flex-1 bg-gray-200 h-1.5 rounded-full overflow-hidden">
                    <div
                      className="bg-[#DB0011] h-full transition-all duration-1000 ease-linear"
                      style={{ width: `${(securityTimer / 30) * 100}%` }}
                    />
                  </div>
                  <span>{securityTimer}s</span>
                </div>
              </div>

              <div className="space-y-2">
                <button
                  type="button"
                  onClick={() => {
                    navigator.clipboard.writeText(securityCode.replace(/\s+/g, ''));
                    toast.success('Security code copied to clipboard');
                  }}
                  className="w-full py-2.5 bg-[#F5F6F8] hover:bg-[#EBECEF] active:scale-[0.98] text-[#1f1f1f] text-xs font-bold rounded-full transition-all flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <Copy className="w-3.5 h-3.5" />
                  <span>Copy Code</span>
                </button>

                <button
                  type="button"
                  onClick={() => setShowSecurityCodeModal(false)}
                  className="w-full py-2 text-xs font-semibold text-gray-500 hover:text-gray-800 transition-colors"
                >
                  Done
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* ========================================================= */}
      {/* 3. FACE ID SETUP & BIOMETRIC UNLOCK MODAL                 */}
      {/* ========================================================= */}
      <AnimatePresence>
        {showBiometricsModal && (
          <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="w-full max-w-xs bg-white rounded-2xl p-6 text-center shadow-2xl border border-gray-100 flex flex-col items-center relative"
            >
              {faceIdStep !== 'SCANNING' && (
                <button
                  type="button"
                  onClick={() => setShowBiometricsModal(false)}
                  aria-label="Close Face ID dialog"
                  className="absolute top-3.5 right-3.5 p-1.5 rounded-full text-gray-400 hover:text-gray-700 hover:bg-gray-100 cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              )}

              {faceIdStep === 'NOT_SETUP' && (
                <>
                  <div className="w-14 h-14 mb-3 rounded-2xl bg-red-50 border border-red-200 text-[#DB0011] flex items-center justify-center">
                    <ScanFace className="w-7 h-7" />
                  </div>

                  <h4 className="text-base font-bold text-[#1f1f1f]">
                    Face ID Not Set Up
                  </h4>
                  <p className="text-xs text-gray-600 mt-2 leading-relaxed">
                    Enroll Face ID with your 6-digit security PIN for instant biometric logon on this device.
                  </p>

                  <div className="mt-5 w-full space-y-2.5">
                    <button
                      type="button"
                      onClick={() => setFaceIdStep('ENROLL_PIN')}
                      className="w-full min-h-[42px] bg-[#DB0011] hover:bg-[#B0000D] active:scale-[0.99] text-white text-xs font-bold rounded-[2px] transition-colors cursor-pointer"
                    >
                      Set Up Face ID
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setShowBiometricsModal(false);
                        setTimeout(() => inputRef.current?.focus(), 60);
                      }}
                      className="w-full min-h-[42px] bg-white hover:bg-gray-50 active:scale-[0.99] border border-[#333333] text-[#1f1f1f] text-xs font-semibold rounded-[2px] transition-colors cursor-pointer"
                    >
                      Enter 6-Digit PIN
                    </button>
                    {onSwitchToPasswordLogin && (
                      <button
                        type="button"
                        onClick={() => {
                          setShowBiometricsModal(false);
                          onSwitchToPasswordLogin();
                        }}
                        className="w-full py-2 text-xs font-medium text-gray-500 hover:text-[#1f1f1f] cursor-pointer"
                      >
                        Enter Password Instead
                      </button>
                    )}
                  </div>
                </>
              )}

              {faceIdStep === 'ENROLL_PIN' && (
                <form onSubmit={handleEnrollFaceIdSubmit} className="w-full space-y-3.5">
                  <div className="w-12 h-12 mx-auto rounded-2xl bg-[#F5F6F8] text-[#DB0011] flex items-center justify-center">
                    <ScanFace className="w-6 h-6" />
                  </div>
                  <div>
                    <h4 className="text-base font-bold text-[#1f1f1f]">Set Up Face ID</h4>
                    <p className="text-xs text-gray-500 mt-1">
                      Verify your 6-digit PIN to bind Face ID to this device.
                    </p>
                  </div>
                  <SecurePinBoxes
                    value={faceIdEnrollPin}
                    hasError={!!faceIdEnrollError}
                    autoFocus
                    ariaLabel="Enter 6-digit PIN to enroll Face ID"
                    onChange={setFaceIdEnrollPin}
                  />
                  {faceIdEnrollError && (
                    <p className="text-[11px] font-medium text-[#DB0011]">{faceIdEnrollError}</p>
                  )}
                  <button
                    type="submit"
                    className="w-full min-h-[42px] bg-[#DB0011] hover:bg-[#B0000D] active:scale-[0.99] text-white text-xs font-bold rounded-[2px] transition-colors cursor-pointer"
                  >
                    Verify &amp; Enable Face ID
                  </button>
                </form>
              )}

              {faceIdStep === 'SCANNING' && (
                <div className="py-4 flex flex-col items-center space-y-3">
                  <div className="w-16 h-16 rounded-full bg-red-50 border-2 border-[#DB0011] text-[#DB0011] flex items-center justify-center">
                    <ScanFace className="w-8 h-8" />
                  </div>
                  <div className="text-sm font-bold text-[#1f1f1f]">Face ID</div>
                  <p className="text-xs text-gray-500">Verifying biometric identity...</p>
                </div>
              )}
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* ========================================================= */}
      {/* 4. PIN SECURITY GUIDANCE MODAL                           */}
      {/* ========================================================= */}
      <AnimatePresence>
        {showHelpModal && (
          <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="w-full max-w-sm bg-white rounded-2xl shadow-2xl p-6 border border-gray-100"
            >
              <div className="flex justify-between items-center mb-3">
                <h3 className="text-sm font-bold text-[#1f1f1f] flex items-center gap-1.5">
                  <ShieldCheck className="w-4 h-4 text-[#DB0011]" />
                  <span>PIN Protection Guidance</span>
                </h3>
                <button
                  type="button"
                  onClick={() => setShowHelpModal(false)}
                  className="text-gray-400 hover:text-gray-700"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <div className="text-xs text-gray-600 space-y-2.5 leading-relaxed">
                <p>
                  • Your 6-digit PIN is uniquely bound to your registered handset for fast, protected banking access.
                </p>
                <p>
                  • HSBC India will <strong>never</strong> ask you to reveal your 6-digit PIN, card ATM PIN, or One-Time Passwords via SMS, phone call, or email.
                </p>
                <p>
                  • If you forget your PIN, tap <strong>Forgot your PIN?</strong> to securely verify your identity via SMS OTP and establish a new code.
                </p>
              </div>

              <div className="mt-5">
                <button
                  type="button"
                  onClick={() => setShowHelpModal(false)}
                  className="w-full py-2.5 bg-[#1f1f1f] hover:bg-black active:scale-[0.98] text-white text-xs font-bold rounded-full transition-all cursor-pointer"
                >
                  Understood
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
};
