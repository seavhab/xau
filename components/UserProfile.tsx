import React, { useEffect, useState } from 'react';
import { UserProfile as UserProfileType, Order } from '../types';
import { storeService } from '../services/storeService';

interface UserProfileProps {
    user: UserProfileType;
    onClose?: () => void;
}

const UserProfile: React.FC<UserProfileProps> = ({ user, onClose }) => {
    const [orders, setOrders] = useState<Order[]>([]);

    useEffect(() => {
        const userOrders = storeService.getUserOrders(user.id);
        setOrders(userOrders);
    }, [user.id]);

    return (
        <div className="bg-slate-800 rounded-[2.5rem] border border-slate-700 p-8 shadow-2xl space-y-8 max-w-4xl mx-auto animate-fade-in">
            <div className="flex flex-col md:flex-row items-center gap-8 border-b border-slate-700 pb-8">
                <img 
                    src={user.avatar || `https://ui-avatars.com/api/?name=${user.username}&background=random`} 
                    alt={user.username} 
                    className="w-32 h-32 rounded-[2rem] object-cover border-4 border-slate-700 shadow-xl"
                />
                <div className="text-center md:text-left space-y-2">
                    <h2 className="text-3xl font-black text-white uppercase tracking-tighter flex items-center justify-center md:justify-start gap-2">
                        {user.username}
                        {user.isVerified && <span className="text-blue-500 text-sm">✔️</span>}
                    </h2>
                    <p className="text-slate-400 font-mono text-sm uppercase tracking-widest">{user.handle} | {user.role}</p>
                    <p className="text-slate-500 text-sm max-w-md">{user.bio || "No intelligence profile provided."}</p>
                    <div className="flex items-center justify-center md:justify-start gap-6 pt-2">
                        <div className="text-center">
                            <p className="text-white font-black text-xl">{user.followerCount || user.followers.length}</p>
                            <p className="text-[10px] text-slate-500 uppercase font-black tracking-widest">Followers</p>
                        </div>
                        <div className="text-center">
                            <p className="text-white font-black text-xl">{user.followingCount || user.following.length}</p>
                            <p className="text-[10px] text-slate-500 uppercase font-black tracking-widest">Following</p>
                        </div>
                        <div className="text-center">
                            <p className="text-white font-black text-xl">{user.credits}</p>
                            <p className="text-[10px] text-slate-500 uppercase font-black tracking-widest">Credits</p>
                        </div>
                    </div>
                </div>
            </div>

            <div className="space-y-6">
                <div className="flex items-center justify-between">
                    <h3 className="text-xl font-black text-white uppercase tracking-tighter flex items-center gap-2">
                        <svg className="w-5 h-5 text-amber-500" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 11V7a4 4 0 118 0m-4 8v2a2 2 0 01-2 2H5a2 2 0 01-2-2v-5a2 2 0 012-2zm7-5a2 2 0 11-4 0 2 2 0 014 0z" /></svg>
                        Purchase History
                    </h3>
                    <span className="text-[10px] font-black text-slate-500 uppercase tracking-widest bg-slate-900 px-3 py-1 rounded-full border border-slate-700">
                        {orders.length} Transactions
                    </span>
                </div>

                {orders.length > 0 ? (
                    <div className="overflow-x-auto">
                        <table className="w-full text-left border-collapse">
                            <thead>
                                <tr className="border-b border-slate-700">
                                    <th className="py-4 px-2 text-[10px] font-black text-slate-500 uppercase tracking-widest">Product</th>
                                    <th className="py-4 px-2 text-[10px] font-black text-slate-500 uppercase tracking-widest">Date</th>
                                    <th className="py-4 px-2 text-[10px] font-black text-slate-500 uppercase tracking-widest text-right">Amount</th>
                                    <th className="py-4 px-2 text-[10px] font-black text-slate-500 uppercase tracking-widest text-center">Status</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-700/50">
                                {orders.map(order => (
                                    <tr key={order.id} className="group hover:bg-slate-700/30 transition-colors">
                                        <td className="py-4 px-2">
                                            <p className="text-sm font-black text-white uppercase tracking-tight">{order.productName}</p>
                                            <p className="text-[9px] text-slate-500 font-mono uppercase">{order.id}</p>
                                        </td>
                                        <td className="py-4 px-2">
                                            <p className="text-xs text-slate-400">{new Date(order.timestamp).toLocaleDateString()}</p>
                                            <p className="text-[9px] text-slate-500 uppercase">{new Date(order.timestamp).toLocaleTimeString()}</p>
                                        </td>
                                        <td className="py-4 px-2 text-right">
                                            <p className="text-sm font-black text-emerald-500">${order.amount.toFixed(2)}</p>
                                        </td>
                                        <td className="py-4 px-2 text-center">
                                            <span className={`px-3 py-1 rounded-full text-[8px] font-black uppercase tracking-widest border ${
                                                order.status === 'completed' 
                                                ? 'bg-emerald-500/10 text-emerald-500 border-emerald-500/20' 
                                                : 'bg-amber-500/10 text-amber-500 border-amber-500/20'
                                            }`}>
                                                {order.status}
                                            </span>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                ) : (
                    <div className="bg-slate-900/50 border border-dashed border-slate-700 rounded-3xl p-12 text-center">
                        <div className="w-16 h-16 bg-slate-800 rounded-2xl flex items-center justify-center mx-auto mb-4 text-slate-600">
                            <svg className="w-8 h-8" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 3h2l.4 2M7 13h10l4-8H5.4M7 13L5.4 5M7 13l-2.293 2.293c-.63.63-.184 1.707.707 1.707H17m0 0a2 2 0 100 4 2 2 0 000-4zm-8 2a2 2 0 11-4 0 2 2 0 014 0z" /></svg>
                        </div>
                        <p className="text-slate-400 font-black uppercase text-xs tracking-widest">No purchase history found</p>
                        <p className="text-slate-600 text-[10px] mt-1">Acquire premium intelligence nodes from the store.</p>
                    </div>
                )}
            </div>

            {onClose && (
                <div className="pt-4 flex justify-center">
                    <button 
                        onClick={onClose}
                        className="px-10 py-3 bg-slate-700 hover:bg-slate-600 text-white rounded-2xl text-[10px] font-black uppercase tracking-[0.2em] transition-all"
                    >
                        Close Profile
                    </button>
                </div>
            )}
        </div>
    );
};

export default UserProfile;
