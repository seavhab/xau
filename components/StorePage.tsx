
import React, { useState, useEffect } from 'react';
import { UserProfile, Product } from '../types';
import { storeService } from '../services/storeService';
import { loadStripe } from '@stripe/stripe-js';
import BakongPaymentModal from './BakongPaymentModal';
import { CreditCard, QrCode } from 'lucide-react';

interface StorePageProps {
  currentUser: UserProfile | null;
  onReqLogin: () => void;
}

const StorePage: React.FC<StorePageProps> = ({ currentUser, onReqLogin }) => {
  const [products] = useState<Product[]>(storeService.getProducts());
  const [processingId, setProcessingId] = useState<string | null>(null);
  const [message, setMessage] = useState<{ type: 'success' | 'error', text: string } | null>(null);
  const [showBakongModal, setShowBakongModal] = useState(false);
  const [bakongQrData, setBakongQrData] = useState<any>(null);
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
  const [showMethodSelector, setShowMethodSelector] = useState(false);

  useEffect(() => {
    const query = new URLSearchParams(window.location.search);
    if (query.get('success')) {
      setMessage({ type: 'success', text: 'Order placed! You will receive an email confirmation.' });
      // In a real app, we would verify the session_id on the server
    }
    if (query.get('canceled')) {
      setMessage({ type: 'error', text: 'Order canceled -- continue to shop around and checkout when you\'re ready.' });
    }
  }, []);

  const handleBuy = async (product: Product) => {
      if (!currentUser) return onReqLogin();
      setSelectedProduct(product);
      setShowMethodSelector(true);
  };

  const processStripePayment = async (product: Product) => {
      if (!currentUser) return;
      setShowMethodSelector(false);
      setProcessingId(product.id);
      try {
          const response = await fetch('/api/create-checkout-session', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({
                  productId: product.id,
                  productName: product.name,
                  amount: product.price,
                  userId: currentUser.id
              })
          });

          const session = await response.json();
          if (session.error) throw new Error(session.error);

          if (session.url) {
              window.location.href = session.url;
          }
      } catch (e: any) {
          console.error("Payment Error:", e);
          setMessage({ type: 'error', text: `Payment failed: ${e.message}` });
      } finally {
          setProcessingId(null);
      }
  };

  const processBakongPayment = async (product: Product) => {
      if (!currentUser) return;
      setShowMethodSelector(false);
      setProcessingId(product.id);
      try {
          const response = await fetch('/api/bakong/create-qr', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({
                  productId: product.id,
                  productName: product.name,
                  amount: product.price,
                  userId: currentUser.id
              })
          });
          const data = await response.json();
          if (data.error) throw new Error(data.error);
          setBakongQrData(data);
          setShowBakongModal(true);
      } catch (e: any) {
          console.error("Bakong Error:", e);
          setMessage({ type: 'error', text: `Bakong failed: ${e.message}` });
      } finally {
          setProcessingId(null);
      }
  };

  const hasPurchased = (productId: string) => {
      return currentUser?.purchases?.includes(productId);
  };

  return (
    <div className="space-y-8 animate-fade-in pb-12">
        {/* Hero Section */}
        <div className="relative rounded-3xl overflow-hidden bg-slate-800 border border-slate-700 shadow-2xl h-[300px] flex items-center justify-center text-center">
             <div className="absolute inset-0 bg-[url('https://images.unsplash.com/photo-1611974765270-ca1258634369?q=80&w=2064&auto=format&fit=crop')] bg-cover bg-center opacity-20"></div>
             <div className="absolute inset-0 bg-gradient-to-t from-slate-900 via-slate-900/50 to-transparent"></div>
             
             <div className="relative z-10 p-6 max-w-2xl">
                 <h2 className="text-4xl md:text-5xl font-black text-white mb-4 tracking-tight">
                     Premium <span className="text-yellow-500">Subscriptions</span>
                 </h2>
                 <p className="text-slate-300 text-lg mb-8">
                     Institutional-grade signals, automated trading bots, and advanced intelligence nodes.
                 </p>
                 <div className="flex justify-center gap-4">
                     <span className="flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-yellow-500 bg-yellow-500/10 px-3 py-1 rounded-full border border-yellow-500/30 animate-pulse">
                         <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>
                         Launch Imminent
                     </span>
                     <span className="flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-blue-400 bg-blue-500/10 px-3 py-1 rounded-full border border-blue-500/30">
                         <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" /></svg>
                         Sentinel Node v1.6
                     </span>
                 </div>
             </div>
        </div>

        {message && (
            <div className={`p-4 rounded-xl border ${message.type === 'success' ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-400' : 'bg-red-500/10 border-red-500/30 text-red-400'} flex items-center justify-between`}>
                <span className="text-sm font-medium">{message.text}</span>
                <button onClick={() => setMessage(null)} className="text-slate-400 hover:text-white">
                    <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" /></svg>
                </button>
            </div>
        )}

        {/* Products Grid */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            {products.map(product => {
                const purchased = hasPurchased(product.id);
                const isProcessing = processingId === product.id;
                const isPending = false; // Enabled for Bakong integration

                return (
                    <div key={product.id} className="bg-slate-800 rounded-2xl border border-slate-700 shadow-xl overflow-hidden hover:border-yellow-500/50 transition-all duration-300 flex flex-col group relative">
                        {product.badge && (
                            <div className="absolute top-4 right-4 bg-yellow-500 text-slate-900 text-[10px] font-black uppercase px-2 py-1 rounded shadow-lg z-20">
                                {product.badge}
                            </div>
                        )}
                        
                        <div className="h-48 overflow-hidden relative grayscale group-hover:grayscale-0 transition-all duration-500">
                            <img src={product.image} alt={product.name} className="w-full h-full object-cover transform group-hover:scale-110 transition-transform duration-700" />
                            <div className="absolute inset-0 bg-gradient-to-t from-slate-900 to-transparent opacity-80"></div>
                        </div>
                        
                        <div className="p-6 flex-grow flex flex-col">
                            <h3 className="text-xl font-bold text-white mb-2">{product.name}</h3>
                            <p className="text-slate-400 text-sm mb-6 flex-grow">{product.description}</p>
                            
                            <ul className="space-y-2 mb-6">
                                {product.features.map((feature, i) => (
                                    <li key={i} className="flex items-center gap-2 text-xs text-slate-300">
                                        <svg className="w-4 h-4 text-emerald-500 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                                        </svg>
                                        {feature}
                                    </li>
                                ))}
                            </ul>
                            
                            <div className="flex items-center justify-between mt-auto pt-6 border-t border-slate-700">
                                <div className="flex flex-col">
                                    <span className="text-2xl font-black text-white">${product.price}</span>
                                    <span className="text-[8px] text-slate-500 font-bold uppercase tracking-tighter">Billed in XAUNEWS</span>
                                </div>
                                
                                <button
                                    onClick={() => handleBuy(product)}
                                    disabled={isProcessing}
                                    className={`px-6 py-2 rounded-xl font-bold text-sm transition-all shadow-lg ${
                                        purchased 
                                        ? 'bg-emerald-600/20 text-emerald-400 border border-emerald-500/30 cursor-default'
                                        : isProcessing 
                                            ? 'bg-slate-700 text-slate-500 animate-pulse'
                                            : 'bg-yellow-500 text-slate-900 hover:scale-105 active:scale-95'
                                    }`}
                                >
                                    {purchased ? 'OWNED' : isProcessing ? 'PROCESSING...' : 'UPGRADE'}
                                </button>
                            </div>
                        </div>
                    </div>
                );
            })}
        </div>

        {/* Payment Method Selector Modal */}
        {showMethodSelector && selectedProduct && (
            <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
                <div className="absolute inset-0 bg-slate-950/80 backdrop-blur-sm" onClick={() => setShowMethodSelector(false)}></div>
                <div className="relative w-full max-w-sm bg-slate-900 border border-slate-800 rounded-3xl p-8 shadow-2xl">
                    <h3 className="text-xl font-black text-white mb-2 uppercase tracking-tight">Select Payment</h3>
                    <p className="text-slate-400 text-xs mb-8">Choose your preferred intercept method for <span className="text-white font-bold">{selectedProduct.name}</span></p>
                    
                    <div className="space-y-4">
                        <button 
                            onClick={() => processBakongPayment(selectedProduct)}
                            className="w-full p-4 bg-slate-800 border border-slate-700 rounded-2xl flex items-center gap-4 hover:border-red-500 transition-all group"
                        >
                            <div className="w-12 h-12 bg-red-600 rounded-xl flex items-center justify-center text-white shadow-lg group-hover:scale-110 transition-transform">
                                <QrCode size={24} />
                            </div>
                            <div className="text-left">
                                <div className="text-sm font-bold text-white">Bakong / KHQR</div>
                                <div className="text-[10px] text-slate-500 uppercase font-bold">Cambodia, Thailand, Lao</div>
                            </div>
                        </button>

                        <button 
                            onClick={() => processStripePayment(selectedProduct)}
                            className="w-full p-4 bg-slate-800 border border-slate-700 rounded-2xl flex items-center gap-4 hover:border-blue-500 transition-all group"
                        >
                            <div className="w-12 h-12 bg-blue-600 rounded-xl flex items-center justify-center text-white shadow-lg group-hover:scale-110 transition-transform">
                                <CreditCard size={24} />
                            </div>
                            <div className="text-left">
                                <div className="text-sm font-bold text-white">Credit / Debit Card</div>
                                <div className="text-[10px] text-slate-500 uppercase font-bold">Global Visa / Mastercard</div>
                            </div>
                        </button>
                    </div>

                    <button 
                        onClick={() => setShowMethodSelector(false)}
                        className="w-full mt-8 py-3 text-slate-500 hover:text-white text-xs font-bold uppercase tracking-widest transition-colors"
                    >
                        Cancel
                    </button>
                </div>
            </div>
        )}

        {/* Bakong Modal */}
        <BakongPaymentModal 
            isOpen={showBakongModal}
            onClose={() => setShowBakongModal(false)}
            qrData={bakongQrData}
            onSuccess={() => setMessage({ type: 'success', text: 'Bakong payment verified! Subscription activated.' })}
        />

        {/* Info Banner */}
        <div className="bg-blue-600/10 border border-blue-500/20 rounded-2xl p-6 flex items-start gap-4">
            <div className="p-2 bg-blue-500/20 rounded-lg text-blue-400 shrink-0">
                <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>
            </div>
            <div>
                <h4 className="text-white font-bold mb-1">Tokenomics Integration</h4>
                <p className="text-slate-400 text-xs leading-relaxed">
                    Once active, <span className="text-yellow-500 font-bold">20% of all Premium Subscription profits</span> are automatically redirected to the XAUNEWS liquidity pool and burned. This ensures a constant reduction in token supply as the platform scale increases.
                </p>
            </div>
        </div>
    </div>
  );
};

export default StorePage;
