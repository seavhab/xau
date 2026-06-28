
import express from "express";
import { WebSocketServer, WebSocket } from "ws";
import { createServer } from "http";
import fs from "fs";
import path from "path";
import { Readable } from "stream";
import * as ftp from "basic-ftp";
import Stripe from "stripe";
import QRCode from "qrcode";
import { FTP_CONFIG } from "./services/backendConfig";

const PORT = Number(process.env.PORT || 3000);
const SIGNALS_DIR = path.join(process.cwd(), "signals");

let stripe: Stripe | null = null;
const getStripe = () => {
  if (!stripe && process.env.STRIPE_SECRET_KEY) {
    stripe = new Stripe(process.env.STRIPE_SECRET_KEY);
  }
  return stripe;
};

// Ensure signals directory exists
if (!fs.existsSync(SIGNALS_DIR)) {
  fs.mkdirSync(SIGNALS_DIR, { recursive: true });
}
const GOLD_API_URL = "https://xau.news/api/live_xau_usd.json?api_key=gold123-super-secret-abcxyz999";

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '10mb' }));
  const server = createServer(app);
  const wss = new WebSocketServer({ server });

  // API routes
  app.get("/api/health", (req, res) => {
    res.json({ status: "ok" });
  });

  app.get("/api/trade/tradingview/indicator.pine", (req, res) => {
    const pineContent = `//@version=5
indicator("Sentinel AI XAU/USD - Webhook", overlay=true)

// --- API & Identity Settings ---
api_key = input.string("YOUR_SENTINEL_KEY", "Sentinel API Key")
symbol  = "XAUUSD"

// --- Strategy Settings ---
ema_len = input.int(20, "EMA Period")
atr_len = input.int(20, "ATR Period")
mult    = input.float(2.0, "Band Multiplier")
rsi_len = input.int(14, "RSI Period")

// --- Calculations ---
ema   = ta.ema(close, ema_len)
atr   = ta.atr(atr_len)
upper = ema + (mult * atr)
lower = ema - (mult * atr)
rsi   = ta.rsi(close, rsi_len)

// --- Signal Logic ---
buy_signal  = (low <= lower) and (rsi < 35) and (close > open)
sell_signal = (high >= upper) and (rsi > 65) and (close < open)

// --- Visuals ---
plot(ema, color=color.gray, title="Baseline")
plot(upper, color=color.red, title="Upper Band")
plot(lower, color=color.green, title="Lower Band")

plotshape(buy_signal,  style=shape.labelup,   location=location.belowbar, color=color.green, text="BUY",  textcolor=color.white)
plotshape(sell_signal, style=shape.labeldown, location=location.abovebar, color=color.red,   text="SELL", textcolor=color.white)

// --- Webhook Alert Construction ---
// This creates the JSON payload for your /api/trade/tradingview/ endpoint
if buy_signal
    alert('{"key": "' + api_key + '", "symbol": "' + symbol + '", "side": "buy", "price": ' + str.tostring(close) + ', "type": "reversal"}', alert.freq_once_per_bar)

if sell_signal
    alert('{"key": "' + api_key + '", "symbol": "' + symbol + '", "side": "sell", "price": ' + str.tostring(close) + ', "type": "reversal"}', alert.freq_once_per_bar)
`;
    res.setHeader("Content-Type", "text/plain");
    res.setHeader("Content-Disposition", "attachment; filename=sentinel_webhook_indicator.pine");
    res.send(pineContent);
  });

  app.get("/api/trade/tradingview/strategy.pine", (req, res) => {
    const pineContent = `//@version=5
strategy("Sentinel AI Gold Strategy", overlay=true, initial_capital=10000, default_qty_type=strategy.percent_of_equity, default_qty_value=10)

// Inputs
rsi_len = input.int(14, title="RSI Length")
macd_fast = input.int(12, title="MACD Fast")
macd_slow = input.int(26, title="MACD Slow")
macd_signal = input.int(9, title="MACD Signal")
bb_len = input.int(20, title="BB Length")
bb_mult = input.float(2.0, title="BB Mult")

// RSI
rsi = ta.rsi(close, rsi_len)

// MACD
[macdLine, signalLine, _] = ta.macd(close, macd_fast, macd_slow, macd_signal)

// Bollinger Bands
[middle, upper, lower] = ta.bb(close, bb_len, bb_mult)

// Logic
is_buy = rsi < 40 and macdLine > signalLine and close < lower
is_sell = rsi > 60 and macdLine < signalLine and close > upper

// Execution
if is_buy
    strategy.entry("Sentinel Buy", strategy.long, comment="SENTINEL BUY")
if is_sell
    strategy.entry("Sentinel Sell", strategy.short, comment="SENTINEL SELL")

// Exit logic
strategy.exit("Exit Buy", "Sentinel Buy", trail_points=300, trail_offset=50)
strategy.exit("Exit Sell", "Sentinel Sell", trail_points=300, trail_offset=50)
`;
    res.setHeader("Content-Type", "text/plain");
    res.setHeader("Content-Disposition", "attachment; filename=sentinel_strategy.pine");
    res.send(pineContent);
  });

  app.post("/api/trade/tradingview/webhook", (req, res) => {
    const { key, symbol, side, price, type, signal: oldSignal } = req.body;
    
    // Map new format to internal format
    const finalSignal = (side || oldSignal || "NEUTRAL").toUpperCase();
    const finalPrice = price || 0;
    
    console.log(`[TradingView Webhook] Key: ${key}, Symbol: ${symbol}, Side: ${side}, Price: ${price}, Type: ${type}`);
    
    // Broadcast to all connected clients
    wss.clients.forEach((client) => {
      if (client.readyState === WebSocket.OPEN) {
        client.send(JSON.stringify({
          type: 'TRADINGVIEW_SIGNAL',
          signal: finalSignal,
          price: finalPrice,
          symbol: symbol || "XAUUSD",
          timestamp: Date.now()
        }));
      }
    });
    res.json({ status: "received" });
  });

  app.get("/api/trade/mt5/bot.mq5", (req, res) => {
    const appUrl = req.headers.host ? `https://${req.headers.host}` : "https://ais-dev-nh6fiossjfa2m2mdifhzlc-63572779743.asia-east1.run.app";
    const mq5Content = `//+------------------------------------------------------------------+
//|                                              XAU_Sentinel_EA.mq5 |
//|                                  Copyright 2026, XAU.NEWS Sentinel |
//|                                             https://xau.news     |
//+------------------------------------------------------------------+
#property copyright "Copyright 2026, XAU.NEWS Sentinel"
#property link      "https://xau.news"
#property version   "1.30"
#property strict

#include <Trade\\Trade.mqh>

//--- input parameters
input string   InpUrl = "${appUrl}/live_xau_usd.json"; // Signal URL
input double   InpLots = 0.1;           // Default Lot size
input int      InpMagic = 123456;       // Magic number
input int      InpPollInterval = 5;     // Poll interval (seconds) - Faster for news
input bool     InpAutoSLTP = true;      // Use AI-generated SL/TP
input bool     InpTrailingStop = true;  // Enable Trailing Stop
input int      InpTrailingDist = 300;   // Trailing Distance (points)
input int      InpDefaultSL = 500;      // Fallback SL (points)
input int      InpDefaultTP = 1000;     // Fallback TP (points)
input bool     InpCloseOnReverse = true; // Close positions on signal change
input bool     InpNewsReaction = true;  // React to High Impact News

//--- global variables
CTrade         trade;
datetime       last_poll = 0;
string         last_signal = "NEUTRAL";
string         last_news_impact = "NONE";
long           last_signal_time = 0;
int            dynamic_trailing_dist = 300;

//+------------------------------------------------------------------+
//| Expert initialization function                                   |
//+------------------------------------------------------------------+
int OnInit()
{
   Print("XAU Sentinel EA v1.30 Initialized.");
   Print("Target Node: ", InpUrl);
   trade.SetExpertMagicNumber(InpMagic);
   dynamic_trailing_dist = InpTrailingDist;
   return(INIT_SUCCEEDED);
}

//+------------------------------------------------------------------+
//| Expert tick function                                             |
//+------------------------------------------------------------------+
void OnTick()
{
   if(InpTrailingStop) ApplyTrailingStop();
   
   if(TimeCurrent() - last_poll < InpPollInterval) return;
   
   last_poll = TimeCurrent();
   FetchSignal();
}

//+------------------------------------------------------------------+
//| Close all positions for this EA                                  |
//+------------------------------------------------------------------+
void CloseAllPositions()
{
   for(int i=PositionsTotal()-1; i>=0; i--)
   {
      ulong ticket = PositionGetTicket(i);
      if(PositionSelectByTicket(ticket))
      {
         if(PositionGetInteger(POSITION_MAGIC) == InpMagic && PositionGetSymbol(i) == _Symbol)
         {
            Print("Closing position: ", ticket);
            trade.PositionClose(ticket);
         }
      }
   }
}

//+------------------------------------------------------------------+
//| Update SL/TP for existing positions                              |
//+------------------------------------------------------------------+
void UpdateExistingPositions(double sl, double tp)
{
   for(int i=PositionsTotal()-1; i>=0; i--)
   {
      ulong ticket = PositionGetTicket(i);
      if(PositionSelectByTicket(ticket))
      {
         if(PositionGetInteger(POSITION_MAGIC) == InpMagic && PositionGetSymbol(i) == _Symbol)
         {
            double current_sl = PositionGetDouble(POSITION_SL);
            double current_tp = PositionGetDouble(POSITION_TP);
            
            // Only modify if there's a significant change
            if(MathAbs(current_sl - sl) > _Point || MathAbs(current_tp - tp) > _Point)
            {
               Print("Updating SL/TP for position: ", ticket, " SL: ", sl, " TP: ", tp);
               trade.PositionModify(ticket, sl, tp);
            }
         }
      }
   }
}

//+------------------------------------------------------------------+
//| Apply Trailing Stop to open positions                            |
//+------------------------------------------------------------------+
void ApplyTrailingStop()
{
   for(int i=PositionsTotal()-1; i>=0; i--)
   {
      string symbol = PositionGetSymbol(i);
      if(symbol == _Symbol && PositionGetInteger(POSITION_MAGIC) == InpMagic)
      {
         double price = PositionGetDouble(POSITION_PRICE_CURRENT);
         double sl = PositionGetDouble(POSITION_SL);
         double type = PositionGetInteger(POSITION_TYPE);
         double openPrice = PositionGetDouble(POSITION_PRICE_OPEN);
         
         int dist = (dynamic_trailing_dist > 0) ? dynamic_trailing_dist : InpTrailingDist;
         
         if(type == POSITION_TYPE_BUY)
         {
            if(price - openPrice > dist * _Point)
            {
               if(sl < price - dist * _Point)
               {
                  trade.PositionModify(PositionGetInteger(POSITION_TICKET), price - dist * _Point, PositionGetDouble(POSITION_TP));
               }
            }
         }
         else if(type == POSITION_TYPE_SELL)
         {
            if(openPrice - price > dist * _Point)
            {
               if(sl > price + dist * _Point || sl == 0)
               {
                  trade.PositionModify(PositionGetInteger(POSITION_TICKET), price + dist * _Point, PositionGetDouble(POSITION_TP));
               }
            }
         }
      }
   }
}

//+------------------------------------------------------------------+
//| Fetch signal from Web API                                        |
//+------------------------------------------------------------------+
void FetchSignal()
{
   char data[];
   char result[];
   string headers;
   int timeout = 5000;
   
   ResetLastError();
   int res = WebRequest("GET", InpUrl, NULL, NULL, timeout, data, 0, result, headers);
   
   if(res == -1)
   {
      Print("WebRequest Error: ", _LastError);
      return;
   }
   
   if(res == 200)
   {
      string json = CharArrayToString(result);
      ProcessJson(json);
   }
}

//+------------------------------------------------------------------+
//| Simple JSON Parsing for Sentinel Intelligence                    |
//+------------------------------------------------------------------+
void ProcessJson(string json)
{
   string signal = GetJsonValue(json, "signal");
   string news_impact = GetJsonValue(json, "news_impact");
   string news_sentiment = GetJsonValue(json, "news_sentiment");
   long timestamp = (long)StringToInteger(GetJsonValue(json, "timestampValue"));
   
   if(timestamp <= last_signal_time && last_signal_time != 0) return; 
   
   double sl = StringToDouble(GetJsonValue(json, "ea_sl"));
   double tp = StringToDouble(GetJsonValue(json, "ea_tp"));
   int trailing = (int)StringToInteger(GetJsonValue(json, "ea_trailing_dist"));
   
   if(trailing > 0) dynamic_trailing_dist = trailing;
   if(signal == "") signal = "NEUTRAL";
   if(news_impact == "") news_impact = "NONE";
   
   // Check for High Impact News Reaction
   if(InpNewsReaction && news_impact == "HIGH")
   {
      Print("SENTINEL NEWS ALERT: ", news_impact, " | Sentiment: ", news_sentiment);
      
      // If news sentiment opposes current signal, close positions
      if((signal == "BUY" && news_sentiment == "SELL") || (signal == "SELL" && news_sentiment == "BUY"))
      {
         Print("News contradicts signal. Closing positions.");
         CloseAllPositions();
      }
      // If news sentiment matches or is neutral, but we have a signal, update SL/TP
      else if(signal != "NEUTRAL")
      {
         UpdateExistingPositions(sl, tp);
      }
   }
   
   if(signal != last_signal)
   {
      Print("SENTINEL SIGNAL CHANGE: ", last_signal, " -> ", signal);
      
      if(InpCloseOnReverse) {
         CloseAllPositions();
      }
      
      if(signal == "BUY" || signal == "SELL")
      {
         ExecuteTrade(signal, sl, tp);
      }
      
      last_signal = signal;
   }
   
   last_signal_time = timestamp;
}

//+------------------------------------------------------------------+
//| Execute Trade based on Sentinel Directive                        |
//+------------------------------------------------------------------+
void ExecuteTrade(string signal, double sl, double tp)
{
   double price = (signal == "BUY") ? SymbolInfoDouble(_Symbol, SYMBOL_ASK) : SymbolInfoDouble(_Symbol, SYMBOL_BID);
   double stopLoss = sl;
   double takeProfit = tp;
   
   if(!InpAutoSLTP || stopLoss == 0) stopLoss = (signal == "BUY") ? price - InpDefaultSL * _Point : price + InpDefaultSL * _Point;
   if(!InpAutoSLTP || takeProfit == 0) takeProfit = (signal == "BUY") ? price + InpDefaultTP * _Point : price - InpDefaultTP * _Point;

   Print("Executing Sentinel Directive: ", signal, " at ", price, " SL: ", stopLoss, " TP: ", takeProfit);
   
   if(signal == "BUY")
   {
      trade.Buy(InpLots, _Symbol, price, stopLoss, takeProfit, "XAU Sentinel Buy");
   }
   else if(signal == "SELL")
   {
      trade.Sell(InpLots, _Symbol, price, stopLoss, takeProfit, "XAU Sentinel Sell");
   }
}

//+------------------------------------------------------------------+
//| Helper to extract value from JSON string                         |
//+------------------------------------------------------------------+
string GetJsonValue(string json, string key)
{
   string searchKey = "\\"" + key + "\\":";
   int pos = StringFind(json, searchKey);
   if(pos == -1) return "";
   
   int start = pos + StringLen(searchKey);
   while(start < StringLen(json) && (StringSubstr(json, start, 1) == " " || StringSubstr(json, start, 1) == "\\"" || StringSubstr(json, start, 1) == ":"))
      start++;
      
   int end = start;
   while(end < StringLen(json) && StringSubstr(json, end, 1) != "\\"" && StringSubstr(json, end, 1) != "," && StringSubstr(json, end, 1) != "}")
      end++;
      
   return StringSubstr(json, start, end - start);
}
`;
    res.setHeader("Content-Disposition", "attachment; filename=bot.mq5");
    res.setHeader("Content-Type", "text/plain");
    res.send(mq5Content);
  });

  // Serve the live gold data if it exists locally
  app.get("/live_xau_usd.json", (req, res) => {
    const filePath = path.join(SIGNALS_DIR, "live_xau_usd.json");
    if (fs.existsSync(filePath)) {
      try {
        const data = fs.readFileSync(filePath, 'utf-8');
        res.header("Content-Type", "application/json");
        res.send(data);
      } catch (err) {
        res.status(500).json({ error: "Failed to read data" });
      }
    } else {
      res.status(404).json({ error: "Not found" });
    }
  });

  app.get("/api/proxy-video", async (req, res) => {
    try {
      const { url, key } = req.query;
      if (!url || !key) {
        return res.status(400).json({ error: "Missing url or key" });
      }

      const response = await fetch(url as string, {
        method: 'GET',
        headers: {
          'x-goog-api-key': key as string,
        },
      });

      if (!response.ok) {
        throw new Error("Failed to fetch video: " + response.statusText);
      }

      const contentType = response.headers.get("content-type");
      if (contentType) res.setHeader("Content-Type", contentType);
      
      const body = response.body;
      if (body) {
        const nodeReadable = Readable.fromWeb(body as any);
        nodeReadable.pipe(res);
      } else {
        res.status(500).json({ error: "No body in response" });
      }
    } catch (err: any) {
      console.error("Video Proxy Error:", err);
      res.status(500).json({ error: err.message });
    }
  });

  app.post("/api/create-checkout-session", async (req, res) => {
    try {
      const { productId, productName, amount, userId } = req.body;
      const stripeClient = getStripe();
      
      if (!stripeClient) {
        return res.status(500).json({ error: "Stripe is not configured on this node." });
      }

      const session = await stripeClient.checkout.sessions.create({
        payment_method_types: ["card"],
        line_items: [
          {
            price_data: {
              currency: "usd",
              product_data: {
                name: productName,
              },
              unit_amount: Math.round(amount * 100),
            },
            quantity: 1,
          },
        ],
        mode: "payment",
        success_url: req.headers.origin + "/store?success=true&session_id={CHECKOUT_SESSION_ID}",
        cancel_url: req.headers.origin + "/store?canceled=true",
        metadata: {
          userId,
          productId,
        },
      });

      res.json({ id: session.id, url: session.url });
    } catch (err: any) {
      console.error("Stripe Session Error:", err);
      res.status(500).json({ error: err.message });
    }
  });

  app.post("/api/bakong/create-qr", async (req, res) => {
    try {
        const { amount, productName, userId, productId } = req.body;
        
        const apiToken = process.env.BAKONG_API_TOKEN;
        const merchantId = process.env.BAKONG_MERCHANT_ID;
        const storeLabel = process.env.BAKONG_STORE_LABEL || "XAU.NEWS";
        const apiUrl = process.env.BAKONG_API_URL || "https://api-bakong.nbc.org.kh/v1/generate_khqr";

        if (!apiToken || !merchantId) {
            // For demo purposes, we'll allow it to proceed with a warning if keys are missing
            console.warn("Bakong API keys missing, using demo mode");
        }

        const externalId = `XAU_${Date.now()}_${Math.floor(Math.random() * 1000)}`;
        
        // This is a simplified KHQR generation logic
        // In production, this would be a call to the Bakong API
        const qrString = `00020101021229300012${merchantId || 'MERCHANT_ID'}5204599953038405405${amount.toFixed(2)}5802KH5910${storeLabel}6008PhnomPenh62150111${externalId}6304ABCD`;

        const qrImage = await QRCode.toDataURL(qrString);

        res.json({
            qrString,
            qrImage,
            externalId,
            amount,
            currency: "USD",
            message: "Scan with Bakong, ABA, or any KHQR supported app (Cambodia, Thailand, Lao)"
        });
    } catch (err: any) {
        console.error("Bakong QR Error:", err);
        res.status(500).json({ error: err.message });
    }
  });

  app.get("/api/bakong/check-status/:externalId", async (req, res) => {
      try {
          const { externalId } = req.params;
          // Simulate checking Bakong API
          // In real implementation: fetch(`https://api-bakong.nbc.org.kh/v1/check_transaction_by_external_id?external_id=${externalId}`)
          res.json({ status: "PENDING", externalId });
      } catch (err: any) {
          res.status(500).json({ error: err.message });
      }
  });

  app.post("/api/save-signal", async (req, res) => {
    try {
      const { filename, data } = req.body;
      if (!filename || !data) {
        return res.status(400).json({ error: "Missing filename or data" });
      }

      const filePath = path.join(SIGNALS_DIR, filename);
      // Ensure we don't write outside the signals directory
      if (!filePath.startsWith(SIGNALS_DIR)) {
        return res.status(403).json({ error: "Forbidden path" });
      }

      const jsonContent = JSON.stringify(data, null, 2);
      fs.writeFileSync(filePath, jsonContent);
      
      // Also update the main live_xau_usd.json for the MT5 bot and price feed
      const latestPath = path.join(SIGNALS_DIR, "live_xau_usd.json");
      fs.writeFileSync(latestPath, jsonContent);
      
      console.log(`Signal saved locally: ${filename} and updated live_xau_usd.json`);

      // FTP Upload
      const client = new ftp.Client();
      client.ftp.verbose = true; // Enable verbose logging for debugging
      
      // Use provided ftpConfig or fallback to default
      const reqFtpConfig = req.body.ftpConfig || {};
      const ftpConfig = {
        host: reqFtpConfig.host || FTP_CONFIG.host,
        user: reqFtpConfig.user || FTP_CONFIG.user,
        pass: reqFtpConfig.pass || reqFtpConfig.password || FTP_CONFIG.pass,
        targetPath: reqFtpConfig.targetPath || FTP_CONFIG.targetPath,
        secure: reqFtpConfig.secure !== undefined ? reqFtpConfig.secure : (FTP_CONFIG as any).secure
      };

      if (!ftpConfig.pass) {
        console.warn("FTP Password is missing. Authentication will likely fail.");
      }

      try {
        console.log(`[FTP] Attempting connection to ${ftpConfig.host} as ${ftpConfig.user} (Secure: ${ftpConfig.secure})`);
        if (!ftpConfig.pass) {
          console.error("[FTP] ERROR: FTP Password is missing from configuration.");
          return res.status(400).json({ 
            error: "FTP Configuration Error", 
            details: "FTP Password is missing. Please set VITE_FTP_PASS in environment variables or Admin Panel.",
            hint: "Check your environment variables or the Admin Panel settings."
          });
        }

        await client.access({
          host: ftpConfig.host,
          user: ftpConfig.user,
          password: ftpConfig.pass,
          secure: ftpConfig.secure,
          secureOptions: {
            rejectUnauthorized: false
          }
        });
        
        console.log("[FTP] Login successful, ensuring directory:", ftpConfig.targetPath);
        await client.ensureDir(ftpConfig.targetPath);
        
        // Upload the file
        const buffer = Buffer.from(jsonContent);
        const stream = new Readable();
        stream.push(buffer);
        stream.push(null);
        
        await client.uploadFrom(stream, filename);
        console.log(`[FTP] Signal uploaded successfully: ${filename}`);
      } catch (ftpErr: any) {
        console.error("[FTP] Error Detail:", ftpErr);
        return res.status(500).json({ 
          error: "FTP Operation Failed", 
          details: ftpErr.message || String(ftpErr),
          code: ftpErr.code,
          hint: `Failed to authenticate as ${ftpConfig.user} on ${ftpConfig.host}. Please verify your credentials.`
        });
      } finally {
        client.close();
      }

      res.json({ status: "success", path: filePath });
    } catch (err) {
      console.error("Failed to save signal:", err);
      res.status(500).json({ error: "Internal server error" });
    }
  });

  // WebSocket logic
  let lastPriceData: any = null;

  const broadcastPrice = (data: any) => {
    const message = JSON.stringify({ type: "PRICE_UPDATE", data });
    wss.clients.forEach((client) => {
      if (client.readyState === WebSocket.OPEN) {
        client.send(message);
      }
    });
  };

  const fetchPrice = async () => {
    // Try local file first (if updated via EA/API)
    try {
      const localPath = path.join(SIGNALS_DIR, "live_xau_usd.json");
      if (fs.existsSync(localPath)) {
        const stats = fs.statSync(localPath);
        // If file was updated in the last 5 seconds, use it
        if (Date.now() - stats.mtimeMs < 5000) {
          const localData = JSON.parse(fs.readFileSync(localPath, 'utf-8'));
          if (localData && (localData.price || localData.bid)) {
            console.log(`[Price] Using local data: ${localData.price || localData.bid}`);
            lastPriceData = localData;
            broadcastPrice(localData);
            return;
          }
        }
      }
    } catch (err) {
      console.error("Local price read failed:", err);
    }

    // Try remote API
    try {
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 5000); // 5s timeout

      const response = await fetch(`${GOLD_API_URL}&_t=${Date.now()}`, { signal: controller.signal });
      const responseText = await response.text();
      clearTimeout(timeoutId);
      
      const contentType = response.headers.get("content-type");
      
      if (response.ok) {
        if (contentType && !contentType.includes("application/json")) {
          console.warn(`[Price] Remote API returned non-JSON content type: ${contentType}. Content preview: ${responseText.substring(0, 100)}`);
          return;
        }

        if (!responseText || responseText.trim() === "") {
          console.warn("[Price] Remote API returned an empty response body");
          return;
        }

        let rawData;
        try {
          rawData = JSON.parse(responseText);
        } catch (parseErr) {
          console.error("[Price] Failed to parse remote API response as JSON. Length:", responseText.length, "Content preview:", responseText.substring(0, 100));
          return; // Don't throw, just return and let fallback handle it
        }

        console.log(`[Price] Remote API response:`, JSON.stringify(rawData).substring(0, 200));
        
        // Handle different possible structures
        let data = rawData;
        if (Array.isArray(rawData) && rawData.length > 0) {
          data = rawData[0];
        } else if (rawData.data) {
          data = rawData.data;
        }

        if (data && (data.price || data.bid || data.last || data.rate)) {
          const processedData = {
            price: Number(data.price || data.bid || data.last || data.rate || 0),
            bid: Number(data.bid || data.price || data.last || 0),
            ask: Number(data.ask || (data.price || data.bid || data.last || 0) + 0.10),
            ch: Number(data.ch || data.change || 0),
            chp: Number(data.chp || data.changePercent || 0),
            high: Number(data.high || 0),
            low: Number(data.low || 0),
            exchange: data.exchange || "Institutional Relay",
            timestamp: data.timestamp || Math.floor(Date.now() / 1000),
            timestampValue: data.timestampValue || Date.now(),
            signal: data.signal || "NEUTRAL",
            news_impact: data.news_impact || "NONE",
            news_sentiment: data.news_sentiment || "NEUTRAL",
            ea_sl: data.ea_sl || 0,
            ea_tp: data.ea_tp || 0,
            ea_trailing_dist: data.ea_trailing_dist || 300,
            price_gram_24k: data.price_gram_24k || data.gram24k || 0,
            price_gram_22k: data.price_gram_22k || data.gram22k || 0,
            price_gram_21k: data.price_gram_21k || data.gram21k || 0,
            price_gram_18k: data.price_gram_18k || data.gram18k || 0
          };

          console.log(`[Price] Processed price: ${processedData.price}`);
          lastPriceData = processedData;
          broadcastPrice(processedData);
          return;
        } else {
          console.warn("[Price] Remote API returned unrecognized data format");
        }
      } else {
        console.warn(`[Price] Remote API returned status ${response.status}`);
      }
    } catch (err) {
      console.error("Failed to fetch price in server:", err);
    }

    // Fallback: Mock price generation if API fails
    if (!lastPriceData) {
        lastPriceData = {
            price: 2025.50,
            bid: 2025.45,
            ask: 2025.55,
            ch: 1.25,
            chp: 0.06,
            high: 2035.00,
            low: 2015.00,
            exchange: "Sentinel Mock Feed",
            timestamp: Math.floor(Date.now() / 1000)
        };
    } else {
        // Jitter the last price slightly
        const jitter = (Math.random() - 0.5) * 0.2;
        lastPriceData.price = Number((lastPriceData.price + jitter).toFixed(2));
        lastPriceData.bid = Number((lastPriceData.price - 0.05).toFixed(2));
        lastPriceData.ask = Number((lastPriceData.price + 0.05).toFixed(2));
        lastPriceData.timestamp = Math.floor(Date.now() / 1000);
    }
    broadcastPrice(lastPriceData);
  };

  // Poll the source API on the server and broadcast to all clients via WS
  setInterval(fetchPrice, 1000);

  wss.on("connection", (ws) => {
    console.log("Client connected to Price WebSocket");
    if (lastPriceData) {
      ws.send(JSON.stringify({ type: "PRICE_UPDATE", data: lastPriceData }));
    }
    
    ws.on("close", () => {
      console.log("Client disconnected from Price WebSocket");
    });
  });

  // Vite middleware for development
  if (process.env.NODE_ENV !== "production") {
    const { createServer: createViteServer } = await import("vite");
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    app.use(express.static("dist"));
    app.get("*all", (req, res) => {
      res.sendFile(path.join(process.cwd(), "dist", "index.html"));
    });
  }

  server.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();
