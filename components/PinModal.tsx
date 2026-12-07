'use client';

import React, { useState } from 'react';
import { Lock, X, Delete, CheckCircle2 } from 'lucide-react';
import { useAppStore } from '@/store/useAppStore';

interface PinModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
  title?: string;
}

export default function PinModal({
  isOpen,
  onClose,
  onSuccess,
  title = 'Masukkan PIN Keamanan'
}: PinModalProps) {
  const { userPin, setUserPin } = useAppStore();
  const [inputPin, setInputPin] = useState('');
  const [confirmPin, setConfirmPin] = useState('');
  const [step, setStep] = useState<'ENTER' | 'CREATE' | 'CONFIRM'>(
    userPin ? 'ENTER' : 'CREATE'
  );
  const [error, setError] = useState('');

  if (!isOpen) return null;

  const activeValue = step === 'CONFIRM' ? confirmPin : inputPin;

  const handleDigit = (digit: string) => {
    setError('');
    if (activeValue.length >= 6) return;
    const nextVal = activeValue + digit;

    if (step === 'CONFIRM') {
      setConfirmPin(nextVal);
      if (nextVal.length === 6) {
        if (nextVal === inputPin) {
          setUserPin(nextVal);
          setInputPin('');
          setConfirmPin('');
          onSuccess();
          onClose();
        } else {
          setError('PIN konfirmasi tidak cocok. Ulangi.');
          setConfirmPin('');
        }
      }
    } else {
      setInputPin(nextVal);
      if (nextVal.length === 6) {
        if (step === 'CREATE') {
          setStep('CONFIRM');
        } else {
          if (nextVal === userPin) {
            setInputPin('');
            onSuccess();
            onClose();
          } else {
            setError('PIN salah. Silakan coba lagi.');
            setInputPin('');
          }
        }
      }
    }
  };

  const handleDelete = () => {
    setError('');
    if (step === 'CONFIRM') {
      setConfirmPin((prev) => prev.slice(0, -1));
    } else {
      setInputPin((prev) => prev.slice(0, -1));
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/80 backdrop-blur-sm">
      <div className="w-full max-w-md rounded-t-3xl bg-[#12161C] border-t border-gray-800 p-6 pb-8">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2 text-blue-400">
            <Lock className="w-5 h-5" />
            <span className="font-semibold text-sm text-white">
              {step === 'CREATE'
                ? 'Buat PIN 6-Digit Baru'
                : step === 'CONFIRM'
                ? 'Konfirmasi PIN Baru'
                : title}
            </span>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-full bg-gray-800/80 text-gray-400 hover:text-white"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <p className="text-xs text-gray-400 text-center mb-5">
          {step === 'CREATE'
            ? 'Atur 6 digit PIN untuk mengamankan Withdraw, Transfer, dan Export Private Key.'
            : step === 'CONFIRM'
            ? 'Masukkan kembali 6 digit PIN yang baru saja dibuat.'
            : 'Verifikasi 6 digit PIN Multi Trading kamu untuk melanjutkan.'}
        </p>

        <div className="flex justify-center gap-3 mb-4">
          {[0, 1, 2, 3, 4, 5].map((idx) => (
            <div
              key={idx}
              className={`w-3.5 h-3.5 rounded-full transition-all ${
                idx < activeValue.length
                  ? 'bg-blue-500 scale-110 shadow-[0_0_8px_#3B82F6]'
                  : 'bg-gray-700'
              }`}
            />
          ))}
        </div>

        {error && (
          <p className="text-xs text-red-400 text-center mb-3">{error}</p>
        )}

        <div className="grid grid-cols-3 gap-3 mt-4">
          {['1', '2', '3', '4', '5', '6', '7', '8', '9'].map((num) => (
            <button
              key={num}
              onClick={() => handleDigit(num)}
              className="h-14 rounded-2xl bg-[#1A2029] hover:bg-gray-800 active:scale-95 text-xl font-bold text-white transition"
            >
              {num}
            </button>
          ))}
          <div className="h-14 flex items-center justify-center text-gray-600">
            <CheckCircle2 className="w-5 h-5" />
          </div>
          <button
            onClick={() => handleDigit('0')}
            className="h-14 rounded-2xl bg-[#1A2029] hover:bg-gray-800 active:scale-95 text-xl font-bold text-white transition"
          >
            0
          </button>
          <button
            onClick={handleDelete}
            className="h-14 rounded-2xl bg-[#1A2029] hover:bg-gray-800 active:scale-95 flex items-center justify-center text-gray-300 transition"
          >
            <Delete className="w-6 h-6" />
          </button>
        </div>
      </div>
    </div>
  );
}

