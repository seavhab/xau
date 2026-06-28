
import { EMAIL_CONFIG } from './backendConfig';

// Helper to simulate network delay
const delay = (ms: number) => new Promise(resolve => setTimeout(resolve, ms));

export const emailService = {
    sendVerificationCode: async (email: string, code: string): Promise<boolean> => {
        console.log(`[SMTP] Connecting to ${EMAIL_CONFIG.host}...`);
        console.log(`[SMTP] Authenticating as ${EMAIL_CONFIG.accounts.support.email}...`);
        
        await delay(1000);
        
        const subject = "Verify your XAU.NEWS Account";
        const body = `Welcome to XAU.NEWS.\n\nYour verification code is: ${code}\n\nPlease enter this code to complete your registration.`;
        
        // Log to console for debugging if alerts are blocked
        console.info(`%c[EMAIL SENT] To: ${email} | Code: ${code}`, 'color: #10b981; font-weight: bold; font-size: 14px;');
        
        // We removed the alert here to prevent blocking. 
        // The code will now be returned to the UI for display.
        
        return true;
    },

    sendWelcomeEmail: async (email: string, username: string): Promise<boolean> => {
        console.log(`[SMTP] Connecting to ${EMAIL_CONFIG.host}...`);
        console.log(`[SMTP] Authenticating as ${EMAIL_CONFIG.accounts.support.email}...`);

        await delay(1000);

        const subject = "Welcome to XAU.NEWS Intelligence";
        const body = `Dear ${username},\n\nYour account has been successfully verified.\n\nYou now have access to the AI Market Scanner, Social Hub, and Intelligence Center.\n\nRegards,\nThe XAU.NEWS Team`;

        console.info(`%c[EMAIL SENT] Welcome Email to ${email}`, 'color: #3b82f6; font-weight: bold;');
        
        return true;
    },

    sendPasswordReset: async (email: string, code: string): Promise<boolean> => {
        console.log(`[SMTP] Connecting to ${EMAIL_CONFIG.host}...`);
        console.log(`[SMTP] Authenticating as ${EMAIL_CONFIG.accounts.forgot.email}...`); 
        
        await delay(1000);

        const subject = "Password Reset Request";
        const body = `We received a request to reset your password.\n\nYour Password Reset Code is: ${code}\n\nIf you did not request this, please ignore this email.`;

        console.info(`%c[EMAIL SENT] Reset Code to ${email}: ${code}`, 'color: #f59e0b; font-weight: bold; font-size: 14px;');

        return true;
    }
};
