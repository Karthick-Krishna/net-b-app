import React, { useRef, useState } from 'react';

interface SecurePinBoxesProps {
  id?: string;
  value: string;
  onChange?: (val: string) => void;
  onEnter?: () => void;
  length?: number;
  hasError?: boolean;
  disabled?: boolean;
  autoFocus?: boolean;
  /** Disable mobile virtual keyboard when an on-screen HSBC keypad is active to avoid focus/keyboard blink. */
  allowSoftKeyboard?: boolean;
  ariaLabel?: string;
  className?: string;
}

/**
 * Non-blinking 6-slot masked HSBC PIN/MPIN entry field.
 * Uses transparent caret & steady slot indicators so neither cursor nor boxes flicker during entry.
 */
export const SecurePinBoxes: React.FC<SecurePinBoxesProps> = ({
  id,
  value,
  onChange,
  onEnter,
  length = 6,
  hasError = false,
  disabled = false,
  autoFocus = false,
  allowSoftKeyboard = true,
  ariaLabel = 'Enter 6-digit security PIN',
  className = '',
}) => {
  const inputRef = useRef<HTMLInputElement>(null);
  const [isFocused, setIsFocused] = useState(false);

  const handleContainerClick = () => {
    if (disabled || !allowSoftKeyboard) return;
    inputRef.current?.focus();
  };

  return (
    <div
      onClick={handleContainerClick}
      className={`relative grid grid-cols-6 gap-2 sm:gap-2.5 select-none ${
        allowSoftKeyboard && !disabled ? 'cursor-text' : 'cursor-default'
      } ${className}`}
    >
      {allowSoftKeyboard && onChange && (
        <input
          ref={inputRef}
          id={id}
          type="password"
          inputMode="numeric"
          pattern="[0-9]*"
          autoComplete="off"
          autoCorrect="off"
          autoCapitalize="off"
          spellCheck={false}
          maxLength={length}
          autoFocus={autoFocus}
          disabled={disabled}
          aria-label={ariaLabel}
          value={value}
          onFocus={() => setIsFocused(true)}
          onBlur={() => setIsFocused(false)}
          onChange={e => {
            if (disabled) return;
            const digits = e.target.value.replace(/\D/g, '').slice(0, length);
            onChange(digits);
          }}
          onKeyDown={e => {
            if (e.key === 'Enter' && onEnter) {
              e.preventDefault();
              onEnter();
            }
          }}
          className="absolute inset-0 w-full h-full opacity-0 caret-transparent text-transparent selection:bg-transparent focus:outline-none z-10 cursor-text"
        />
      )}

      {Array.from({ length }).map((_, idx) => {
        const isFilled = idx < value.length;
        const isCurrentSlot = idx === value.length && (isFocused || !allowSoftKeyboard);

        let slotStyle = 'border-[#B4B9C2] bg-white';
        if (hasError) {
          slotStyle = 'border-[#D92D20] bg-red-50/40';
        } else if (isFilled) {
          slotStyle = 'border-[#1f1f1f] bg-[#F8F9FA]';
        } else if (isCurrentSlot) {
          slotStyle = 'border-[#333333] border-b-2 border-b-[#DB0011] bg-white';
        }

        return (
          <div
            key={idx}
            aria-hidden="true"
            className={`h-11 sm:h-12 rounded-[2px] border flex items-center justify-center transition-colors duration-75 ${slotStyle}`}
          >
            {isFilled && (
              <span className="w-2.5 h-2.5 rounded-full bg-[#1f1f1f] block" />
            )}
          </div>
        );
      })}
    </div>
  );
};
