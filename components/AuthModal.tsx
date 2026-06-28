
import React, { useState } from 'react';
import { socialService } from '../services/socialService';
import { UserProfile } from '../types';

interface AuthModalProps {
  onLogin: (user: UserProfile) => void;
  onClose: () => void;
}

type AuthView = 'login' | 'register' | 'verify' | 'forgot' | 'reset';

const AuthModal: React.FC<AuthModalProps> = ({ onLogin, onClose }) => {
  const [view, setView] = useState<AuthView>('login');
  
  // Form States
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [email, setEmail] = useState('');
  const [code, setCode] = useState('');
  const [newPassword, setNewPassword] = useState('');
  
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [simulatedCode, setSimulatedCode] = useState<string | null>(null);

  const resetForm = () => {
      setError(null);
      setSuccessMsg(null);
      setSimulatedCode(null);
      setLoading(false);
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
        await new Promise(r => setTimeout(r, 800)); // Simulate delay
        const user = await socialService.login(username, password);
        onLogin(user);
        onClose();
    } catch (err: any) {
        setError(err.message || "Login failed");
    } finally {
        setLoading(false);
    }
  };

  const handleRegister = async (e: React.FormEvent) => {
      e.preventDefault();
      setLoading(true);
      setError(null);
      setSimulatedCode(null);
      try {
          // Register returns the code for demo purposes
          const generatedCode = await socialService.register(username, email);
          setSimulatedCode(generatedCode);
          setSuccessMsg(`Verification code sent to ${email}`);
          setView('verify');
      } catch (err: any) {
          setError(err.message);
      } finally {
          setLoading(false);
      }
  };

  const handleVerify = async (e: React.FormEvent) => {
      e.preventDefault();
      setLoading(true);
      setError(null);
      try {
          const user = await socialService.verifyAndCreateUser(email, code);
          setSuccessMsg("Account verified!");
          setTimeout(() => {
            onLogin(user);
            onClose();
          }, 1000);
      } catch (err: any) {
          setError(err.message);
      } finally {
          setLoading(false);
      }
  };

  const handleForgotRequest = async (e: React.FormEvent) => {
      e.preventDefault();
      setLoading(true);
      setError(null);
      setSimulatedCode(null);
      try {
          const generatedCode = await socialService.requestPasswordReset(email);
          setSimulatedCode(generatedCode);
          setSuccessMsg("Reset code sent to your email.");
          setView('reset');
      } catch (err: any) {
          setError(err.message);
      } finally {
          setLoading(false);
      }
  };

  const handleResetPassword = async (e: React.FormEvent) => {
      e.preventDefault();
      setLoading(true);
      setError(null);
      try {
          await socialService.resetPassword(email, code, newPassword);
          setSuccessMsg("Password reset successfully. Please login.");
          setTimeout(() => {
              setView('login');
              // Clear sensitive fields
              setCode('');
              setNewPassword('');
              resetForm();
          }, 1500);
      } catch (err: any) {
          setError(err.message);
      } finally {
          setLoading(false);
      }
  };

  return (
    <div className="fixed inset-0 z-[70] flex items-center justify-center bg-black/80 backdrop-blur-sm p-4 animate-fade-in">
      <div className="bg-slate-800 border border-slate-700 rounded-2xl p-8 max-w-md w-full shadow-2xl relative overflow-hidden">
         {/* Background Decoration */}
         <div className="absolute top-0 right-0 w-32 h-32 bg-yellow-500/10 rounded-full blur-3xl -mr-16 -mt-16 pointer-events-none"></div>
         
         <div className="text-center mb-6 relative z-10">
            <div className="w-12 h-12 mx-auto bg-gradient-to-tr from-yellow-600 to-yellow-400 rounded-lg flex items-center justify-center shadow-lg shadow-yellow-500/20 mb-3">
                 <span className="text-xl font-black text-slate-900">X</span>
            </div>
            <h2 className="text-xl font-bold text-white">
                {view === 'login' && 'Welcome Back'}
                {view === 'register' && 'Join XAU.NEWS'}
                {view === 'verify' && 'Verify Email'}
                {view === 'forgot' && 'Reset Password'}
                {view === 'reset' && 'New Password'}
            </h2>
         </div>

         <div className="relative z-10">
            {error && (
                <div className="bg-red-500/20 border border-red-500/50 text-red-400 px-3 py-2 rounded-lg text-xs font-bold text-center mb-4">
                    {error}
                </div>
            )}
            {successMsg && (
                <div className="bg-emerald-500/20 border border-emerald-500/50 text-emerald-400 px-3 py-2 rounded-lg text-xs font-bold text-center mb-4">
                    {successMsg}
                </div>
            )}

            {/* Display Simulated Code for User Convenience */}
            {simulatedCode && (
                 <div className="mb-4 bg-slate-900 p-3 rounded-lg border border-slate-700 flex flex-col items-center justify-center animate-pulse">
                     <p className="text-[10px] text-slate-500 uppercase font-bold tracking-wider mb-1">Simulated Email Inbox</p>
                     <p className="text-slate-300 text-xs">Your verification code is:</p>
                     <p className="text-xl font-mono font-black text-yellow-500 mt-1 tracking-widest">{simulatedCode}</p>
                 </div>
            )}

            {/* LOGIN VIEW */}
            {view === 'login' && (
                <form onSubmit={handleLogin} className="space-y-3">
                    <input 
                        type="text" 
                        value={username}
                        onChange={(e) => setUsername(e.target.value)}
                        placeholder="Username"
                        className="w-full bg-slate-900 border border-slate-700 rounded-lg px-4 py-2.5 text-white focus:border-yellow-500 outline-none text-sm placeholder-slate-600"
                        autoFocus
                    />
                    <input 
                        type="password" 
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        placeholder="Password"
                        className="w-full bg-slate-900 border border-slate-700 rounded-lg px-4 py-2.5 text-white focus:border-yellow-500 outline-none text-sm placeholder-slate-600"
                    />
                    
                    <button 
                        type="submit" 
                        disabled={loading || !username}
                        className={`w-full py-2.5 rounded-lg font-bold text-sm text-slate-900 transition-all ${
                            loading 
                            ? 'bg-slate-600 cursor-not-allowed' 
                            : 'bg-yellow-500 hover:bg-yellow-400'
                        }`}
                    >
                        {loading ? 'Logging in...' : 'Log In'}
                    </button>
                    
                    <div className="flex justify-between mt-3 text-xs">
                         <button type="button" onClick={() => { resetForm(); setView('forgot'); }} className="text-slate-500 hover:text-slate-300">Forgot Password?</button>
                         <button type="button" onClick={() => { resetForm(); setView('register'); }} className="text-yellow-500 hover:text-yellow-400 font-bold">Create Account</button>
                    </div>
                </form>
            )}

            {/* REGISTER VIEW */}
            {view === 'register' && (
                <form onSubmit={handleRegister} className="space-y-3">
                    <input 
                        type="text" 
                        value={username}
                        onChange={(e) => setUsername(e.target.value)}
                        placeholder="Choose Username"
                        className="w-full bg-slate-900 border border-slate-700 rounded-lg px-4 py-2.5 text-white focus:border-yellow-500 outline-none text-sm placeholder-slate-600"
                    />
                    <input 
                        type="email" 
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        placeholder="Email Address"
                        className="w-full bg-slate-900 border border-slate-700 rounded-lg px-4 py-2.5 text-white focus:border-yellow-500 outline-none text-sm placeholder-slate-600"
                    />
                    
                    <button 
                        type="submit" 
                        disabled={loading || !username || !email}
                        className={`w-full py-2.5 rounded-lg font-bold text-sm text-slate-900 transition-all ${
                            loading 
                            ? 'bg-slate-600 cursor-not-allowed' 
                            : 'bg-yellow-500 hover:bg-yellow-400'
                        }`}
                    >
                        {loading ? 'Sending Code...' : 'Sign Up'}
                    </button>
                    
                    <div className="text-center mt-3 text-xs">
                         <span className="text-slate-500">Already have an account? </span>
                         <button type="button" onClick={() => { resetForm(); setView('login'); }} className="text-yellow-500 hover:text-yellow-400 font-bold">Log In</button>
                    </div>
                </form>
            )}

            {/* VERIFY VIEW */}
            {view === 'verify' && (
                <form onSubmit={handleVerify} className="space-y-3">
                    <p className="text-xs text-slate-400 text-center mb-2">We sent a 6-digit code to <span className="text-white font-bold">{email}</span></p>
                    <input 
                        type="text" 
                        value={code}
                        onChange={(e) => setCode(e.target.value)}
                        placeholder="123456"
                        maxLength={6}
                        className="w-full bg-slate-900 border border-slate-700 rounded-lg px-4 py-2.5 text-white text-center tracking-[0.5em] font-mono text-lg focus:border-emerald-500 outline-none placeholder-slate-700"
                        autoFocus
                    />
                    
                    <button 
                        type="submit" 
                        disabled={loading || code.length < 6}
                        className={`w-full py-2.5 rounded-lg font-bold text-sm text-white transition-all ${
                            loading 
                            ? 'bg-slate-600 cursor-not-allowed' 
                            : 'bg-emerald-600 hover:bg-emerald-500'
                        }`}
                    >
                        {loading ? 'Verifying...' : 'Verify & Login'}
                    </button>
                    
                    <button type="button" onClick={() => setView('register')} className="w-full text-center text-xs text-slate-500 hover:text-slate-300 mt-2">Back to Register</button>
                </form>
            )}

            {/* FORGOT PASSWORD VIEW */}
            {view === 'forgot' && (
                <form onSubmit={handleForgotRequest} className="space-y-3">
                    <p className="text-xs text-slate-400 mb-2">Enter your email to receive a password reset code.</p>
                    <input 
                        type="email" 
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        placeholder="Email Address"
                        className="w-full bg-slate-900 border border-slate-700 rounded-lg px-4 py-2.5 text-white focus:border-yellow-500 outline-none text-sm placeholder-slate-600"
                    />
                    
                    <button 
                        type="submit" 
                        disabled={loading || !email}
                        className={`w-full py-2.5 rounded-lg font-bold text-sm text-white transition-all ${
                            loading 
                            ? 'bg-slate-600 cursor-not-allowed' 
                            : 'bg-blue-600 hover:bg-blue-500'
                        }`}
                    >
                        {loading ? 'Sending...' : 'Send Reset Code'}
                    </button>
                    
                    <button type="button" onClick={() => setView('login')} className="w-full text-center text-xs text-slate-500 hover:text-slate-300 mt-2">Back to Login</button>
                </form>
            )}

            {/* RESET PASSWORD VIEW */}
            {view === 'reset' && (
                <form onSubmit={handleResetPassword} className="space-y-3">
                    <input 
                        type="text" 
                        value={code}
                        onChange={(e) => setCode(e.target.value)}
                        placeholder="Enter Code from Email"
                        className="w-full bg-slate-900 border border-slate-700 rounded-lg px-4 py-2.5 text-white focus:border-yellow-500 outline-none text-sm placeholder-slate-600"
                    />
                    <input 
                        type="password" 
                        value={newPassword}
                        onChange={(e) => setNewPassword(e.target.value)}
                        placeholder="New Password"
                        className="w-full bg-slate-900 border border-slate-700 rounded-lg px-4 py-2.5 text-white focus:border-yellow-500 outline-none text-sm placeholder-slate-600"
                    />
                    
                    <button 
                        type="submit" 
                        disabled={loading || !code || !newPassword}
                        className={`w-full py-2.5 rounded-lg font-bold text-sm text-white transition-all ${
                            loading 
                            ? 'bg-slate-600 cursor-not-allowed' 
                            : 'bg-emerald-600 hover:bg-emerald-500'
                        }`}
                    >
                        {loading ? 'Updating...' : 'Set New Password'}
                    </button>
                </form>
            )}

         </div>

         {view === 'login' && (
            <button 
                type="button"
                onClick={onClose}
                className="w-full mt-6 text-xs text-slate-600 hover:text-slate-400 font-medium relative z-10"
            >
                Continue as Guest (Read Only)
            </button>
         )}
      </div>
    </div>
  );
};

export default AuthModal;
