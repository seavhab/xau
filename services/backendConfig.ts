// Backend Configuration
// Stores credentials for Email Services, Database Connection, and FTP Node Synchronization

const getEnv = (key: string) => {
    // @ts-ignore
    if (typeof process !== 'undefined' && process.env && process.env[key]) {
        // @ts-ignore
        return process.env[key];
    }
    // @ts-ignore
    if (typeof import.meta !== 'undefined' && import.meta.env && import.meta.env[key]) {
        // @ts-ignore
        return import.meta.env[key];
    }
    return undefined;
};

export const EMAIL_CONFIG = {
    host: "mail.xau.news",
    ports: { 
        imap: 993, 
        pop3: 995,
        smtp: 465 
    },
    accounts: {
        support: {
            email: "support@xau.news",
            password: getEnv('VITE_EMAIL_SUPPORT_PASS') || "!-6Ru,4Yl)tJ"
        },
        forgot: {
            email: "forgot@xau.news",
            password: getEnv('VITE_EMAIL_FORGOT_PASS') || "f](e@bt;8Fv~"
        }
    }
};

export const DB_CONFIG = {
    host: "localhost",
    database: "thaidgvu_xau.news",
    user: "thaidgvu_xau_news",
    password: getEnv('VITE_DB_PASS') || "7zqj-Uq]01wN",
    port: 3306,
    dialect: "mysql"
};

/**
 * FTP_CONFIG: Used for automated intelligence deployment to the institutional target link.
 * Target: https://xau.news/api/
 */
export const FTP_CONFIG = {
    host: "ftp.thail.ink",
    user: "api@xau.news",
    pass: getEnv('FTP_PASS') || getEnv('VITE_FTP_PASS') || "vdBx1*[aZ^@V",
    targetPath: "/public_html/api",
    secure: false // Default to false, can be overridden
};

export const API_BASE_URL = "https://xau.news/api/";
export const GEMINI_API_KEY = getEnv('VITE_GEMINI_API_KEY') || "";
