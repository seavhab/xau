
import { Product, Order, UserProfile } from '../types';
import { socialService } from './socialService';

// Mock Product Database
const PRODUCTS: Product[] = [
    {
        id: 'sub_1mo',
        name: '1 Month Subscription',
        description: 'Standard monthly access to all premium service features.',
        price: 15.00,
        type: 'subscription',
        features: ['free 1000 creadit for use super ai', 'Hosting: $15 / month', 'Real-time Alerts', 'Full Platform Access', 'Cancel Anytime'],
        image: 'https://placehold.co/600x400/1e293b/fbbf24?text=1+MONTH'
    },
    {
        id: 'sub_3mo',
        name: '3 Months Subscription',
        description: 'Quarterly plan. Our most popular choice for traders.',
        price: 42.00,
        type: 'subscription',
        features: ['Hosting: $14 / month', 'Discount: 7%', 'Full Platform Access', 'Priority Support'],
        badge: 'HIT',
        image: 'https://placehold.co/600x400/0f172a/fbbf24?text=3+MONTHS+(HIT)'
    },
    {
        id: 'sub_6mo',
        name: '6 Months Subscription',
        description: 'Semi-annual access with significant savings.',
        price: 79.00,
        type: 'subscription',
        features: ['Hosting: $13 / month', 'Discount: 12%', 'Full Platform Access', 'VIP Community'],
        image: 'https://placehold.co/600x400/1e293b/fbbf24?text=6+MONTHS'
    },
    {
        id: 'sub_12mo',
        name: '12 Months Subscription',
        description: 'Annual plan for the committed professional.',
        price: 153.00,
        type: 'subscription',
        features: ['Hosting: $12.8 / month', 'Discount: 15%', 'Full Platform Access', 'Dedicated Manager'],
        badge: 'BEST VALUE',
        image: 'https://placehold.co/600x400/1e293b/fbbf24?text=12+MONTHS'
    },
    {
        id: 'prod_course_gold',
        name: 'Gold Trading Mastery',
        description: 'A comprehensive 10-hour video course covering technical analysis specifically for XAU/USD pairs.',
        price: 199.00,
        type: 'course',
        features: ['10 Hours Video Content', 'Strategy PDF Guide', 'Risk Management Templates', 'Lifetime Updates'],
        image: 'https://placehold.co/600x400/1e293b/fbbf24?text=GOLD+MASTERY'
    },
    {
        id: 'prod_bot_license',
        name: 'Sentinel AI Bot License',
        description: 'License key for the MT4/MT5 expert advisor based on our web scanner technology.',
        price: 499.00,
        type: 'service',
        features: ['MT4/MT5 Compatible', 'Auto-Trade Execution', 'Custom Risk Settings', '1 Year License'],
        badge: 'LIMITED',
        image: 'https://placehold.co/600x400/312e81/ffffff?text=AI+BOT+LICENSE'
    }
];

const ORDERS_KEY = 'xau_store_orders';

const getStorage = <T>(key: string, defaultVal: T): T => {
    const stored = localStorage.getItem(key);
    return stored ? JSON.parse(stored) : defaultVal;
};

const setStorage = (key: string, val: any) => {
    localStorage.setItem(key, JSON.stringify(val));
};

export const storeService = {
    getProducts: (): Product[] => {
        return PRODUCTS;
    },

    getProductById: (id: string): Product | undefined => {
        return PRODUCTS.find(p => p.id === id);
    },

    getUserOrders: (userId: string): Order[] => {
        const orders = getStorage<Order[]>(ORDERS_KEY, []);
        return orders.filter(o => o.userId === userId).sort((a, b) => b.timestamp - a.timestamp);
    },

    purchaseProduct: async (user: UserProfile, productId: string): Promise<{ success: boolean; message: string }> => {
        const product = PRODUCTS.find(p => p.id === productId);
        if (!product) throw new Error("Product not found");

        // Simulate Payment Processing Delay
        await new Promise(resolve => setTimeout(resolve, 2000));

        // 1. Create Order Record
        const orders = getStorage<Order[]>(ORDERS_KEY, []);
        const newOrder: Order = {
            id: `ord_${Date.now()}_${Math.floor(Math.random()*1000)}`,
            userId: user.id,
            productId: product.id,
            productName: product.name,
            amount: product.price,
            timestamp: Date.now(),
            status: 'completed'
        };
        orders.unshift(newOrder);
        setStorage(ORDERS_KEY, orders);

        // 2. Update User Profile (Add purchase, upgrade role if needed)
        const users = getStorage<UserProfile[]>('xau_users', []);
        const userIdx = users.findIndex(u => u.id === user.id);
        
        if (userIdx > -1) {
            const updatedUser = users[userIdx];
            
            // Add to purchases list
            if (!updatedUser.purchases) updatedUser.purchases = [];
            if (!updatedUser.purchases.includes(productId)) {
                updatedUser.purchases.push(productId);
            }

            // Logic: 20% of subscription proceeds are allocated to XAUNEWS burn pool
            if (product.type === 'subscription') {
                console.log(`[TOKENOMICS] Allocated 20% of $${product.price} to XAUNEWS burn liquidity.`);
            }

            // Upgrade to VIP if subscription bought
            if (product.type === 'subscription' && updatedUser.role === 'user') {
                updatedUser.role = 'vip';
            }

            users[userIdx] = updatedUser;
            setStorage('xau_users', users);
        }

        return { success: true, message: `Successfully purchased ${product.name}!` };
    }
};
