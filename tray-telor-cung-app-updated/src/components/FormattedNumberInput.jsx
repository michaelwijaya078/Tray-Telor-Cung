import React, { useRef } from 'react';
import { addThousandDots } from '../utils/formatters';

function formatForDisplay(rawValue, allowDecimal = false, allowNegative = false) {
  if (rawValue === '' || rawValue === null || rawValue === undefined) return '';
  let str = String(rawValue).trim();
  if (str === '') return '';
  if (allowNegative && str === '-') return '-';

  let isNeg = false;
  if (allowNegative && str.startsWith('-')) {
    isNeg = true;
    str = str.slice(1);
  }

  if (allowDecimal) {
    const parts = str.split('.');
    const intDigits = (parts[0] || '').replace(/\D/g, '');
    const formattedInt = intDigits ? addThousandDots(intDigits) : parts.length > 1 ? '0' : '';
    if (parts.length > 1) {
      const decDigits = (parts[1] || '').replace(/\D/g, '');
      return `${isNeg ? '-' : ''}${formattedInt},${decDigits}`;
    }
    return `${isNeg ? '-' : ''}${formattedInt}`;
  }

  const digits = str.replace(/\D/g, '');
  if (!digits) return isNeg ? '-' : '';
  return `${isNeg ? '-' : ''}${addThousandDots(digits)}`;
}

function parseUserInput(inputText, allowDecimal = false, allowNegative = false) {
  let str = inputText.replace(/\./g, ''); // hapus semua titik ribuan
  let isNeg = false;
  if (allowNegative && str.startsWith('-')) {
    isNeg = true;
  }
  str = str.replace(/-/g, '');

  if (allowDecimal) {
    // Ubah koma desimal Indonesia menjadi titik standar JS
    const commaIdx = str.indexOf(',');
    if (commaIdx !== -1) {
      const intPart = str.slice(0, commaIdx).replace(/\D/g, '');
      const decPart = str.slice(commaIdx + 1).replace(/\D/g, '');
      if (!intPart && !decPart) return isNeg ? '-' : '';
      return `${isNeg ? '-' : ''}${intPart || '0'}.${decPart}`;
    }
  }

  const digits = str.replace(/\D/g, '');
  if (!digits) return isNeg ? '-' : '';
  return `${isNeg ? '-' : ''}${digits}`;
}

export default function FormattedNumberInput({
  value,
  onChange,
  allowDecimal = false,
  allowNegative = false,
  placeholder = '',
  required = false,
  className = '',
}) {
  const inputRef = useRef(null);
  const displayValue = formatForDisplay(value, allowDecimal, allowNegative);

  const handleChange = (e) => {
    const el = e.target;
    const rawTyped = el.value;
    const cursorPos = el.selectionStart ?? rawTyped.length;

    // Hitung jumlah karakter signifikan (angka, koma desimal, tanda minus) sebelum kursor
    const beforeCursor = rawTyped.slice(0, cursorPos);
    const sigCharsBefore = beforeCursor.replace(/[^0-9,-]/g, '').length;

    const cleanValue = parseUserInput(rawTyped, allowDecimal, allowNegative);
    const nextFormatted = formatForDisplay(cleanValue, allowDecimal, allowNegative);

    onChange(cleanValue);

    requestAnimationFrame(() => {
      if (!inputRef.current) return;
      if (sigCharsBefore === 0) {
        inputRef.current.setSelectionRange(0, 0);
        return;
      }
      let seen = 0;
      let newPos = nextFormatted.length;
      for (let i = 0; i < nextFormatted.length; i++) {
        if (/[0-9,-]/.test(nextFormatted[i])) {
          seen++;
        }
        if (seen === sigCharsBefore) {
          newPos = i + 1;
          break;
        }
      }
      inputRef.current.setSelectionRange(newPos, newPos);
    });
  };

  return (
    <input
      ref={inputRef}
      type="text"
      inputMode={allowDecimal ? 'decimal' : 'numeric'}
      required={required}
      value={displayValue}
      onChange={handleChange}
      placeholder={placeholder}
      className={className}
    />
  );
}
