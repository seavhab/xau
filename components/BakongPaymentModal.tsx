
import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { X, CheckCircle, Clock, Smartphone, Globe } from 'lucide-react';

interface BakongPaymentModalProps {
    isOpen: boolean;
    onClose: () => void;
    qrData: {
        qrImage: string;
        qrString: string;
        externalId: string;
        amount: number;
        currency: string;
        message: string;
    } | null;
    onSuccess: () => void;
}

const BakongPaymentModal: React.FC<BakongPaymentModalProps> = ({ isOpen, onClose, qrData, onSuccess }) => {
    const [status, setStatus] = useState<'PENDING' | 'SUCCESS' | 'EXPIRED'>('PENDING');
    const [timeLeft, setTimeLeft] = useState(300); // 5 minutes

    useEffect(() => {
        if (!isOpen || !qrData) return;

        // Reset status
        setStatus('PENDING');
        setTimeLeft(300);

        // Polling for payment status
        const pollInterval = setInterval(async () => {
            try {
                const response = await fetch(`/api/bakong/check-status/${qrData.externalId}`);
                const result = await response.json();
                if (result.status === 'SUCCESS') {
                    setStatus('SUCCESS');
                    clearInterval(pollInterval);
                    setTimeout(() => {
                        onSuccess();
                        onClose();
                    }, 2000);
                }
            } catch (e) {
                console.error("Status check failed", e);
            }
        }, 5000);

        // Countdown timer
        const timerInterval = setInterval(() => {
            setTimeLeft(prev => {
                if (prev <= 1) {
                    setStatus('EXPIRED');
                    clearInterval(timerInterval);
                    clearInterval(pollInterval);
                    return 0;
                }
                return prev - 1;
            });
        }, 1000);

        return () => {
            clearInterval(pollInterval);
            clearInterval(timerInterval);
        };
    }, [isOpen, qrData, onSuccess, onClose]);

    if (!isOpen || !qrData) return null;

    const formatTime = (seconds: number) => {
        const mins = Math.floor(seconds / 60);
        const secs = seconds % 60;
        return `${mins}:${secs.toString().padStart(2, '0')}`;
    };

    return (
        <AnimatePresence>
            <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
                <motion.div 
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    onClick={onClose}
                    className="absolute inset-0 bg-slate-950/80 backdrop-blur-sm"
                />
                
                <motion.div
                    initial={{ scale: 0.9, opacity: 0, y: 20 }}
                    animate={{ scale: 1, opacity: 1, y: 0 }}
                    exit={{ scale: 0.9, opacity: 0, y: 20 }}
                    className="relative w-full max-w-md bg-slate-900 border border-slate-800 rounded-3xl shadow-2xl overflow-hidden"
                >
                    {/* Header */}
                    <div className="p-6 border-b border-slate-800 flex items-center justify-between">
                        <div className="flex items-center gap-3">
                            <div className="w-10 h-10 bg-red-600 rounded-xl flex items-center justify-center shadow-lg">
                                <span className="text-white font-black text-xs">KHQR</span>
                            </div>
                            <div>
                                <h3 className="text-white font-bold">Bakong Payment</h3>
                                <p className="text-slate-500 text-[10px] uppercase tracking-widest font-bold">Scan to Pay</p>
                            </div>
                        </div>
                        <button onClick={onClose} className="p-2 text-slate-500 hover:text-white transition-colors">
                            <X size={20} />
                        </button>
                    </div>

                    {/* Content */}
                    <div className="p-8 flex flex-col items-center text-center">
                        {status === 'PENDING' && (
                            <>
                                <div className="mb-6 relative">
                                    <div className="absolute -inset-4 bg-red-600/10 blur-2xl rounded-full animate-pulse"></div>
                                    <div className="relative bg-white p-4 rounded-2xl shadow-2xl">
                                        <img src={qrData.qrImage} alt="Bakong KHQR" className="w-48 h-48" />
                                    </div>
                                </div>

                                <div className="space-y-2 mb-8">
                                    <div className="text-3xl font-black text-white">${qrData.amount.toFixed(2)}</div>
                                    <div className="text-slate-400 text-xs px-4">{qrData.message}</div>
                                </div>

                                <div className="grid grid-cols-3 gap-4 w-full mb-8">
                                    <div className="flex flex-col items-center gap-1">
                                        <div className="w-8 h-8 rounded-full bg-slate-800 flex items-center justify-center text-slate-400">
                                            <Smartphone size={14} />
                                        </div>
                                        <span className="text-[8px] text-slate-500 font-bold uppercase">Cambodia</span>
                                    </div>
                                    <div className="flex flex-col items-center gap-1">
                                        <div className="w-8 h-8 rounded-full bg-slate-800 flex items-center justify-center text-slate-400">
                                            <Globe size={14} />
                                        </div>
                                        <span className="text-[8px] text-slate-500 font-bold uppercase">Thailand</span>
                                    </div>
                                    <div className="flex flex-col items-center gap-1">
                                        <div className="w-8 h-8 rounded-full bg-slate-800 flex items-center justify-center text-slate-400">
                                            <Globe size={14} />
                                        </div>
                                        <span className="text-[8px] text-slate-500 font-bold uppercase">Laos</span>
                                    </div>
                                </div>

                                <div className="flex items-center gap-2 text-xs font-mono text-slate-500 bg-slate-950 px-4 py-2 rounded-full border border-slate-800">
                                    <Clock size={14} className="text-yellow-500" />
                                    Expires in: <span className="text-white font-bold">{formatTime(timeLeft)}</span>
                                </div>
                            </>
                        )}

                        {status === 'SUCCESS' && (
                            <motion.div 
                                initial={{ scale: 0.5, opacity: 0 }}
                                animate={{ scale: 1, opacity: 1 }}
                                className="py-12 flex flex-col items-center"
                            >
                                <div className="w-20 h-20 bg-emerald-500/20 rounded-full flex items-center justify-center text-emerald-500 mb-6">
                                    <CheckCircle size={48} />
                                </div>
                                <h3 className="text-2xl font-black text-white mb-2">Payment Received!</h3>
                                <p className="text-slate-400 text-sm">Your subscription is being activated...</p>
                            </motion.div>
                        )}

                        {status === 'EXPIRED' && (
                            <div className="py-12 flex flex-col items-center">
                                <div className="w-20 h-20 bg-red-500/20 rounded-full flex items-center justify-center text-red-500 mb-6">
                                    <X size={48} />
                                </div>
                                <h3 className="text-2xl font-black text-white mb-2">QR Expired</h3>
                                <p className="text-slate-400 text-sm mb-6">The payment window has closed.</p>
                                <button 
                                    onClick={onClose}
                                    className="px-8 py-3 bg-slate-800 hover:bg-slate-700 text-white rounded-xl font-bold transition-all"
                                >
                                    Try Again
                                </button>
                            </div>
                        )}
                    </div>

                    {/* Footer */}
                    <div className="p-6 bg-slate-950/50 border-t border-slate-800 flex items-center justify-center gap-4">
                        <img src="https://bakong.nbc.org.kh/images/logo.svg" alt="Bakong" className="h-4 opacity-50 grayscale" />
                        <div className="h-4 w-px bg-slate-800"></div>
                        <span className="text-[8px] text-slate-600 font-bold uppercase tracking-widest">Secure KHQR Intercept</span>
                    </div>
                </motion.div>
            </div>
        </AnimatePresence>
    );
};

export default BakongPaymentModal;
