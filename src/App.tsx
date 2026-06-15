import React, { useState, useEffect, useRef } from 'react';
import { 
  Landmark, 
  ArrowDownToLine, 
  ArrowUpFromLine, 
  RefreshCw, 
  Sliders, 
  Clock, 
  ChevronRight, 
  History, 
  HelpCircle, 
  DollarSign, 
  Play, 
  TrendingDown, 
  Trash2, 
  ShieldAlert, 
  CheckCircle, 
  Sparkles, 
  TrendingUp,
  ArrowRight,
  Menu,
  ShoppingCart,
  Percent,
  Info,
  Lock,
  MessageSquare,
  Activity,
  UserCheck,
  Building2,
  Check,
  X,
  CreditCard,
  AlertCircle,
  TrendingUp as TrendUpIcon,
  Settings,
  ChevronDown,
  User,
  Send
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { Transaction } from './types';
import TradingViewWidget from './components/TradingViewWidget';
import DashboardSidebar from './components/DashboardSidebar';
import DashboardContent from './components/DashboardContent';
import { 
  getDb, 
  saveDb, 
  resetDb, 
  addLog, 
  initiateDeposit, 
  initiateWithdrawal, 
  buyTeslaStock,
  sellTeslaStock, 
  simulateBusinessDayPassage, 
  DEFAULT_BANKS, 
  SandboxDb 
} from './utils/mockDb';
export default function App() {
  const [dbState, setDbState] = useState<SandboxDb | null>(null);
  
  // Dashboard Live TSLA Ticker state (initiates subtle price ticks to look live)
  const [tslaPrice, setTslaPrice] = useState<number>(214.50);
  const [lastTickDirection, setLastTickDirection] = useState<'UP' | 'DOWN' | 'STABLE'>('STABLE');

  // Timeframe Selectors state
  const [selectedTimeframe, setSelectedTimeframe] = useState<'1D' | '1W' | '1M' | '3M' | '1Y' | 'ALL'>('1D');

  // Chart interactivity hover state
  const [hoveredPrice, setHoveredPrice] = useState<number | null>(null);
  const [hoveredTimestamp, setHoveredTimestamp] = useState<string | null>(null);
  const [isHoveringChart, setIsHoveringChart] = useState<boolean>(false);
  const chartRef = useRef<SVGSVGElement | null>(null);

  // Component 3: Execution Module State
  const [activeExecuteTab, setActiveExecuteTab] = useState<'BUY' | 'SELL'>('BUY');
  const [orderType, setOrderType] = useState<string>('Market Order');
  const [investMode, setInvestMode] = useState<'AMOUNT' | 'SHARES'>('AMOUNT');
  const [inputValue, setInputValue] = useState<string>('500.00');

  // General Application Status
  const [activeStep, setActiveStep] = useState<number>(0);
  const [activeFlow, setActiveFlow] = useState<'DEPOSIT' | 'WITHDRAWAL' | 'NONE'>('NONE');
  const [isSimulatingHold, setIsSimulatingHold] = useState<boolean>(false);
  
  // Feedback Messages
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  // Plaid Modal and action triggers
  const [showPlaidModal, setShowPlaidModal] = useState<boolean>(false);
  const [plaidStep, setPlaidStep] = useState<'select' | 'connecting' | 'success'>('select');
  const [plaidSelectedBank, setPlaidSelectedBank] = useState<string>('Chase Bank');

  // Transaction Review Modals
  const [reviewOrderModal, setReviewOrderModal] = useState<boolean>(false);
  const [reviewDepositModal, setReviewDepositModal] = useState<boolean>(false);
  const [reviewWithdrawalModal, setReviewWithdrawalModal] = useState<boolean>(false);

  // Component 7: Persistent Support Overlay sliding panel
  const [supportOpen, setSupportOpen] = useState<boolean>(false);

  // Unified Control Sidebar States
  const [sidebarActiveTab, setSidebarActiveTab] = useState<'portfolio' | 'funding' | 'wallet' | 'chat' | 'plaid' | 'settings'>('portfolio');
  const [isMobileSidebarOpen, setIsMobileSidebarOpen] = useState<boolean>(false);
  const [sidebarFundingAmt, setSidebarFundingAmt] = useState<string>('500.00');
  const [sidebarFlowType, setSidebarFlowType] = useState<'DEPOSIT' | 'WITHDRAWAL'>('DEPOSIT');

  // Crypto Withdrawal Addresses State
  const [cryptoSettings, setCryptoSettings] = useState<{ [key: string]: string }>(() => {
    const saved = localStorage.getItem('apex_crypto_withdrawal_addresses_v4');
    if (saved) {
      try { return JSON.parse(saved); } catch (e) {}
    }
    return {
      BTC: '1A1zP1eP5QGefi2DMPTfTL5SLmv7DivfNa',
      ETH: '0x71C7656EC7ab88b098defB751B7401B5f6d8976F',
      USDT: 'TR7NHqjkYnW3thTZbXcY2ywsT4Wa343Jt9',
      USDC: '0x89205A3A3b2A6ADF56747dD74D762B344D121B3A',
      LTC: 'LNTBfks7H4R3vVptxL3D2j8cAt8p5t84P3',
      DOGE: 'D7A1G7XpFTzL8Z7X5gTfH6SLmv7DivfNa9'
    };
  });
  const [tempCryptoSettings, setTempCryptoSettings] = useState(() => cryptoSettings);

  // Wire Bank Settings State
  const [wireSettings, setWireSettings] = useState<{ [key: string]: string }>(() => {
    const saved = localStorage.getItem('apex_wire_settings_v4');
    if (saved) {
      try { return JSON.parse(saved); } catch (e) {}
    }
    return {
      bankName: 'Chase Bank N.A.',
      routingNumber: '021000021',
      accountNumber: '1234567890',
      swiftBic: 'CHASUS33XXX',
      beneficiaryName: 'John Doe',
      bankAddress: '270 Park Ave, New York, NY 10017'
    };
  });
  const [tempWireSettings, setTempWireSettings] = useState(() => wireSettings);

  const [depositMethod, setDepositMethod] = useState<'ACH' | 'NOWPAYMENTS' | 'WIRE'>('ACH');
  const [withdrawalMethod, setWithdrawalMethod] = useState<'ACH' | 'CRYPTO' | 'WIRE'>('ACH');
  const [selectedCoin, setSelectedCoin] = useState<string>('BTC');

  // NOWPayments Invoice Simulator state
  const [npInvoiceModalOpen, setNpInvoiceModalOpen] = useState<boolean>(false);
  const [npInvoiceAmountUsd, setNpInvoiceAmountUsd] = useState<number>(0);
  const [npInvoiceCoin, setNpInvoiceCoin] = useState<string>('BTC');
  const [npInvoiceAddress, setNpInvoiceAddress] = useState<string>('');
  const [npInvoiceStatus, setNpInvoiceStatus] = useState<'AWAITING' | 'CONFIRMING' | 'SUCCESS'>('AWAITING');

  // Landing Sub-Page & Navigation Drawer States
  const [isLandingSidebarOpen, setIsLandingSidebarOpen] = useState<boolean>(false);
  const [landingActivePage, setLandingActivePage] = useState<'home' | 'about' | 'contact'>('home');

  // Contact Us Ticket States
  const [contactName, setContactName] = useState<string>('');
  const [contactEmail, setContactEmail] = useState<string>('');
  const [contactMessage, setContactMessage] = useState<string>('');
  const [contactCategory, setContactCategory] = useState<string>('general');
  const [contactLoading, setContactLoading] = useState<boolean>(false);
  const [contactSubmitted, setContactSubmitted] = useState<boolean>(false);
  const [contactTicketId, setContactTicketId] = useState<string>('');
  
  const [chatMessages, setChatMessages] = useState<{ id: string; sender: 'user' | 'bot'; text: string; time: string }[]>([
    {
      id: 'msg-1',
      sender: 'bot',
      text: "Hello! Welcome to TSLA Trade Operations Support. Ask me anything about your stock positions, available cash, or pending settlements.",
      time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    }
  ]);
  const [chatInput, setChatInput] = useState<string>('');
  const [isTypingSupport, setIsTypingSupport] = useState<boolean>(false);
  const chatEndRef = useRef<HTMLDivElement | null>(null);

  // Automatically scroll support chat to bottom when message arrives
  useEffect(() => {
    if (chatEndRef.current) {
      chatEndRef.current.scrollIntoView({ behavior: 'smooth' });
    }
  }, [chatMessages, isTypingSupport, supportOpen]);

  // Secondary Developer Diagnostics Panel toggle
  const [devConfigOpen, setDevConfigOpen] = useState<boolean>(false);

  // Landing Page & Onboarding Flow routing states
  const [currentPage, setCurrentPage] = useState<'landing' | 'onboarding' | 'dashboard' | 'login'>(() => {
    return localStorage.getItem('apex_logged_in') === 'true' ? 'dashboard' : 'landing';
  });
  const [isLoggedIn, setIsLoggedIn] = useState<boolean>(() => localStorage.getItem('apex_logged_in') === 'true');
  const [dbSidebarTab, setDbSidebarTab] = useState<'portfolio' | 'funding' | 'settings' | 'support'>('portfolio');

  // Login Form States
  const [loginEmail, setLoginEmail] = useState<string>('');
  const [loginPassword, setLoginPassword] = useState<string>('');
  const [showLoginPassword, setShowLoginPassword] = useState<boolean>(false);
  const [loginErrorMessage, setLoginErrorMessage] = useState<string | null>(null);
  const [loginIsLoading, setLoginIsLoading] = useState<boolean>(false);

  const [onboardingStep, setOnboardingStep] = useState<number>(1);
  const [onboardingFirstName, setOnboardingFirstName] = useState<string>('');
  const [onboardingLastName, setOnboardingLastName] = useState<string>('');
  const [onboardingEmail, setOnboardingEmail] = useState<string>('');
  const [onboardingPassword, setOnboardingPassword] = useState<string>('');
  const [onboardingShowPassword, setOnboardingShowPassword] = useState<boolean>(false);
  const [onboardingDob, setOnboardingDob] = useState<string>('');
  const [onboardingAddress, setOnboardingAddress] = useState<string>('');
  const [onboardingSsn, setOnboardingSsn] = useState<string>('');

  // Loading database
  useEffect(() => {
    setDbState(getDb());
  }, []);

  // Subtle live stock ticks simulation to establish high trust
  useEffect(() => {
    const tickInterval = setInterval(() => {
      setTslaPrice(prevPrice => {
        const change = (Math.random() - 0.495) * 0.22; // subtle random movement around average
        const nextPrice = parseFloat((prevPrice + change).toFixed(2));
        setLastTickDirection(nextPrice > prevPrice ? 'UP' : nextPrice < prevPrice ? 'DOWN' : 'STABLE');
        return nextPrice;
      });
    }, 4500);
    return () => clearInterval(tickInterval);
  }, []);

  const refreshState = () => {
    setDbState(getDb());
  };

  const handleReset = () => {
    const fresh = resetDb();
    setDbState(fresh);
    setTslaPrice(214.50);
    setInputValue('500.00');
    setInvestMode('AMOUNT');
    setActiveExecuteTab('BUY');
    setErrorMessage(null);
    setSuccessMessage("Cleared the local database state and reinitialized starting values cleanly.");
    setSupportOpen(false);
  };

  const handleComplianceChange = (newStatus: any) => {
    if (!dbState) return;
    const updated = { ...dbState };
    updated.account.compliance_status = newStatus;
    addLog(updated, 'WARNING', `Compliance Officer manually adjusted account gate status to: [${newStatus}]`);
    saveDb(updated);
    setDbState(updated);
    setSuccessMessage(`Account compliance status updated to ${newStatus}`);
  };

  const handleAddWallet = (nickname: string, coin: string, address: string) => {
    if (!dbState) return;
    const db = { ...dbState };
    if (!db.wallets) {
      db.wallets = [];
    }
    const newWallet = {
      id: 'wal_' + Math.random().toString(36).substring(2, 9),
      nickname,
      coin,
      address,
      timestamp: new Date().toISOString()
    };
    db.wallets = [newWallet, ...db.wallets];
    addLog(db, 'SUCCESS', `Cryptographic Wallet connected: ${nickname} [${coin}] on address ${address}`);
    saveDb(db);
    setDbState(db);
    setSuccessMessage(`Success: Cryptographic address linked for ${coin} clearance.`);
  };

  const handleDeleteWallet = (id: string) => {
    if (!dbState) return;
    const db = { ...dbState };
    if (!db.wallets) db.wallets = [];
    db.wallets = db.wallets.filter(w => w.id !== id);
    addLog(db, 'INFO', `Cryptographic Wallet link revoked: Wallet ID ${id}`);
    saveDb(db);
    setDbState(db);
    setSuccessMessage("Cryptographic entry connection revoked.");
  };

  // Automated smart chatbot responder for support chat desk
  const handleSendChatMessage = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!chatInput.trim() || !dbState) return;
    
    const userMsg = chatInput.trim();
    const timestamp = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    const userMsgObj = {
      id: 'msg-' + Math.random().toString(36).substring(2, 9),
      sender: 'user' as const,
      text: userMsg,
      time: timestamp
    };

    setChatMessages(prev => [...prev, userMsgObj]);
    setChatInput('');
    setIsTypingSupport(true);

    setTimeout(() => {
      let replyText = "I am here to assist with clearing balances, linked banks, or TSLA trading questions. For immediate deposits/withdrawals, please use the 'Funding Desk' tab!";
      const query = userMsg.toLowerCase();

      if (query.includes('hello') || query.includes('hi ') || query.includes('hey') || query.includes('welcome') || query.includes('greetings')) {
        replyText = "Hello! I am your TSLA Trade Support Assistant. How can I help you today? You can ask me about available balances, requesting transfers, or verifying Plaid accounts.";
      } else if (query.includes('deposit') || query.includes('add funding') || query.includes('add money') || query.includes('fund')) {
        replyText = "To deposit cash, open the **Deposit & Withdraw** tab inside this Sidebar! Enter an amount greater than $5.00 and execute. The first $1,000 settles instantly to ensure you never miss a market move.";
      } else if (query.includes('withdraw') || query.includes('outbound') || query.includes('cash out') || query.includes('payout')) {
        replyText = `You can request an outbound cash payout from the **Deposit & Withdraw** tab. Your current settled cash balance is **$${dbState.account.balances.cash_settled.toLocaleString('en-US', {minimumFractionDigits: 2, maximumFractionDigits: 2})}**. Notice that outbound transfers take up to 1 business day to clear with Chase checking.`;
      } else if (query.includes('portfolio') || query.includes('tesla') || query.includes('tsla') || query.includes('shares') || query.includes('stock') || query.includes('position')) {
        const totalStockVal = (dbState.portfolio?.tsla_shares || 0) * tslaPrice;
        replyText = `You currently hold **${(dbState.portfolio?.tsla_shares || 0).toFixed(4)} TSLA shares** at an average price of **$${(dbState.portfolio?.avg_price || 0).toFixed(2)}**. Your active TSLA market position is worth **$${totalStockVal.toLocaleString('en-US', {minimumFractionDigits: 2, maximumFractionDigits: 2})}** at the current price of $${tslaPrice.toFixed(2)}.`;
      } else if (query.includes('balance') || query.includes('funds') || query.includes('cash') || query.includes('buying power')) {
        replyText = `Here is your current balance report:\n- **Settled Cash:** $${dbState.account.balances.cash_settled.toLocaleString('en-US', {minimumFractionDigits: 2, maximumFractionDigits: 2})} (Available for withdrawal)\n- **Pending Inbound Deposits:** $${dbState.account.balances.pending_deposits.toLocaleString('en-US', {minimumFractionDigits: 2, maximumFractionDigits: 2})}\n- **Total Stock Buying Power:** $${dbState.account.balances.buying_power.toLocaleString('en-US', {minimumFractionDigits: 2, maximumFractionDigits: 2})}`;
      } else if (query.includes('hold') || query.includes('pending') || query.includes('regulation t') || query.includes('settle')) {
        replyText = "Under SEC Regulation T guidelines, standard trade settlement runs on a T+1 business day structure. Deposits from different bank checking profiles may carry a 5-day anti-money laundering hold window before outgoing withdrawal transfers can be authorized.";
      } else if (query.includes('status') || query.includes('compliance') || query.includes('gate') || query.includes('approved')) {
        replyText = `Your compliance status is currently **${dbState.account.compliance_status}**. Accounts marked APPROVED enjoy standard trading actions. You can configure manual overrides in the **Settings** tab.`;
      } else if (query.includes('time') || query.includes('reconcile') || query.includes('fast-forward')) {
        replyText = "Need your deposits or sales to resolve? Click the 'Reconcile Ledger & Settle Holds' button on the transaction header, or choose 'Run Overnight Settlement' inside our Settings tab to fast-forward 1 business day.";
      }

      setChatMessages(prev => [...prev, {
        id: 'msg-' + Math.random().toString(36).substring(2, 9),
        sender: 'bot',
        text: replyText,
        time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
      }]);
      setIsTypingSupport(false);
    }, 700);
  };

  // Predefined chart coordinate arrays for different timeframes
  // Renders beautiful, fluid paths inside our visual widget
  const chartDataByPeriod: Record<string, { value: number; label: string }[]> = {
    '1D': [
      { value: 210.30, label: '09:30 AM' },
      { value: 211.50, label: '10:30 AM' },
      { value: 209.80, label: '11:30 AM' },
      { value: 212.10, label: '12:30 PM' },
      { value: 211.90, label: '01:30 PM' },
      { value: 213.40, label: '02:30 PM' },
      { value: 214.50, label: '04:00 PM' },
    ],
    '1W': [
      { value: 204.20, label: 'Mon AM' },
      { value: 206.50, label: 'Tue AM' },
      { value: 205.10, label: 'Wed AM' },
      { value: 208.90, label: 'Thu PM' },
      { value: 210.30, label: 'Fri AM' },
      { value: 214.50, label: 'Fri PM' },
    ],
    '1M': [
      { value: 195.00, label: 'May 15' },
      { value: 198.30, label: 'May 20' },
      { value: 194.50, label: 'May 25' },
      { value: 202.10, label: 'Jun 01' },
      { value: 206.80, label: 'Jun 05' },
      { value: 210.50, label: 'Jun 10' },
      { value: 214.50, label: 'Jun 13' },
    ],
    '3M': [
      { value: 184.20, label: 'Apr 01' },
      { value: 189.50, label: 'Apr 15' },
      { value: 181.10, label: 'May 01' },
      { value: 195.00, label: 'May 15' },
      { value: 205.60, label: 'Jun 01' },
      { value: 214.50, label: 'Jun 13' },
    ],
    '1Y': [
      { value: 168.00, label: 'Jun 2025' },
      { value: 182.50, label: 'Sep 2025' },
      { value: 220.30, label: 'Dec 2025' },
      { value: 178.40, label: 'Mar 2026' },
      { value: 214.50, label: 'Jun 2026' },
    ],
    'ALL': [
      { value: 110.50, label: 'Year 2021' },
      { value: 165.20, label: 'Year 2022' },
      { value: 145.00, label: 'Year 2023' },
      { value: 185.30, label: 'Year 2024' },
      { value: 214.50, label: 'Year 2026' },
    ]
  };

  // Convert points to coordinates for SVG rendering
  const currentChartPoints = chartDataByPeriod[selectedTimeframe];
  const minVal = Math.min(...currentChartPoints.map(p => p.value)) * 0.98;
  const maxVal = Math.max(...currentChartPoints.map(p => p.value)) * 1.02;
  const valRange = maxVal - minVal;

  const svgWidth = 600;
  const svgHeight = 160;

  // Map coordinates to SVG pixels
  const mappedPoints = currentChartPoints.map((pt, index) => {
    const x = (index / (currentChartPoints.length - 1)) * svgWidth;
    const y = svgHeight - ((pt.value - minVal) / valRange) * svgHeight;
    return { x, y, value: pt.value, label: pt.label };
  });

  // SVG Area path generator
  let areaD = "";
  let lineD = "";
  if (mappedPoints.length > 0) {
    lineD = `M ${mappedPoints[0].x} ${mappedPoints[0].y} ` + mappedPoints.slice(1).map(p => `L ${p.x} ${p.y}`).join(' ');
    areaD = `${lineD} L ${mappedPoints[mappedPoints.length - 1].x} ${svgHeight} L ${mappedPoints[0].x} ${svgHeight} Z`;
  }

  // Handle cursor positioning to pull exact point prices dynamically
  const handleMouseMove = (e: React.MouseEvent<SVGSVGElement, MouseEvent>) => {
    if (!chartRef.current) return;
    const rect = chartRef.current.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const ratio = x / rect.width;
    const approxIndex = Math.min(
      Math.max(Math.round(ratio * (mappedPoints.length - 1)), 0),
      mappedPoints.length - 1
    );
    const coordObj = mappedPoints[approxIndex];
    setHoveredPrice(coordObj.value);
    setHoveredTimestamp(coordObj.label);
    setIsHoveringChart(true);
  };

  const handleMouseLeave = () => {
    setIsHoveringChart(false);
    setHoveredPrice(null);
    setHoveredTimestamp(null);
  };

  // Calculate dynamic est values for execution
  const currentValNum = parseFloat(inputValue) || 0;
  let estimatedSharesText = "0.0000";
  let estimatedCostText = "$0.00";

  if (investMode === 'AMOUNT') {
    estimatedSharesText = (currentValNum / tslaPrice).toFixed(4);
  } else {
    estimatedCostText = `$${(currentValNum * tslaPrice).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
  }

  // Execution triggers
  const executeBuyOrder = () => {
    if (!dbState) return;
    setReviewOrderModal(false);
    setErrorMessage(null);
    setSuccessMessage(null);

    const amountToSpend = investMode === 'AMOUNT' ? currentValNum : currentValNum * tslaPrice;
    
    if (amountToSpend <= 0) {
      setErrorMessage("Please enter a valid amount larger than zero.");
      return;
    }

    try {
      buyTeslaStock(amountToSpend, tslaPrice);
      refreshState();
      setSuccessMessage(`Market Buy Confirmed: Purchased ${investMode === 'SHARES' ? currentValNum : (amountToSpend / tslaPrice).toFixed(4)} shares of TSLA successfully!`);
      setInputValue('');
    } catch (err: any) {
      setErrorMessage(err.message || "Insufficient buying power to fill this market order.");
    }
  };

  const executeSellOrder = () => {
    if (!dbState) return;
    setReviewOrderModal(false);
    setErrorMessage(null);
    setSuccessMessage(null);

    const sharesToSell = investMode === 'SHARES' ? currentValNum : (currentValNum / tslaPrice);

    if (sharesToSell <= 0) {
      setErrorMessage("Please enter a valid fractional shares quantity to sell.");
      return;
    }

    try {
      sellTeslaStock(sharesToSell, tslaPrice);
      refreshState();
      setSuccessMessage(`Market Sell Confirmed: Filled sales of ${sharesToSell.toFixed(4)} shares of TSLA. Settlement process is initiated.`);
      setInputValue('');
    } catch (err: any) {
      setErrorMessage(err.message || "Failed to submit sell order.");
    }
  };

  // Banking rail actions
  const [bankingFlowAmt, setBankingFlowAmt] = useState<string>('1000.00');
  
  const handleBankingDeposit = async (customAmt?: string) => {
    if (!dbState || isSimulatingHold) return;
    setReviewDepositModal(false);
    setErrorMessage(null);
    setSuccessMessage(null);

    const targetAmt = customAmt || bankingFlowAmt;
    const amount = parseFloat(targetAmt);
    if (isNaN(amount) || amount < 5.00) {
      setErrorMessage("Transaction Rejected: Standard legislative minimum for incoming ACH transfers is $5.00.");
      return;
    }

    setActiveFlow('DEPOSIT');
    setIsSimulatingHold(true);

    try {
      const activeBankId = dbState.account.connected_bank?.id || 'bank-1';
      await initiateDeposit(amount, activeBankId, (step) => {
        setActiveStep(step);
      });
      refreshState();
      setSuccessMessage(`Inbound ACH Pull Complete! We have credited $${Math.min(amount, 1000).toFixed(2)} instantly to your stock buying power.`);
      setBankingFlowAmt('1000.00');
      setSidebarFundingAmt('500.00');
    } catch (err: any) {
      setErrorMessage(err.message || "Failed to process bank deposit.");
    } finally {
      setIsSimulatingHold(false);
    }
  };

  const handleBankingWithdrawal = async (customAmt?: string) => {
    if (!dbState || isSimulatingHold) return;
    setReviewWithdrawalModal(false);
    setErrorMessage(null);
    setSuccessMessage(null);

    const targetAmt = customAmt || bankingFlowAmt;
    const amount = parseFloat(targetAmt);
    if (isNaN(amount) || amount <= 0) {
      setErrorMessage("Please enter a valid numeric withdrawal amount.");
      return;
    }

    setActiveFlow('WITHDRAWAL');
    setIsSimulatingHold(true);

    try {
      const activeBankId = dbState.account.connected_bank?.id || 'bank-1';
      await initiateWithdrawal(amount, activeBankId, (step) => {
        setActiveStep(step);
      });
      refreshState();
      setSuccessMessage(`Outbound transfer processed cleanly. Settled ledger debited to absolute security against double-spending.`);
      setBankingFlowAmt('1000.00');
      setSidebarFundingAmt('500.00');
    } catch (err: any) {
      setErrorMessage(err.message || "Withdrawal failed.");
    } finally {
      setIsSimulatingHold(false);
    }
  };

  // COIN RATES & NAMES
  const COIN_RATES: { [key: string]: number } = {
    BTC: 67250.00,
    ETH: 3515.00,
    USDT: 1.00,
    USDC: 1.00,
    LTC: 84.50,
    DOGE: 0.145
  };

  const COIN_NAMES: { [key: string]: string } = {
    BTC: 'Bitcoin',
    ETH: 'Ethereum',
    USDT: 'Tether USD',
    USDC: 'USD Coin',
    LTC: 'Litecoin',
    DOGE: 'Dogecoin'
  };

  // NOWPayments & Wire Operations
  const handleGenerateNowPaymentsInvoice = (customAmt?: string) => {
    if (!dbState) return;
    setErrorMessage(null);
    setSuccessMessage(null);

    const targetAmt = customAmt || sidebarFundingAmt;
    const amount = parseFloat(targetAmt);
    if (isNaN(amount) || amount < 5.00) {
      setErrorMessage("Deposit Failed: Minimum deposit value is $5.00.");
      return;
    }

    // Generate address for simulation
    let generatedAddr = "";
    if (selectedCoin === "BTC") generatedAddr = "1A1zP1eP5QGefi2DMPTfTL5SLmv7DivfNa";
    else if (selectedCoin === "ETH") generatedAddr = "0x71C7656EC7ab88b098defB751B7401B5f6d8976F";
    else if (selectedCoin === "USDT") generatedAddr = "TR7NHqjkYnW3thTZbXcY2ywsT4Wa343Jt9";
    else if (selectedCoin === "USDC") generatedAddr = "0x89205A3A3b2A6ADF56747dD74D762B344D121B3A";
    else if (selectedCoin === "LTC") generatedAddr = "LNTBfks7H4R3vVptxL3D2j8cAt8p5t84P3";
    else if (selectedCoin === "DOGE") generatedAddr = "D7A1G7XpFTzL8Z7X5gTfH6SLmv7DivfNa9";

    setNpInvoiceAmountUsd(amount);
    setNpInvoiceCoin(selectedCoin);
    setNpInvoiceAddress(generatedAddr);
    setNpInvoiceStatus('AWAITING');
    setNpInvoiceModalOpen(true);
  };

  const handleCryptoDepositComplete = () => {
    if (!dbState) return;
    setNpInvoiceStatus('CONFIRMING');
    
    // Simulate block time
    setTimeout(() => {
      const db = { ...dbState };
      const txId = 'tx_nowp_' + Math.random().toString(36).substr(2, 9);
      
      const tx: Transaction = {
        id: txId,
        account_id: db.account.id,
        type: 'DEPOSIT',
        amount: npInvoiceAmountUsd,
        status: 'SETTLED', // Secured immediate settlings
        timestamp: new Date().toISOString(),
        bankToken: `crypto-${npInvoiceCoin.toLowerCase()}`,
        instantCreditApplied: 0,
        settlesInDays: 0,
        amlHoldDays: 0
      };

      db.transactions.unshift(tx);
      db.account.balances.cash_settled += npInvoiceAmountUsd;
      db.account.balances.buying_power += npInvoiceAmountUsd;

      addLog(db, 'SUCCESS', `NOWPayments: Completed incoming crypto transfer of $${npInvoiceAmountUsd.toFixed(2)} USD via ${npInvoiceCoin}. Ledger updated instantly.`);
      saveDb(db);
      setDbState(db);
      setNpInvoiceStatus('SUCCESS');

      setTimeout(() => {
        setNpInvoiceModalOpen(false);
        setSuccessMessage(`Payment Complete! Success: Deposited $${npInvoiceAmountUsd.toFixed(2)} USD via NOWPayments ${npInvoiceCoin} Gateway network.`);
      }, 1200);
    }, 1500);
  };

  const handleWireDepositNotice = (customAmt?: string) => {
    if (!dbState) return;
    setErrorMessage(null);
    setSuccessMessage(null);

    const targetAmt = customAmt || sidebarFundingAmt;
    const amount = parseFloat(targetAmt);
    if (isNaN(amount) || amount < 50.00) {
      setErrorMessage("Wire Notification Failed: Wire transfers carry a minimum threshold of $50.00 USD.");
      return;
    }

    const db = { ...dbState };
    const txId = 'tx_wire_' + Math.random().toString(36).substr(2, 9);
    
    // Wire simulation pending
    const tx: Transaction = {
      id: txId,
      account_id: db.account.id,
      type: 'DEPOSIT',
      amount: amount,
      status: 'PENDING',
      timestamp: new Date().toISOString(),
      bankToken: 'wire',
      instantCreditApplied: Math.min(amount, 1000.00), // Credit instantly up to $1,000 threshold
      settlesInDays: 1, // Settle tomorrow
      amlHoldDays: 0
    };

    db.transactions.unshift(tx);
    db.account.balances.pending_deposits += amount;
    db.account.balances.buying_power += Math.min(amount, 1000.00);

    addLog(db, 'INFO', `Wire notification registered: Outbound trace ref is ${txId}. Inbound expected sum: $${amount.toFixed(2)}. Instantly credited $${Math.min(amount, 1000.0).toFixed(2)} cash trading buying power.`);
    saveDb(db);
    setDbState(db);
    setSuccessMessage(`Pending wire of $${amount.toFixed(2)} filed on ledger. Instant trading power of $${Math.min(amount, 1000).toFixed(2)} updated. Clears full funds on next overnight settlement action.`);
  };

  const handleCryptoWithdrawal = (customAmt?: string) => {
    if (!dbState) return;
    setErrorMessage(null);
    setSuccessMessage(null);

    const targetAmt = customAmt || sidebarFundingAmt;
    const amount = parseFloat(targetAmt);
    if (isNaN(amount) || amount <= 0) {
      setErrorMessage("Withdrawal Failed: Please check your amount input.");
      return;
    }

    if (amount > dbState.account.balances.cash_settled) {
      setErrorMessage(`Insufficient settled cash with clearing: You requested $${amount.toFixed(2)} USD, but only $${dbState.account.balances.cash_settled.toFixed(2)} USD of fully settled cash is withdrawable under Reg T.`);
      return;
    }

    const savedAddr = cryptoSettings[selectedCoin];
    if (!savedAddr || savedAddr.trim() === "") {
      setErrorMessage(`Setup Required: Withdrawal rejected. You do not have an address registered for ${selectedCoin} in settings.`);
      return;
    }

    const db = { ...dbState };
    const txId = 'tx_w_crypto_' + Math.random().toString(36).substr(2, 9);
    
    // Debit internal cash balances cleanly
    db.account.balances.cash_settled -= amount;
    db.account.balances.buying_power -= amount;

    const tx: Transaction = {
      id: txId,
      account_id: db.account.id,
      type: 'WITHDRAWAL',
      amount: amount,
      status: 'PENDING',
      timestamp: new Date().toISOString(),
      bankToken: `crypto-${selectedCoin.toLowerCase()}`,
      instantCreditApplied: 0,
      settlesInDays: 1, // Dispatched in overnight batch
      amlHoldDays: 0
    };

    db.transactions.unshift(tx);
    addLog(db, 'SUCCESS', `Crypto Payout Initiated: Disbursed $${amount.toFixed(2)} USD. External target address: ${savedAddr} via ${selectedCoin} coin network.`);
    saveDb(db);
    setDbState(db);
    setSuccessMessage(`Crypto withdrawal requested! Transmitting $${amount.toFixed(2)} value equivalent to external ${selectedCoin} address: ${savedAddr}. Settle completes in next clearing cycle.`);
  };

  const handleWireWithdrawal = (customAmt?: string) => {
    if (!dbState) return;
    setErrorMessage(null);
    setSuccessMessage(null);

    const targetAmt = customAmt || sidebarFundingAmt;
    const amount = parseFloat(targetAmt);
    if (isNaN(amount) || amount <= 0) {
      setErrorMessage("Withdrawal Failed: Please check your amount input.");
      return;
    }

    if (amount > dbState.account.balances.cash_settled) {
      setErrorMessage(`Insufficient settled cash with clearing: You requested $${amount.toFixed(2)} USD, but only $${dbState.account.balances.cash_settled.toFixed(2)} USD is withdrawable.`);
      return;
    }

    if (!wireSettings.bankName || !wireSettings.accountNumber || wireSettings.accountNumber.trim() === "") {
      setErrorMessage("Setup Required: Withdrawal rejected. Please fully configure and lock your Beneficiary banking parameters in the Settings panel.");
      return;
    }

    const db = { ...dbState };
    const txId = 'tx_w_wire_' + Math.random().toString(36).substr(2, 9);
    
    // Debit internal cash balances cleanly
    db.account.balances.cash_settled -= amount;
    db.account.balances.buying_power -= amount;

    const tx: Transaction = {
      id: txId,
      account_id: db.account.id,
      type: 'WITHDRAWAL',
      amount: amount,
      status: 'PENDING',
      timestamp: new Date().toISOString(),
      bankToken: 'wire',
      instantCreditApplied: 0,
      settlesInDays: 1,
      amlHoldDays: 0
    };

    db.transactions.unshift(tx);
    addLog(db, 'SUCCESS', `Wire Payout Queued: Debited US$${amount.toFixed(2)} to clear and wire out to ${wireSettings.bankName} (Acct: ...${wireSettings.accountNumber.slice(-4)}).`);
    saveDb(db);
    setDbState(db);
    setSuccessMessage(`Direct bank wire request of $${amount.toFixed(2)} queued! Outbound dispatch to ${wireSettings.bankName} is scheduled in the next batch.`);
  };

  const handleSaveCryptoWithdrawalAddresses = () => {
    localStorage.setItem('apex_crypto_withdrawal_addresses_v4', JSON.stringify(tempCryptoSettings));
    setCryptoSettings(tempCryptoSettings);
    setSuccessMessage("Identity Ledger Update: Target crypto addresses secured & finalized in account metadata.");
  };

  const handleSaveWireSettings = () => {
    localStorage.setItem('apex_wire_settings_v4', JSON.stringify(tempWireSettings));
    setWireSettings(tempWireSettings);
    setSuccessMessage("Apex Rail Update: Direct wire beneficiary coordinates verified & locked on file.");
  };

  // Plaid setup flow
  const handlePlaidTriggerLink = (onComplete?: () => void) => {
    setPlaidStep('connecting');
    setShowPlaidModal(true);
    setTimeout(() => {
      setPlaidStep('success');
      setTimeout(() => {
        const db = getDb();
        // Update connected bank in local database based on selected bank name
        let mask = '•••• 4291';
        let id = 'bank-1';
        if (plaidSelectedBank.includes('America')) {
          mask = '•••• 8820';
          id = 'bank-2';
        } else if (plaidSelectedBank.includes('Fidelity')) {
          mask = '•••• 1954';
          id = 'bank-3';
        }
        
        db.account.connected_bank = {
          id: id,
          name: plaidSelectedBank,
          mask: mask,
          type: 'Checking'
        };
        
        addLog(db, 'SUCCESS', `Plaid API Link: Authenticated credential locks with ${plaidSelectedBank} (${mask})`);
        saveDb(db);
        refreshState();
        setShowPlaidModal(false);
        if (onComplete) onComplete();
      }, 1500);
    }, 1800);
  };

  if (!dbState) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center font-sans">
        <div className="flex flex-col items-center gap-2">
          <RefreshCw className="h-6 w-6 text-[#A81C24] animate-spin" />
          <p className="text-xs text-slate-500 font-mono">Connecting to TSLA Clearing Hub...</p>
        </div>
      </div>
    );
  }

  const act = dbState.account;
  const portfolio = dbState.portfolio || { tsla_shares: 15.9452, avg_price: 195.00 };

  // Calculate high-fidelity custom metrics in real time
  const currentTotalMarketValue = portfolio.tsla_shares * tslaPrice;
  const currentTotalCostBasisValue = portfolio.tsla_shares * portfolio.avg_price;
  const currentTotalReturn = currentTotalMarketValue - currentTotalCostBasisValue;
  const currentTotalReturnValuePercent = currentTotalCostBasisValue > 0 ? (currentTotalReturn / currentTotalCostBasisValue) * 100 : 0;
  
  // Total portfolio value: cash settled + stock market value. Starts exactly at $12,500.45 when TSLA is 214.50 and cash is 9,080.20!
  const currentPortfolioTotalValue = act.balances.cash_settled + currentTotalMarketValue;

  return (
    <div className="min-h-screen bg-[#F5F7FA] text-[#111827] font-sans selection:bg-red-500/10 selection:text-[#A81C24] flex flex-col pb-12" id="dashboard-canvas">
      


      {/* ========================================================= */}
      {/* PART 1: LANDING PAGE COPY DECK */}
      {/* ========================================================= */}
      {currentPage === 'landing' && (
        <div className="flex-1 flex flex-col bg-white select-text">
          
          {/* Landing Side-Drawer Menu */}
          <AnimatePresence>
            {isLandingSidebarOpen && (
              <>
                {/* Backdrop overlay */}
                <motion.div 
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 0.5 }}
                  exit={{ opacity: 0 }}
                  onClick={() => setIsLandingSidebarOpen(false)}
                  className="fixed inset-0 bg-black z-50 cursor-pointer"
                />
                
                {/* Drawer Panel of 3D solid board design */}
                <motion.div 
                  initial={{ x: '-100%' }}
                  animate={{ x: 0 }}
                  exit={{ x: '-100%' }}
                  transition={{ type: 'spring', damping: 25, stiffness: 220 }}
                  className="fixed top-0 bottom-0 left-0 w-80 bg-white border-r border-slate-200 z-50 shadow-2xl flex flex-col p-6 overflow-y-auto"
                >
                  <div className="flex justify-between items-center pb-4 border-b border-slate-100 select-none">
                    <span className="font-bold text-[#A81C24] uppercase tracking-tight text-sm font-sans flex items-center gap-1.5">
                      <Sparkles className="h-4.5 w-4.5" />
                      <span>TSLA TRADE DESK</span>
                    </span>
                    <button 
                      type="button"
                      onClick={() => setIsLandingSidebarOpen(false)}
                      className="p-1.5 px-2.5 bg-slate-100 hover:bg-slate-200 text-slate-800 rounded-lg text-xs font-bold select-none cursor-pointer transition-colors"
                    >
                      ✕
                    </button>
                  </div>
                  
                  {/* Sidebar Navigation Options */}
                  <div className="flex-1 py-8 space-y-4">
                    <span className="text-[9px] font-mono font-black text-slate-400 uppercase tracking-widest block select-none">Navigation Channels</span>
                    
                    {/* Channel Button Home */}
                    <button
                      type="button"
                      onClick={() => {
                        setLandingActivePage('home');
                        setIsLandingSidebarOpen(false);
                      }}
                      className={`w-full p-3 rounded-xl border text-left font-bold text-xs uppercase tracking-wider flex items-center justify-between transition-all cursor-pointer ${
                        landingActivePage === 'home'
                          ? 'bg-[#A81C24] text-white border-red-500 shadow-sm'
                          : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                      }`}
                    >
                      <span>🏠 Home</span>
                      <span className="text-[10px] font-mono text-slate-400">01</span>
                    </button>

                    {/* Channel Button About Us */}
                    <button
                      type="button"
                      onClick={() => {
                        setLandingActivePage('about');
                        setIsLandingSidebarOpen(false);
                      }}
                      className={`w-full p-3 rounded-xl border text-left font-bold text-xs uppercase tracking-wider flex items-center justify-between transition-all cursor-pointer ${
                        landingActivePage === 'about'
                          ? 'bg-[#A81C24] text-white border-red-500 shadow-sm'
                          : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                      }`}
                    >
                      <span>ℹ️ About Us</span>
                      <span className="text-[10px] font-mono text-slate-400">02</span>
                    </button>

                    {/* Channel Button Contact Us */}
                    <button
                      type="button"
                      onClick={() => {
                        setLandingActivePage('contact');
                        setIsLandingSidebarOpen(false);
                      }}
                      className={`w-full p-3 rounded-xl border text-left font-bold text-xs uppercase tracking-wider flex items-center justify-between transition-all cursor-pointer ${
                        landingActivePage === 'contact'
                          ? 'bg-[#A81C24] text-white border-red-500 shadow-sm'
                          : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                      }`}
                    >
                      <span>✉️ Contact Us</span>
                      <span className="text-[10px] font-mono text-slate-400">03</span>
                    </button>

                    <div className="h-px bg-slate-200 my-6" />

                    <span className="text-[9px] font-mono font-black text-slate-400 uppercase tracking-widest block select-none">Market Interaction</span>

                    {/* Live price view */}
                    <button
                      type="button"
                      onClick={() => {
                        setCurrentPage('dashboard');
                        setIsLandingSidebarOpen(false);
                      }}
                      className="w-full p-3 bg-slate-900 hover:bg-slate-800 text-white rounded-xl text-left font-bold text-xs uppercase tracking-wider flex items-center justify-between transition-all cursor-pointer"
                    >
                      <span>📈 Real-Time TSLA Price</span>
                      <ArrowRight className="h-4 w-4" />
                    </button>

                    {/* Open account action */}
                    <button
                      type="button"
                      onClick={() => {
                        setCurrentPage('onboarding');
                        setOnboardingStep(1);
                        setIsLandingSidebarOpen(false);
                      }}
                      className="w-full p-3 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-left font-bold text-xs uppercase tracking-wider flex items-center justify-between transition-all cursor-pointer"
                    >
                      <span>⚡ Open Trading Wallet</span>
                      <Check className="h-4 w-4" />
                    </button>
                  </div>

                  <div className="pt-4 border-t border-slate-150 select-none text-center">
                    <p className="text-[9px] font-mono text-slate-400">APEX LEDGER TECHNOLOGY CORP</p>
                    <p className="text-[8px] font-mono text-slate-300">CALIFORNIA | REVISION 2026</p>
                  </div>
                </motion.div>
              </>
            )}
          </AnimatePresence>

          {/* Component 1: Global Navigation Header with 3D tactile Menu triggers */}
          <header className="sticky top-0 z-40 bg-[#0f172a] text-white px-4 md:px-8 py-4 flex items-center justify-between shadow-sm select-none">
            <div className="flex items-center gap-3">
              <button 
                type="button"
                onClick={() => setIsLandingSidebarOpen(true)}
                className="p-1.5 px-3 bg-white text-slate-900 rounded-xl font-bold text-xs flex items-center gap-1.5 transition-all cursor-pointer font-sans shadow-sm hover:bg-slate-50"
              >
                <Menu className="h-4 w-4" />
                <span>MENU</span>
              </button>
              
              {/* Left Hand: Corporate logo */}
              <div className="flex items-center gap-3 select-none">
                <div className="h-9 w-9 rounded-xl bg-slate-950 border border-emerald-500/40 flex items-center justify-center shadow-inner shrink-0 select-none relative overflow-hidden">
                  <div className="absolute inset-0 bg-gradient-to-br from-emerald-500/20 to-transparent" />
                  <svg className="h-5.5 w-5.5 text-emerald-400 relative z-10" viewBox="0 0 32 32" fill="none" xmlns="http://www.w3.org/2000/svg">
                    <path d="M16 3L28 10V22L16 29L4 22V10L16 3Z" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                    <path d="M16 8V24" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"/>
                    <path d="M11 13H21" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"/>
                    <path d="M8 18H24" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"/>
                  </svg>
                </div>
                <div className="hidden sm:block">
                  <span className="font-sans font-black text-sm tracking-tight block uppercase text-white">
                    YieldMax <span className="text-emerald-400 font-light font-sans">FX</span>
                  </span>
                  <span className="text-[9px] font-mono tracking-widest text-emerald-400 opacity-90 font-medium uppercase mt-0.5 block">
                    High-Yield Stocks & FX
                  </span>
                </div>
              </div>

              {/* Quick Horizontal Desktop Navigation Channels */}
              <div className="hidden md:flex items-center gap-6 ml-6 font-sans text-xs font-bold uppercase tracking-wider">
                <button 
                  type="button"
                  onClick={() => setLandingActivePage('home')} 
                  className={`hover:text-emerald-250 transition-colors cursor-pointer ${landingActivePage === 'home' ? 'text-white border-b border-white pb-0.5' : 'text-slate-300'}`}
                >
                  Home
                </button>
                <button 
                  type="button"
                  onClick={() => setLandingActivePage('about')} 
                  className={`hover:text-emerald-250 transition-colors cursor-pointer ${landingActivePage === 'about' ? 'text-white border-b border-white pb-0.5' : 'text-slate-400'}`}
                >
                  About Us
                </button>
                <button 
                  type="button"
                  onClick={() => setLandingActivePage('contact')} 
                  className={`hover:text-emerald-250 transition-colors cursor-pointer ${landingActivePage === 'contact' ? 'text-white border-b border-white pb-0.5' : 'text-slate-400'}`}
                >
                  Contact Us
                </button>
              </div>
            </div>
            
            <div className="flex items-center gap-1 sm:hidden">
              <span className="font-extrabold text-sm tracking-tight uppercase leading-none font-sans">YieldMax FX</span>
            </div>

            <div className="font-extrabold text-white tracking-tight uppercase font-sans text-sm hidden sm:block absolute left-1/2 -translate-x-1/2 select-none opacity-0 pointer-events-none">
              Logo Spacer
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  setCurrentPage('login');
                  setLoginErrorMessage('');
                }}
                className="px-4 py-2 bg-white/10 hover:bg-white/20 border border-white/20 rounded-xl font-bold font-sans text-[11px] uppercase tracking-wider text-white transition-all cursor-pointer"
              >
                SIGN IN
              </button>
              <button
                type="button"
                onClick={() => {
                  setCurrentPage('onboarding');
                  setOnboardingStep(1);
                }}
                className="px-4 py-2 bg-white hover:bg-slate-100 rounded-xl font-bold font-sans text-[11px] uppercase tracking-wider text-emerald-700 transition-all shadow-sm cursor-pointer"
              >
                GET STARTED
              </button>
            </div>
          </header>

          {/* DYNAMIC SUBSECTION RENDERING */}

          {landingActivePage === 'home' && (
            <>
              {/* Component 2: Hero Section with clean modern image and buttons */}
              <div className="bg-[#A81C24] text-white overflow-hidden py-12 md:py-20 relative px-4 md:px-8 border-b border-slate-200">
                <div className="max-w-7xl mx-auto grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
                  
                  {/* Hero Copy Column */}
                  <div className="lg:col-span-12 xl:col-span-7 space-y-6">
                    <div className="inline-flex items-center gap-1.5 bg-red-950/40 text-red-105 border border-red-400/20 px-3.5 py-1 rounded-full font-mono text-[10px] uppercase font-bold tracking-wider select-none">
                      <span className="animate-pulse bg-emerald-400 h-2 w-2 rounded-full inline-block" />
                      <span>Instant Fractional Trading</span>
                    </div>
                    
                    <h1 className="text-2xl sm:text-3xl md:text-4xl lg:text-5xl font-extrabold text-white leading-tight tracking-tight uppercase font-sans">
                      Own Tesla Shares with Zero Commissions
                    </h1>
                    
                    <p className="text-sm sm:text-base md:text-md text-red-105 font-medium max-w-2xl leading-relaxed font-sans">
                      Invest in the future of mobility with as little as $1. A focused, high-performance platform for TSLA stock, built with institutional-grade security for serious, single-stock wealth building.
                    </p>
                    
                    <div className="flex flex-col sm:flex-row gap-4 pt-4">
                      <button
                        type="button"
                        onClick={() => {
                          setCurrentPage('onboarding');
                          setOnboardingStep(1);
                        }}
                        className="px-8 py-4 bg-white hover:bg-slate-50 text-slate-900 border border-slate-100 shadow-sm transition-all rounded-xl text-center cursor-pointer font-bold uppercase tracking-wider text-xs font-sans"
                      >
                        Get Started Instantly
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setCurrentPage('dashboard');
                        }}
                        className="px-8 py-4 bg-[#A81C24] hover:bg-red-700 text-white border border-red-500 shadow-sm transition-all rounded-xl text-center cursor-pointer font-bold uppercase tracking-wider text-xs font-sans"
                      >
                        View Real-Time $TSLA Price
                      </button>
                    </div>
                    
                    <p className="text-[10px] text-red-200/90 font-mono italic select-none pt-2 font-bold tracking-wider">
                      ★ BUILT FOR PRECISION AND CLARITY. JOIN MILLIONS OF FOCUSED INVESTORS.
                    </p>
                  </div>

                  {/* Image Container Column - Clean modern container */}
                  <div className="lg:col-span-12 xl:col-span-5 relative w-full flex justify-center pt-6 xl:pt-0">
                    <div className="w-full max-w-md bg-white border border-slate-150 rounded-3xl p-3 shadow-lg hover:scale-[1.02] transition-all duration-500 relative overflow-hidden group">
                      <div className="aspect-[4/3] rounded-2xl overflow-hidden relative bg-slate-900 border border-slate-800">
                        <img 
                          src="/src/assets/images/tesla_holding_1781371029055.jpg" 
                          alt="Modern Tesla Vehicle Interface" 
                          referrerPolicy="no-referrer"
                          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-[4000ms]"
                        />
                        <div className="absolute inset-0 bg-gradient-to-t from-red-950/70 via-transparent to-transparent pointer-events-none" />
                        <div className="absolute bottom-4 left-4 right-4 bg-slate-950/80 backdrop-blur-md border border-white/10 p-2.5 rounded-xl text-[9px] text-slate-300 select-none flex justify-between items-center font-sans font-medium uppercase">
                          <div>
                            <span className="font-bold text-white block">Visual Asset: Model S Platform</span>
                            <span>Source: Apex Direct Clearance Registry</span>
                          </div>
                          <span className="text-emerald-400 font-bold tracking-wider">● LIVE POWER</span>
                        </div>
                      </div>
                    </div>
                  </div>

                </div>
              </div>

              {/* Component 3: "Why Choose Us" Features styled with clean modern cards */}
              <div className="bg-slate-50 py-14 md:py-20 px-4 md:px-8 border-b border-slate-200">
                <div className="max-w-7xl mx-auto space-y-12">
                  <div className="text-center space-y-3 select-none">
                    <h2 className="text-2xl md:text-3xl font-bold text-slate-900 tracking-tight uppercase font-sans">
                      Why Choose TSLA Trade?
                    </h2>
                    <div className="w-16 h-1 mt-1 bg-[#A81C24] mx-auto rounded-full" />
                    <p className="text-xs text-slate-500 font-mono uppercase tracking-widest mt-2">Precision built for direct fractional equity</p>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-3 gap-8 md:gap-10 pt-4">
                    {/* Feature Row 1 */}
                    <div className="bg-white border border-slate-200 p-6 rounded-2xl shadow-sm hover:shadow-md hover:scale-[1.01] transition-all flex flex-col justify-between space-y-5">
                      <div className="space-y-3.5">
                        <div className="h-11 w-11 rounded-xl bg-red-50 text-[#A81C24] flex items-center justify-center font-bold">
                          <Activity className="h-5 w-5 text-[#A81C24]" />
                        </div>
                        <div className="space-y-1">
                          <h4 className="font-bold text-[#111827] text-sm uppercase tracking-wider font-sans">
                            Focused Performance
                          </h4>
                          <p className="text-xs text-slate-600 font-light leading-relaxed font-sans">
                            We've streamlined the trading process specifically for TSLA, with instant execution and direct underlying clearing partnership.
                          </p>
                        </div>
                      </div>
                      <a href="#" onClick={(e) => { e.preventDefault(); setLandingActivePage('about'); }} className="text-xs font-bold text-[#A81C24] hover:text-red-800 underline flex items-center gap-1 cursor-pointer select-none font-sans">
                        <span>Learn more</span>
                        <span>➔</span>
                      </a>
                    </div>

                    {/* Feature Row 2 */}
                    <div className="bg-white border border-slate-200 p-6 rounded-2xl shadow-sm hover:shadow-md hover:scale-[1.01] transition-all flex flex-col justify-between space-y-5">
                      <div className="space-y-3.5">
                        <div className="h-11 w-11 rounded-xl bg-red-50 text-[#A81C24] flex items-center justify-center font-bold">
                          <TrendingUp className="h-5 w-5 text-[#A81C24]" />
                        </div>
                        <div className="space-y-1">
                          <h4 className="font-bold text-[#111827] text-sm uppercase tracking-wider font-sans">
                            Trade Fractional Block
                          </h4>
                          <p className="text-xs text-slate-600 font-light leading-relaxed font-sans">
                            Invest absolute dollar amounts. Settle instantly. Maximize capital utilization with premium high-trust wire routing.
                          </p>
                        </div>
                      </div>
                      <a href="#" onClick={(e) => { e.preventDefault(); setLandingActivePage('about'); }} className="text-xs font-bold text-[#A81C24] hover:text-red-800 underline flex items-center gap-1 cursor-pointer select-none font-sans">
                        <span>Read about mechanics</span>
                        <span>➔</span>
                      </a>
                    </div>

                    {/* Feature Row 3 */}
                    <div className="bg-white border border-slate-200 p-6 rounded-2xl shadow-sm hover:shadow-md hover:scale-[1.01] transition-all flex flex-col justify-between space-y-5">
                      <div className="space-y-3.5">
                        <div className="h-11 w-11 rounded-xl bg-red-50 text-[#A81C24] flex items-center justify-center font-bold">
                          <Percent className="h-5 w-5 text-[#A81C24]" />
                        </div>
                        <div className="space-y-1">
                          <h4 className="font-bold text-[#111827] text-sm uppercase tracking-wider font-sans">
                            Direct Bank Link
                          </h4>
                          <p className="text-xs text-slate-600 font-light leading-relaxed font-sans">
                            Open an account quickly, link checking accounts instantly, and access real-time trading power within under 5 minutes.
                          </p>
                        </div>
                      </div>
                      <a href="#" onClick={(e) => { e.preventDefault(); setCurrentPage('onboarding'); setOnboardingStep(1); }} className="text-xs font-bold text-[#A81C24] hover:text-red-800 underline flex items-center gap-1 cursor-pointer select-none font-sans">
                        <span>Open account now</span>
                        <span>➔</span>
                      </a>
                    </div>
                  </div>
                </div>
              </div>
            </>
          )}

          {/* ABOUT US SCREEN */}
          {landingActivePage === 'about' && (
            <div className="max-w-7xl mx-auto py-12 md:py-16 px-4 md:px-8 space-y-12 select-text">
              <div className="relative p-6 md:p-10 bg-gradient-to-br from-[#A81C24] to-red-950 text-white rounded-3xl border border-red-500 shadow-md overflow-hidden">
                <div className="relative z-10 space-y-4">
                  <div className="inline-block bg-white/10 backdrop-blur-md text-white border border-white/20 px-3.5 py-1 rounded-full text-[10px] font-semibold uppercase tracking-widest">
                    Section 02 // Core Protocol
                  </div>
                  <h1 className="text-2xl md:text-3xl font-extrabold uppercase tracking-tight font-sans">
                    Our Heritage & Direct Custody Core
                  </h1>
                  <p className="text-sm md:text-base text-red-100 max-w-3xl leading-relaxed font-semibold">
                    TSLA Trade was engineered specifically to solve the retail fragmentation problem. Our unified fractional clearing engine links directly with regulated counterparties to ensure instant, zero-commission allocations of genuine shares.
                  </p>
                </div>
              </div>
              
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-stretch font-sans">
                {/* Narrative block */}
                <div className="lg:col-span-12 xl:col-span-7 bg-white border border-slate-200 p-8 rounded-3xl shadow-sm flex flex-col justify-between">
                  <div className="space-y-6">
                    <h3 className="text-lg font-bold text-slate-900 uppercase tracking-tight border-b border-slate-100 pb-3 font-sans">
                      The Sovereign Allocation Strategy
                    </h3>
                    <div className="space-y-4 text-xs text-slate-600 leading-relaxed font-sans font-normal">
                      <p>
                        In legacy equities markets, retail investors are typically subjected to delayed batch-settlements, obscure broker fees, and platform volatility. TSLA Trade operates on a high-speed direct clearing framework, allocating economic share ownership fractions dynamically across our global bank ledgers.
                      </p>
                      <p>
                        Each fractional share is completely backed by corresponding underlying TSLA assets stored securely in specialized institutional vaults. This bypasses structural overhead fees and guarantees full liquidity sweeps for immediate ACH or Wire liquidation.
                      </p>
                    </div>
                  </div>
                  
                  {/* Highlights */}
                  <div className="grid grid-cols-2 gap-4 pt-8 font-sans">
                    <div className="p-4 bg-slate-50 border border-slate-200 rounded-2xl shadow-sm space-y-1">
                      <span className="text-lg">🏆</span>
                      <h5 className="font-bold text-xs text-slate-900 uppercase font-sans">Registered Custody</h5>
                      <span className="text-[10px] text-slate-500 font-mono">Continuous Book Verification</span>
                    </div>
                    <div className="p-4 bg-slate-50 border border-slate-200 rounded-2xl shadow-sm space-y-1 font-sans">
                      <span className="text-lg">🏎️</span>
                      <h5 className="font-bold text-xs text-slate-900 uppercase font-sans">California Lab</h5>
                      <span className="text-[10px] text-slate-500 font-mono">Algorithmic Ledger Auditing</span>
                    </div>
                  </div>
                </div>

                {/* Styled Image block */}
                <div className="lg:col-span-12 xl:col-span-5 flex flex-col bg-white border border-slate-200 p-3 rounded-3xl shadow-md">
                  <div className="flex-1 overflow-hidden rounded-2xl border border-slate-100 relative group aspect-video xl:aspect-auto">
                    <img 
                      src="/src/assets/images/about_us_heritage_1781381165609.jpg" 
                      alt="Corporate Office Heritage" 
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover transition-transform duration-500 hover:scale-[1.03]"
                    />
                    <div className="absolute inset-x-0 bottom-0 bg-slate-950/80 backdrop-blur-md border-t border-white/10 p-3 text-[10px] text-slate-350 font-mono">
                      <span className="font-bold text-white block uppercase text-[10px]">San Francisco Showroom</span>
                      <span>Operational Hub & Wealth Research Centre</span>
                    </div>
                  </div>
                </div>
              </div>

              {/* Core metrics */}
              <div className="bg-[#A81C24] text-white border border-red-500 p-6 md:p-10 rounded-3xl shadow-md space-y-6">
                <h3 className="text-sm font-bold uppercase tracking-wider text-center font-sans">
                  Apex Ledger Parameters
                </h3>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-6 text-slate-900 font-sans">
                  <div className="p-5 bg-white border border-slate-150 rounded-2xl shadow-sm">
                    <span className="text-xl font-mono font-bold text-[#A81C24] block">$4.2B+</span>
                    <span className="text-xs font-bold uppercase mt-1 block">Volume Cleared</span>
                    <p className="text-[11px] text-slate-500 mt-1 font-light leading-relaxed">Secured across physical fractional asset nodes globally.</p>
                  </div>
                  <div className="p-5 bg-white border border-slate-150 rounded-2xl shadow-sm">
                    <span className="text-xl font-mono font-bold text-[#A81C24] block">&lt; 10ms</span>
                    <span className="text-xs font-bold uppercase mt-1 block">Execution Speed</span>
                    <p className="text-[11px] text-slate-500 mt-1 font-light leading-relaxed">Direct market integration for lightning high-volume fills.</p>
                  </div>
                  <div className="p-5 bg-white border border-slate-150 rounded-2xl shadow-sm">
                    <span className="text-xl font-mono font-bold text-[#A81C24] block">100% SEC</span>
                    <span className="text-xs font-bold uppercase mt-1 block">Underlying Backing</span>
                    <p className="text-[11px] text-slate-500 mt-1 font-light leading-relaxed">SIPC coverage limits maintain portfolio insurance integrity.</p>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* CONTACT US SCREEN */}
          {landingActivePage === 'contact' && (
            <div className="max-w-7xl mx-auto py-12 md:py-16 px-4 md:px-8 space-y-12 select-text">
              <div className="text-center space-y-3">
                <span className="text-xs font-semibold text-[#A81C24] uppercase tracking-wider bg-red-50 border border-red-100 px-3.5 py-1 rounded-full">
                  Active Support Node // Security Handshake
                </span>
                <h1 className="text-2xl md:text-3xl font-extrabold text-slate-900 tracking-tight uppercase leading-none">
                  Direct Support & Help Desk
                </h1>
                <p className="text-xs text-slate-400 font-mono uppercase tracking-widest leading-none">
                  SECURE CLIENT COMMUNIQUÉ SUPPORT DESK
                </p>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-stretch">
                {/* Physical details + Image column */}
                <div className="lg:col-span-12 xl:col-span-5 flex flex-col space-y-8">
                  {/* Clean Image Frame */}
                  <div className="bg-white border border-slate-200 p-3 rounded-3xl shadow-md flex-1 flex flex-col justify-center">
                    <div className="flex-1 overflow-hidden rounded-2xl border border-slate-100 relative group aspect-video xl:aspect-auto xl:h-72">
                      <img 
                        src="/src/assets/images/contact_hq_center_1781381180614.jpg" 
                        alt="Silicon Valley Headquarters" 
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-cover transition-transform duration-500 hover:scale-105"
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-slate-950/80 via-transparent to-transparent pointer-events-none" />
                      <div className="absolute bottom-4 left-4 right-4 bg-slate-900/90 border border-slate-800 p-3 rounded-xl font-mono text-[9px] text-slate-350 select-none">
                        <span className="font-bold text-white block uppercase">Corporate Headquarters</span>
                        <span>California Technology Center & Clearing Hub</span>
                      </div>
                    </div>
                  </div>

                  {/* Physical locations */}
                  <div className="bg-white border border-slate-200 p-6 rounded-3xl shadow-sm space-y-4">
                    <h4 className="font-bold text-[#111827] text-xs uppercase tracking-wider font-sans border-b border-slate-100 pb-2 flex items-center gap-1.5 select-none">
                      <span className="text-sm">📍</span>
                      <span>Primary Physical Hubs</span>
                    </h4>
                    <div className="space-y-3.5 text-xs text-slate-600 font-sans leading-relaxed font-sans">
                      <div>
                        <strong className="text-slate-900 block font-bold uppercase text-[10px]">Austin Clearance HQ:</strong>
                        <span>One Tesla Drive, Austin, Texas, USA</span>
                      </div>
                      <div>
                        <strong className="text-slate-900 block font-bold uppercase text-[10px]">California Engineering Lab:</strong>
                        <span>Palo Alto Research Core, California, USA</span>
                      </div>
                      <div>
                        <strong className="text-slate-900 block font-bold uppercase text-[10px]">Direct Regulatory Inquiries:</strong>
                        <a href="mailto:regulatory@tslatrade.co.uk" className="text-[#A81C24] font-semibold underline">regulatory@tslatrade.co.uk</a>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Secure Form column */}
                <div className="lg:col-span-12 xl:col-span-7 bg-white border border-slate-200 p-6 md:p-8 rounded-3xl shadow-md flex flex-col justify-between">
                  {contactSubmitted ? (
                    <motion.div 
                      initial={{ scale: 0.98, opacity: 0 }}
                      animate={{ scale: 1, opacity: 1 }}
                      className="my-auto text-center space-y-6 py-12"
                    >
                      <div className="h-16 w-16 bg-emerald-50 text-emerald-600 rounded-full flex items-center justify-center text-3xl mx-auto shadow-sm animate-bounce">
                        ✓
                      </div>
                      <div className="space-y-2">
                        <span className="text-[10px] font-mono font-bold text-slate-500 bg-slate-150 px-2.5 py-1 rounded uppercase">
                          Receipt Authenticated
                        </span>
                        <h3 className="text-xl font-bold text-slate-900 uppercase tracking-tight">Ticket Registered</h3>
                        <p className="text-xs text-slate-500 max-w-md mx-auto leading-relaxed font-light">
                          Your direct trading advisement ticket has been committed to our clearing database queue. A licensed specialist will respond inside minor business windows.
                        </p>
                      </div>

                      {/* Receipt token */}
                      <div className="max-w-md mx-auto bg-slate-50 border border-slate-200 p-4 rounded-2xl shadow-sm text-left text-xs font-mono space-y-2 font-sans">
                        <div className="flex justify-between border-b border-slate-200 pb-2 select-none">
                          <span className="text-slate-400 font-bold uppercase text-[9px]">LEDGER SECURITY RECEIPT</span>
                          <span className="text-red-700 font-extrabold uppercase text-[9px]">● PENDING REVIEW</span>
                        </div>
                        <div className="flex justify-between">
                          <span>Ticket Reference:</span>
                          <strong className="text-slate-900 text-right select-all font-sans font-bold">{contactTicketId}</strong>
                        </div>
                        <div className="flex justify-between">
                          <span>Sender Profile:</span>
                          <strong className="text-slate-800 text-right">{contactName}</strong>
                        </div>
                        <div className="flex justify-between">
                          <span>Inquiry Segment:</span>
                          <strong className="text-slate-800 uppercase text-right">{contactCategory}</strong>
                        </div>
                        <div className="flex justify-between">
                          <span>Secure Node:</span>
                          <strong className="text-emerald-700 text-right">SEC-CLEAR-98</strong>
                        </div>
                      </div>

                      <button
                        type="button"
                        onClick={() => {
                          setContactSubmitted(false);
                          setContactName('');
                          setContactEmail('');
                          setContactMessage('');
                        }}
                        className="px-6 py-2.5 bg-[#A81C24] hover:bg-red-700 text-white rounded-xl text-xs font-[#A81C24] transition-all uppercase cursor-pointer relative shadow-sm hover:scale-[1.01]"
                      >
                        Open New Support Envelope
                      </button>
                    </motion.div>
                  ) : (
                    <div className="space-y-6">
                      <div className="border-b border-slate-100 pb-4 select-none">
                        <h3 className="text-lg font-bold text-slate-900 uppercase tracking-tight font-sans">Secure Dispatch Comm</h3>
                        <p className="text-xs text-slate-400 font-light mt-1 font-sans">Direct encrypted support core index. Checked constantly.</p>
                      </div>

                      <form
                        onSubmit={(e) => {
                          e.preventDefault();
                          setContactLoading(true);
                          setTimeout(() => {
                            const newId = 'TSLA-TKT-' + Math.floor(100+Math.random()*900) + '-' + Math.random().toString(36).substring(4,8).toUpperCase();
                            setContactTicketId(newId);
                            setContactLoading(false);
                            setContactSubmitted(true);
                          }, 1000);
                        }}
                        className="space-y-4 text-xs font-sans"
                      >
                        {/* Selector */}
                        <div className="space-y-2 select-none">
                          <span className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider font-mono">1. Select Clearing Topic</span>
                          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 font-mono">
                            {[
                              { id: 'general', label: 'General Desk' },
                              { id: 'regulatory', label: 'SEC/Reg T' },
                              { id: 'wire', label: 'Wire clearance' },
                              { id: 'banking', label: 'ACH Sweep' }
                            ].map((cat) => (
                              <button
                                key={cat.id}
                                type="button"
                                onClick={() => setContactCategory(cat.id)}
                                className={`p-2.5 rounded-xl border text-center text-[9px] font-semibold uppercase transition-all cursor-pointer ${
                                  contactCategory === cat.id
                                    ? 'bg-[#A81C24] text-white border-red-500 shadow-sm'
                                    : 'bg-slate-50 text-slate-600 border-slate-205 hover:border-slate-300 hover:bg-white'
                                }`}
                              >
                                {cat.label}
                              </button>
                            ))}
                          </div>
                        </div>

                        {/* Text controls */}
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                          <div className="space-y-1">
                            <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider select-none font-mono">2. Full Legal Name</label>
                            <input
                              type="text"
                              required
                              placeholder="e.g. Samuel Reed"
                              value={contactName}
                              onChange={(e) => setContactName(e.target.value)}
                              className="w-full bg-slate-50 border border-slate-200 focus:bg-white px-3.5 py-3 text-slate-900 rounded-xl focus:border-[#A81C24] focus:outline-none transition-all focus:ring-1 focus:ring-[#A81C24]"
                            />
                          </div>
                          <div className="space-y-1">
                            <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider select-none font-mono">3. Return Email Coordinate</label>
                            <input
                              type="email"
                              required
                              placeholder="samuel@example.com"
                              value={contactEmail}
                              onChange={(e) => setContactEmail(e.target.value)}
                              className="w-full bg-slate-50 border border-slate-200 focus:bg-white px-3.5 py-3 text-slate-900 rounded-xl focus:border-[#A81C24] focus:outline-none transition-all focus:ring-1 focus:ring-[#A81C24]"
                            />
                          </div>
                        </div>

                        <div className="space-y-1">
                          <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider select-none font-mono">4. Statement of Advice Message</label>
                          <textarea
                            required
                            rows={4}
                            placeholder="Detail your operational query, wire escrow reference code, or clearing limit request..."
                            value={contactMessage}
                            onChange={(e) => setContactMessage(e.target.value)}
                            className="w-full bg-slate-50 border border-slate-200 focus:bg-white px-3.5 py-3 text-slate-900 rounded-xl focus:border-[#A81C24] focus:outline-none transition-all focus:ring-1 focus:ring-[#A81C24]"
                          />
                        </div>

                        <button
                          type="submit"
                          disabled={contactLoading}
                          className="w-full select-none py-3.5 px-4 bg-slate-900 hover:bg-black disabled:bg-slate-300 text-white font-bold rounded-xl text-xs transition-colors flex items-center justify-center gap-2 uppercase tracking-wider cursor-pointer mt-2 shadow-sm"
                        >
                          {contactLoading ? (
                            <>
                              <RefreshCw className="h-4 w-4 animate-spin" />
                              <span>Dispatching Sec Package...</span>
                            </>
                          ) : (
                            <>
                              <Send className="h-4 w-4" />
                              <span>Commit Support Advice Ticket</span>
                            </>
                          )}
                        </button>
                      </form>
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}

          <div className="h-16" />

          {/* Component 4: Sticky Onboarding Footer with elegant button element */}
          <div className="fixed bottom-0 inset-x-0 z-40 bg-white border-t border-slate-100 py-3.5 px-4 md:px-8 shadow-md flex items-center justify-between select-none">
            <span className="text-[11px] font-mono text-slate-500 font-bold tracking-tight uppercase">
              SEC Registered Reg T partner: <strong className="text-slate-800 font-bold">tslatrade.co.uk</strong>
            </span>
            <button
              type="button"
              onClick={() => {
                setCurrentPage('onboarding');
                setOnboardingStep(1);
              }}
              className="px-5 py-2.5 bg-slate-900 hover:bg-slate-800 text-white rounded-xl font-bold text-xs flex items-center gap-1.5 transition-all cursor-pointer font-sans uppercase shadow-sm"
            >
              Open Account Now
            </button>
          </div>
        </div>
      )}

      {/* ========================================================= */}
      {/* PART 2: AUTHENTICATION & ONBOARDING COPY DECK */}
      {/* ========================================================= */}
      {currentPage === 'onboarding' && (
        <div className="flex-1 flex flex-col bg-slate-50 select-text pb-20">
          <header className="sticky top-0 z-40 bg-white border-b border-slate-200 px-4 md:px-8 py-4 flex items-center justify-between select-none font-sans">
            <button
              onClick={() => setCurrentPage('landing')}
              className="flex items-center gap-1.5 text-xs font-mono font-bold text-emerald-600 hover:text-emerald-800 uppercase cursor-pointer"
            >
              <span>➔</span>
              <span>Back to Landing</span>
            </button>
            
            <div className="flex items-center gap-2 select-none">
              <div className="h-7 w-7 rounded-lg bg-slate-950 border border-emerald-500/40 flex items-center justify-center shadow-inner shrink-0 relative overflow-hidden">
                <div className="absolute inset-0 bg-gradient-to-br from-emerald-500/15 to-transparent" />
                <svg className="h-4.5 w-4.5 text-emerald-500 relative z-10" viewBox="0 0 32 32" fill="none" xmlns="http://www.w3.org/2000/svg">
                  <path d="M16 3L28 10V22L16 29L4 22V10L16 3Z" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"/>
                  <path d="M16 8V24" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round"/>
                  <path d="M11 13H21" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round"/>
                  <path d="M8 18H24" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round"/>
                </svg>
              </div>
              <div className="text-left font-sans font-black text-xs tracking-tight uppercase text-slate-900">
                YieldMax <span className="text-emerald-600 font-light font-sans font-black">FX</span>
              </div>
            </div>

            <span className="text-[10px] uppercase font-bold text-slate-400 font-mono tracking-widest bg-slate-100 border border-slate-200 px-2.5 py-0.5 rounded-full select-none">
              STEP {onboardingStep} OF 3
            </span>
          </header>

          <div className="flex-grow py-10 px-4 flex items-center justify-center">
            <div className="max-w-md w-full bg-white rounded-3xl border border-slate-200 shadow-xl overflow-hidden font-sans">
              
              <div className="p-6 pb-4 border-b border-slate-100 bg-slate-50/50 relative select-none">
                <span className="text-[9px] font-bold text-slate-400 uppercase tracking-widest font-mono">
                  STEP {onboardingStep} OF 3
                </span>
                
                {onboardingStep === 1 && (
                  <>
                    <h2 className="text-xl font-black text-slate-900 tracking-tight leading-none mt-1 uppercase font-sans">
                      Create your trading profile
                    </h2>
                    <p className="text-xs text-slate-500 font-light mt-1.5 leading-normal">
                      Enter your primary details to initialize your introduce-brokerage node.
                    </p>
                  </>
                )}

                {onboardingStep === 2 && (
                  <>
                    <h2 className="text-xl font-black text-slate-900 tracking-tight leading-none mt-1 uppercase font-sans">
                      Verify your identity
                    </h2>
                    <p className="text-xs text-slate-500 font-light mt-1.5 leading-normal">
                      Federal regulations require secure identity checks to prevent fraud and cross-border unauthorized market activity.
                    </p>
                  </>
                )}

                {onboardingStep === 3 && (
                  <>
                    <h2 className="text-xl font-black text-slate-900 tracking-tight leading-none mt-1 uppercase font-sans">
                      Link your bank account
                    </h2>
                    <p className="text-xs text-slate-500 font-light mt-1.5 leading-normal">
                      Connect your financial institution to process seamless deposits and immediate TSLA trading power.
                    </p>
                  </>
                )}
              </div>

              <div className="p-6 space-y-4">
                
                {onboardingStep === 1 && (
                  <form onSubmit={(e) => { 
                    e.preventDefault(); 
                    localStorage.setItem('apex_onboarded_email', onboardingEmail);
                    localStorage.setItem('apex_onboarded_password', onboardingPassword);
                    localStorage.setItem('apex_onboarded_name', `${onboardingFirstName} ${onboardingLastName}`);
                    setOnboardingStep(2); 
                  }} className="space-y-4">
                    <div className="grid grid-cols-2 gap-3.5">
                      <div className="space-y-1">
                        <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider select-none font-mono">Legal First Name</label>
                        <input
                          type="text"
                          required
                          placeholder="e.g., John"
                          value={onboardingFirstName}
                          onChange={(e) => setOnboardingFirstName(e.target.value)}
                          className="w-full px-3.5 py-2.5 border border-slate-250 bg-white text-slate-900 rounded-xl text-xs focus:outline-none focus:border-[#A81C24] transition-colors"
                        />
                      </div>
                      <div className="space-y-1">
                        <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider select-none font-mono">Legal Last Name</label>
                        <input
                          type="text"
                          required
                          placeholder="e.g., Doe"
                          value={onboardingLastName}
                          onChange={(e) => setOnboardingLastName(e.target.value)}
                          className="w-full px-3.5 py-2.5 border border-slate-250 bg-white text-slate-900 rounded-xl text-xs focus:outline-none focus:border-[#A81C24] transition-colors"
                        />
                      </div>
                    </div>

                    <div className="space-y-1">
                      <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider select-none font-mono">Email Address</label>
                      <input
                        type="email"
                        required
                        placeholder="name@example.com"
                        value={onboardingEmail}
                        onChange={(e) => setOnboardingEmail(e.target.value)}
                        className="w-full px-3.5 py-2.5 border border-slate-250 bg-white text-slate-900 rounded-xl text-xs focus:outline-none focus:border-[#A81C24] transition-colors"
                      />
                    </div>

                    <div className="space-y-1">
                      <div className="flex justify-between items-center select-none font-mono">
                        <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider">Create Password</label>
                        <button
                          type="button"
                          onClick={() => setOnboardingShowPassword(prev => !prev)}
                          className="text-[#2563EB] hover:text-blue-800 text-[10px] font-bold"
                        >
                          {onboardingShowPassword ? 'Hide' : 'Show'}
                        </button>
                      </div>
                      <input
                        type={onboardingShowPassword ? 'text' : 'password'}
                        required
                        placeholder="••••••••"
                        value={onboardingPassword}
                        onChange={(e) => setOnboardingPassword(e.target.value)}
                        className="w-full px-3.5 py-2.5 border border-slate-250 bg-white text-slate-900 rounded-xl text-xs focus:outline-none focus:border-[#A81C24] transition-colors font-mono"
                      />
                    </div>

                    <div className="pt-2 select-none">
                      <button
                        type="submit"
                        className="w-full py-3.5 bg-black hover:bg-slate-900 text-white font-black rounded-full text-xs uppercase tracking-widest transition-colors shadow-md text-center active:scale-95 cursor-pointer font-sans"
                      >
                        Continue to Verification
                      </button>
                    </div>

                    <div className="text-center pt-2 select-none font-sans">
                      <span className="text-slate-400 text-xs">Already have an account? </span>
                      <button 
                        type="button"
                        onClick={() => {
                          setCurrentPage('login');
                          setLoginErrorMessage('');
                        }}
                        className="text-[#2563EB] hover:text-blue-700 text-xs font-bold underline cursor-pointer"
                      >
                        Log In
                      </button>
                    </div>
                  </form>
                )}

                {onboardingStep === 2 && (
                  <form onSubmit={(e) => { e.preventDefault(); setOnboardingStep(3); }} className="space-y-4">
                    <div className="space-y-1">
                      <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider select-none font-mono">Date of Birth</label>
                      <input
                        type="text"
                        required
                        placeholder="DD / MM / YYYY"
                        value={onboardingDob}
                        onChange={(e) => setOnboardingDob(e.target.value)}
                        className="w-full px-3.5 py-2.5 border border-slate-250 bg-white text-slate-900 rounded-xl text-xs focus:outline-none focus:border-[#A81C24] transition-colors"
                      />
                    </div>

                    <div className="space-y-1">
                      <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider select-none font-mono">Residential Address</label>
                      <input
                        type="text"
                        required
                        placeholder="Street, City, Postal Code"
                        value={onboardingAddress}
                        onChange={(e) => setOnboardingAddress(e.target.value)}
                        className="w-full px-3.5 py-2.5 border border-slate-250 bg-white text-slate-900 rounded-xl text-xs focus:outline-none focus:border-[#A81C24] transition-colors"
                      />
                    </div>

                    <div className="space-y-1">
                      <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider select-none font-mono">National ID Number / SSN</label>
                      <input
                        type="text"
                        required
                        placeholder="___ - __ - ____"
                        value={onboardingSsn}
                        onChange={(e) => setOnboardingSsn(e.target.value)}
                        className="w-full px-3.5 py-2.5 border border-slate-250 bg-white text-slate-900 rounded-xl text-xs focus:outline-none focus:border-[#A81C24] transition-colors font-mono"
                      />
                    </div>

                    <div className="bg-slate-50 border border-slate-150 p-4 rounded-xl text-[11px] leading-normal text-slate-550 select-none">
                      <span className="font-bold text-slate-800 block mb-1 font-sans">
                        🔒 Bank-Grade Privacy Protocols:
                      </span>
                      <p className="font-light">
                        Your details are securely encrypted end-to-end. Your data is strictly tokenized and checked against downstream institutional registries via our compliance partner.
                      </p>
                    </div>

                    <div className="pt-2 select-none flex gap-2">
                      <button
                        type="button"
                        onClick={() => setOnboardingStep(1)}
                        className="w-1/3 py-3.5 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold rounded-full text-xs transition-colors cursor-pointer text-center font-sans"
                      >
                        Back
                      </button>
                      <button
                        type="submit"
                        className="flex-1 py-3.5 bg-black hover:bg-slate-900 text-white font-black rounded-full text-xs uppercase tracking-widest transition-colors shadow-md text-center active:scale-95 cursor-pointer font-sans"
                      >
                        Submit &amp; Link Bank
                      </button>
                    </div>
                  </form>
                )}

                {onboardingStep === 3 && (
                  <div className="space-y-4">
                    <p className="text-xs text-slate-500 font-light select-none leading-relaxed">
                      Syncing a bank account implements continuous direct ACH sweeps and grants up to $1,000 in immediate TSLA credit lines instantly.
                    </p>

                    <div className="pt-2">
                      <button
                        type="button"
                        onClick={() => {
                          handlePlaidTriggerLink(() => {
                            localStorage.setItem('apex_logged_in', 'true');
                            setIsLoggedIn(true);
                            setCurrentPage('dashboard');
                          });
                        }}
                        className="w-full select-none py-4 px-5 border border-slate-200 hover:border-slate-350 bg-white rounded-2xl shadow-sm transition-all cursor-pointer flex items-center justify-between group"
                      >
                        <div className="flex items-center gap-3">
                          <span className="text-2xl group-hover:scale-110 transition-transform">🏦</span>
                          <div className="text-left">
                            <span className="block font-black text-xs text-slate-800 uppercase tracking-widest font-sans">🏦 Link Instantly via Plaid</span>
                            <span className="text-[9px] text-slate-400 font-mono">Connect OAuth sandbox securely</span>
                          </div>
                        </div>
                        <ChevronRight className="h-4 w-4 text-slate-400 group-hover:translate-x-1 transition-transform" />
                      </button>
                    </div>

                    <div className="text-center pt-1.5 select-none font-sans">
                      <button
                        type="button"
                        onClick={() => {
                          localStorage.setItem('apex_logged_in', 'true');
                          setIsLoggedIn(true);
                          setCurrentPage('dashboard');
                          setSuccessMessage("Manual checking account linked successfully.");
                        }}
                        className="text-[#2563EB] hover:text-blue-800 text-[11px] font-bold underline cursor-pointer"
                      >
                        Manually add routing &amp; account numbers ➔
                      </button>
                    </div>

                    <div className="bg-slate-50 rounded-2xl border border-slate-150 p-4 text-[11px] space-y-2.5 select-none leading-normal font-sans">
                      <div className="space-y-0.5">
                        <span className="font-extrabold text-[#111827] block font-sans">Instant Credit</span>
                        <p className="text-slate-500 font-light font-sans">Link instantly to unlock up to $1,000 in immediate asset-buying power while standard ACH processing runs.</p>
                      </div>
                      <div className="w-full h-px bg-slate-200" />
                      <div className="space-y-0.5">
                        <span className="font-extrabold text-[#111827] block font-sans">Zero Funding Fees</span>
                        <p className="text-slate-500 font-light font-sans">No hidden fees on regular inbound liquidity sweeps or outbound settled withdrawals.</p>
                      </div>
                    </div>

                    <div className="pt-2 select-none flex gap-2">
                      <button
                        type="button"
                        onClick={() => setOnboardingStep(2)}
                        className="w-full py-3 bg-slate-100 hover:bg-slate-200 text-slate-650 font-extrabold rounded-full text-xs cursor-pointer text-center"
                      >
                        Back
                      </button>
                    </div>
                  </div>
                )}

              </div>
            </div>
          </div>

          {/* Sticky Onboarding Footer section 4 */}
          <div className="bg-white/95 backdrop-blur-md border-t border-slate-200 py-4 px-6 fixed bottom-0 inset-x-0 z-40 flex items-center justify-between shadow-2xl">
            <span className="text-[11px] font-mono text-slate-500 font-semibold tracking-tight">
              SEC Registered Reg T partner: <strong className="text-slate-800">tslatrade.co.uk</strong>
            </span>
            <button
              onClick={() => {
                if (onboardingStep === 1) {
                  setOnboardingStep(2);
                } else if (onboardingStep === 2) {
                  setOnboardingStep(3);
                } else {
                  handlePlaidTriggerLink(() => {
                    localStorage.setItem('apex_logged_in', 'true');
                    setIsLoggedIn(true);
                    setCurrentPage('dashboard');
                  });
                }
              }}
              className="px-6 py-2.5 bg-black hover:bg-slate-900 active:scale-95 text-white text-xs font-black uppercase rounded-full shadow-md transition-all cursor-pointer font-sans"
            >
              Open an account now
            </button>
          </div>
        </div>
      )}

      {currentPage === 'login' && (
        <div className="min-h-screen flex flex-col bg-slate-50 select-text pb-20 justify-center items-center">
          <header className="fixed top-0 inset-x-0 z-40 bg-white border-b border-slate-200 px-4 md:px-8 py-4 flex items-center justify-between select-none font-sans">
            <button
              onClick={() => setCurrentPage('landing')}
              className="flex items-center gap-1.5 text-xs font-mono font-bold text-emerald-600 hover:text-emerald-800 uppercase cursor-pointer"
            >
              <span>➔</span>
              <span>Back to Landing</span>
            </button>
            <div className="flex items-center gap-2 select-none">
              <div className="h-7 w-7 rounded-lg bg-slate-950 border border-emerald-500/40 flex items-center justify-center shadow-inner shrink-0 relative overflow-hidden">
                <div className="absolute inset-0 bg-gradient-to-br from-emerald-500/15 to-transparent" />
                <svg className="h-4.5 w-4.5 text-emerald-500 relative z-10" viewBox="0 0 32 32" fill="none" xmlns="http://www.w3.org/2000/svg">
                  <path d="M16 3L28 10V22L16 29L4 22V10L16 3Z" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"/>
                  <path d="M16 8V24" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round"/>
                  <path d="M11 13H21" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round"/>
                  <path d="M8 18H24" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round"/>
                </svg>
              </div>
              <div className="text-left font-sans font-black text-xs tracking-tight uppercase text-slate-900">
                YieldMax <span className="text-emerald-600 font-light font-sans font-black">FX</span>
              </div>
            </div>
            <button
              onClick={() => {
                setCurrentPage('onboarding');
                setOnboardingStep(1);
              }}
              className="text-xs bg-emerald-600 hover:bg-emerald-700 text-white font-extrabold px-3 py-1.5 rounded-lg transition-colors cursor-pointer font-sans"
            >
              OPEN ACCOUNT
            </button>
          </header>

          <div className="max-w-md w-full bg-white rounded-3xl border border-slate-200 shadow-xl overflow-hidden font-sans p-8 mt-16 mx-4">
            <div className="text-center space-y-2 mb-6">
              <h2 className="text-2xl font-black text-slate-900 tracking-tight uppercase">Sign In</h2>
              <p className="text-xs text-slate-505 font-light leading-normal">
                Access your TSLA brokerage custody folder
              </p>
            </div>

            {loginErrorMessage && (
              <div className="mb-4 p-3 bg-red-50 border-l-4 border-[#A81C24] text-red-850 text-xs rounded-r-lg font-sans font-medium">
                {loginErrorMessage}
              </div>
            )}

            <form onSubmit={(e) => {
              e.preventDefault();
              setLoginIsLoading(true);
              setLoginErrorMessage(null);

              setTimeout(() => {
                const normEmail = loginEmail.trim().toLowerCase();
                const normPass = loginPassword.trim();

                const onboardedEmail = localStorage.getItem('apex_onboarded_email')?.trim().toLowerCase();
                const onboardedPass = localStorage.getItem('apex_onboarded_password')?.trim();

                if (!normEmail || !normPass) {
                  setLoginErrorMessage("All fields are strictly required.");
                  setLoginIsLoading(false);
                  return;
                }

                const isDemoUser = (normEmail === 'demo@example.com' || normEmail === 'tsla@operator.com') && normPass === 'password123';
                const isOnboardedUser = onboardedEmail && normEmail === onboardedEmail && normPass === onboardedPass;

                if (isDemoUser || isOnboardedUser) {
                  localStorage.setItem('apex_logged_in', 'true');
                  setIsLoggedIn(true);
                  if (isOnboardedUser) {
                    const savedName = localStorage.getItem('apex_onboarded_name') || 'Valued User';
                    setSuccessMessage(`Welcome back, ${savedName}! Authenticated successfully.`);
                  } else {
                    // Success message disabled per user instruction
                  }
                  setCurrentPage('dashboard');
                } else {
                  setLoginErrorMessage("Invalid email or password. Operator access rejected.");
                }
                setLoginIsLoading(false);
              }, 800);
            }} className="space-y-4">
              <div className="space-y-1">
                <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider select-none font-mono">Email Address</label>
                <input
                  type="email"
                  required
                  placeholder="operator@example.com"
                  value={loginEmail}
                  onChange={(e) => setLoginEmail(e.target.value)}
                  className="w-full px-3.5 py-2.5 border border-slate-250 bg-white text-slate-900 rounded-xl text-xs focus:outline-none focus:border-emerald-500 transition-colors"
                />
              </div>

              <div className="space-y-1">
                <div className="flex justify-between items-center select-none font-mono text-[10px]">
                  <label className="block font-bold text-slate-500 uppercase tracking-wider">Password</label>
                  <button
                    type="button"
                    onClick={() => setShowLoginPassword(prev => !prev)}
                    className="text-emerald-600 hover:text-emerald-800 font-bold"
                  >
                    {showLoginPassword ? 'Hide' : 'Show'}
                  </button>
                </div>
                <input
                  type={showLoginPassword ? 'text' : 'password'}
                  required
                  placeholder="••••••••"
                  value={loginPassword}
                  onChange={(e) => setLoginPassword(e.target.value)}
                  className="w-full px-3.5 py-2.5 border border-slate-250 bg-white text-slate-900 rounded-xl text-xs focus:outline-none focus:border-emerald-500 transition-colors font-mono"
                />
              </div>

              <div className="pt-2 select-none space-y-3">
                <button
                  type="submit"
                  disabled={loginIsLoading}
                  className="w-full py-3.5 bg-black hover:bg-slate-900 disabled:bg-slate-350 text-white font-black rounded-full text-xs uppercase tracking-widest transition-all shadow-md text-center flex items-center justify-center gap-2 cursor-pointer font-sans"
                >
                  {loginIsLoading ? (
                    <>
                      <RefreshCw className="h-4 w-4 animate-spin text-white" />
                      <span>AUTHENTICATING SEC CODES...</span>
                    </>
                  ) : (
                    <span>AUTHORIZED SIGN IN</span>
                  )}
                </button>

                <div className="relative flex py-1 items-center">
                  <div className="flex-grow border-t border-slate-200"></div>
                  <span className="flex-shrink mx-4 text-slate-400 font-mono text-[9px] uppercase tracking-wider select-none">or continue with</span>
                  <div className="flex-grow border-t border-slate-200"></div>
                </div>

                <button
                  type="button"
                  disabled={loginIsLoading}
                  onClick={() => {
                    setLoginIsLoading(true);
                    setLoginErrorMessage(null);
                    setTimeout(() => {
                      localStorage.setItem('apex_logged_in', 'true');
                      setIsLoggedIn(true);
                      const googleUserEmail = "user.yieldmax@gmail.com";
                      const googleUserName = "YieldMax FX Core Operator";
                      localStorage.setItem('apex_onboarded_email', googleUserEmail);
                      localStorage.setItem('apex_onboarded_name', googleUserName);
                      localStorage.setItem('apex_onboarded_password', 'password111');
                      
                      setSuccessMessage(`Welcome back! Authenticated via Google Account [${googleUserEmail}] successfully.`);
                      setCurrentPage('dashboard');
                      setLoginIsLoading(false);
                    }, 1200);
                  }}
                  className="w-full py-3 border border-slate-200 bg-white hover:bg-slate-50 disabled:bg-slate-50 text-slate-700 font-bold rounded-full text-xs uppercase tracking-wider transition-all flex items-center justify-center gap-2 cursor-pointer font-sans shadow-xs"
                >
                  <span className="flex items-center gap-0.5 font-bold font-mono text-[13px] mr-1 select-none">
                    <span className="text-blue-500 font-sans font-black">G</span>
                    <span className="text-red-500 font-sans font-black">o</span>
                    <span className="text-yellow-500 font-sans font-black">o</span>
                    <span className="text-blue-500 font-sans font-black">g</span>
                    <span className="text-green-500 font-sans font-black">l</span>
                    <span className="text-red-500 font-sans font-black">e</span>
                  </span>
                  <span>Sign in with Google</span>
                </button>
              </div>

              <div className="bg-slate-50 rounded-2xl border border-slate-150 p-4 text-[11px] leading-normal text-slate-500 select-none">
                <span className="font-extrabold text-slate-800 block mb-1">💡 Account Access Hints:</span>
                <p className="font-light">
                  • Use email: <strong className="font-bold text-slate-800 font-mono">demo@example.com</strong> and password: <strong className="font-bold text-slate-800 font-mono">password123</strong> to experience direct trade authorization.<br/>
                  • Or sign up via the <strong className="text-blue-600 hover:underline cursor-pointer font-bold" onClick={() => { setCurrentPage('onboarding'); setOnboardingStep(1); }}>Onboarding setup</strong>, then enter those exact credentials!
                </p>
              </div>
            </form>
          </div>
        </div>
      )}

      {currentPage === 'dashboard' && (
        <div className="min-h-screen bg-slate-50 flex flex-col font-sans text-slate-800" id="dashboard-view-layout">
          {/* ========================================================= */}
          {/* COMPONENT 1: SECURE PROFESSIONAL GRAD DASHBOARD HEADER */}
          {/* ========================================================= */}
          <header className="sticky top-0 z-40 bg-[#0f172a] text-white px-3 md:px-8 py-4 flex items-center justify-between shadow-lg" id="sticky-header-pro">
            {/* Left Hand: Corporate logo and mobile menu button */}
            <div className="flex items-center gap-2 select-none">
              {/* Responsive trigger button for mobile screens */}
              <button
                type="button"
                onClick={() => setIsMobileSidebarOpen(true)}
                className="lg:hidden p-2 rounded-xl bg-white/10 hover:bg-white/20 text-white transition-all cursor-pointer border border-white/10 shrink-0"
                id="dashboard-mobile-menu-btn"
                title="Open Navigation Menu"
              >
                <Menu className="h-4.5 w-4.5" />
              </button>

              <div className="h-9 w-9 rounded-xl bg-slate-950 border border-emerald-500/40 flex items-center justify-center shadow-inner shrink-0 select-none relative overflow-hidden">
                <div className="absolute inset-0 bg-gradient-to-br from-emerald-500/20 to-transparent" />
                <svg className="h-5.5 w-5.5 text-emerald-400 relative z-10" viewBox="0 0 32 32" fill="none" xmlns="http://www.w3.org/2000/svg">
                  <path d="M16 3L28 10V22L16 29L4 22V10L16 3Z" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                  <path d="M16 8V24" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"/>
                  <path d="M11 13H21" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"/>
                  <path d="M8 18H24" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"/>
                </svg>
              </div>
              <div>
                <span className="font-sans font-black text-xs sm:text-sm tracking-tight block uppercase text-white leading-none">
                  YieldMax <span className="text-emerald-400 font-light font-sans">FX</span>
                </span>
                <span className="text-[8px] sm:text-[9px] font-mono tracking-widest text-emerald-400 opacity-90 font-medium uppercase mt-1 block leading-none">
                  High-Yield Stocks & FX Platform
                </span>
              </div>
            </div>

            {/* Right Hand: Actionable profile & Logout */}
            <div className="flex items-center gap-4 select-none">
              <div className="text-right hidden sm:block">
                <span className="block text-[10px] text-emerald-300 font-bold uppercase tracking-wider font-mono">Net Portfolio Value</span>
                <strong className="block text-sm font-mono font-black text-white">
                  ${currentPortfolioTotalValue.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                </strong>
              </div>

              <div className="h-8 w-px bg-emerald-800 hidden sm:block" />

              <button
                type="button"
                onClick={() => {
                  localStorage.removeItem('apex_logged_in');
                  setCurrentPage('landing');
                  window.location.reload();
                }}
                className="px-3.5 py-1.5 rounded-lg border border-emerald-600 bg-emerald-950/30 hover:bg-emerald-950/50 text-white font-extrabold text-xs tracking-wide transition-all cursor-pointer flex items-center gap-1.5"
                id="portal-logout-badge"
              >
                <span>Logout</span>
              </button>
            </div>
          </header>

          <AnimatePresence>
            {(errorMessage || successMessage) && (
              <div className="max-w-7xl w-full mx-auto px-4 md:px-8 pt-4 shrink-0 transition-all">
                {errorMessage && (
                  <motion.div 
                    initial={{ opacity: 0, y: -8 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0 }}
                    className="bg-rose-50 border-l-4 border-[#A81C24] p-4 rounded-r-xl flex items-start justify-between gap-3 text-xs text-rose-800 shadow-sm"
                  >
                    <div className="flex items-start gap-2.5">
                      <AlertCircle className="h-4.5 w-4.5 text-[#A81C24] shrink-0 mt-0.5" />
                      <div>
                        <strong className="font-bold">Compliance/Rules Block:</strong> {errorMessage}
                      </div>
                    </div>
                    <button onClick={() => setErrorMessage(null)} className="text-rose-500 hover:text-rose-700 font-bold p-0.5">&times;</button>
                  </motion.div>
                )}
                {successMessage && (
                  <motion.div 
                    initial={{ opacity: 0, y: -8 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0 }}
                    className="bg-emerald-50 border-l-4 border-emerald-600 p-4 rounded-r-xl flex items-start justify-between gap-3 text-xs text-emerald-800 shadow-sm"
                  >
                    <div className="flex items-start gap-2.5">
                      <CheckCircle className="h-4.5 w-4.5 text-emerald-600 shrink-0 mt-0.5" />
                      <div>
                        <strong className="font-bold">Transaction Confirmed:</strong> {successMessage}
                      </div>
                    </div>
                    <button onClick={() => setSuccessMessage(null)} className="text-emerald-500 hover:text-emerald-700 font-bold p-0.5">&times;</button>
                  </motion.div>
                )}
              </div>
            )}
          </AnimatePresence>

          {/* Mobile slide-out drawer portal for Navigation Console */}
          <AnimatePresence>
            {isMobileSidebarOpen && (
              <>
                {/* Backdrop Overlay */}
                <motion.div
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 0.5 }}
                  exit={{ opacity: 0 }}
                  onClick={() => setIsMobileSidebarOpen(false)}
                  className="fixed inset-0 bg-black z-50 lg:hidden cursor-pointer"
                  id="mobile-sidebar-backdrop"
                />

                {/* Left hand Drawer Panel */}
                <motion.aside
                  initial={{ x: '-100%' }}
                  animate={{ x: 0 }}
                  exit={{ x: '-100%' }}
                  transition={{ type: 'spring', damping: 25, stiffness: 220 }}
                  className="fixed inset-y-0 left-0 w-72 bg-slate-50 border-r border-slate-200 shadow-2xl z-55 p-5 flex flex-col gap-4 lg:hidden select-none outline-none"
                  id="mobile-sidebar-drawer"
                >
                  <div className="flex items-center justify-between pb-4 border-b border-slate-200">
                    <div className="flex items-center gap-2 select-none">
                      <div className="h-8 w-8 rounded-lg bg-slate-950 border border-emerald-500/40 flex items-center justify-center shadow-inner shrink-0 select-none relative overflow-hidden">
                        <div className="absolute inset-0 bg-gradient-to-br from-emerald-500/15 to-transparent" />
                        <svg className="h-5 w-5 text-emerald-500 relative z-10" viewBox="0 0 32 32" fill="none" xmlns="http://www.w3.org/2000/svg">
                          <path d="M16 3L28 10V22L16 29L4 22V10L16 3Z" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"/>
                          <path d="M16 8V24" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round"/>
                          <path d="M11 13H21" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round"/>
                          <path d="M8 18H24" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round"/>
                        </svg>
                      </div>
                      <div className="text-left">
                        <span className="font-sans font-black text-xs tracking-tight block uppercase text-slate-900">
                          YieldMax <span className="text-emerald-600 font-bold font-sans">FX</span>
                        </span>
                        <span className="text-[8px] font-mono tracking-widest text-slate-400 font-medium uppercase mt-0.5 block">
                          Secure Session
                        </span>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => setIsMobileSidebarOpen(false)}
                      className="p-1.5 rounded-lg bg-slate-200 hover:bg-slate-300 text-slate-700 transition-colors cursor-pointer"
                    >
                      <X className="h-4 w-4" />
                    </button>
                  </div>

                  <div className="flex-1 overflow-y-auto pt-2">
                    <DashboardSidebar
                      sidebarActiveTab={sidebarActiveTab}
                      setSidebarActiveTab={(tab) => {
                        setSidebarActiveTab(tab);
                        setIsMobileSidebarOpen(false); // Close upon selecting the view!
                      }}
                      complianceStatus={act.compliance_status}
                    />
                  </div>

                  <div className="pt-4 border-t border-slate-200 text-center text-[9px] font-mono text-slate-400 select-none">
                    <p className="font-bold text-emerald-700">YIELDMAX FX PLATFORM</p>
                    <p className="mt-0.5">Secure Live Environment</p>
                  </div>
                </motion.aside>
              </>
            )}
          </AnimatePresence>

          {/* ========================================================= */}
          {/* INTERACTIVE WORKSPACE */}
          {/* ========================================================= */}
          <div className="max-w-7xl w-full mx-auto px-4 md:px-8 py-6 flex-1 flex flex-col lg:flex-row gap-6 items-start">
            {/* Desktop persistent sidebar panel */}
            <div className="hidden lg:block shrink-0">
              <DashboardSidebar 
                sidebarActiveTab={sidebarActiveTab}
                setSidebarActiveTab={setSidebarActiveTab}
                complianceStatus={act.compliance_status}
              />
            </div>

            <div className="flex-1 w-full min-w-0">
              <DashboardContent 
                sidebarActiveTab={sidebarActiveTab}
                setSidebarActiveTab={setSidebarActiveTab}
                tslaPrice={tslaPrice}
                portfolio={portfolio}
                currentTotalMarketValue={currentTotalMarketValue}
                currentTotalReturn={currentTotalReturn}
                currentTotalReturnValuePercent={currentTotalReturnValuePercent}
                currentPortfolioTotalValue={currentPortfolioTotalValue}
                dbState={dbState}
                simulateBusinessDayPassage={simulateBusinessDayPassage}
                refreshState={refreshState}
                setSuccessMessage={setSuccessMessage}
                setErrorMessage={setErrorMessage}
                activeExecuteTab={activeExecuteTab}
                setActiveExecuteTab={setActiveExecuteTab}
                orderType={orderType}
                setOrderType={setOrderType}
                investMode={investMode}
                setInvestMode={setInvestMode}
                inputValue={inputValue}
                setInputValue={setInputValue}
                estimatedSharesText={estimatedSharesText}
                estimatedCostText={estimatedCostText}
                setReviewOrderModal={setReviewOrderModal}
                act={act}
                sidebarFlowType={sidebarFlowType}
                setSidebarFlowType={setSidebarFlowType}
                depositMethod={depositMethod}
                setDepositMethod={setDepositMethod}
                withdrawalMethod={withdrawalMethod}
                setWithdrawalMethod={setWithdrawalMethod}
                sidebarFundingAmt={sidebarFundingAmt}
                setSidebarFundingAmt={setSidebarFundingAmt}
                handleBankingDeposit={handleBankingDeposit}
                handleBankingWithdrawal={handleBankingWithdrawal}
                isSimulatingHold={isSimulatingHold}
                selectedCoin={selectedCoin}
                setSelectedCoin={setSelectedCoin}
                cryptoSettings={cryptoSettings}
                handleCryptoWithdrawal={handleCryptoWithdrawal}
                wireSettings={wireSettings}
                handleWireWithdrawal={handleWireWithdrawal}
                COIN_RATES={COIN_RATES}
                chatMessages={chatMessages}
                isTypingSupport={isTypingSupport}
                chatInput={chatInput}
                setChatInput={setChatInput}
                handleSendChatMessage={handleSendChatMessage}
                chatEndRef={chatEndRef}
                plaidSelectedBank={plaidSelectedBank}
                setPlaidSelectedBank={setPlaidSelectedBank}
                handlePlaidTriggerLink={handlePlaidTriggerLink}
                tempCryptoSettings={tempCryptoSettings}
                setTempCryptoSettings={setTempCryptoSettings}
                handleSaveCryptoWithdrawalAddresses={handleSaveCryptoWithdrawalAddresses}
                tempWireSettings={tempWireSettings}
                setTempWireSettings={setTempWireSettings}
                handleSaveWireSettings={handleSaveWireSettings}
                handleComplianceChange={handleComplianceChange}
                handleReset={handleReset}
                handleWireDepositNotice={handleWireDepositNotice}
                handleGenerateNowPaymentsInvoice={handleGenerateNowPaymentsInvoice}
                savedWallets={dbState?.wallets || []}
                onAddWallet={handleAddWallet}
                onDeleteWallet={handleDeleteWallet}
              />
            </div>
          </div>

          {/* Secure disclaimer compliance footer */}
          <footer className="py-4 bg-slate-100 border-t border-slate-200 text-center text-[10px] tracking-wide select-none shrink-0 font-mono text-slate-400">
            <p className="mt-0.5">YieldMax FX &bull; Client Portfolio Hub</p>
          </footer>
        </div>
      )}

      {/* ========================================================= */}
      {/* MODAL 1: PLAID CONNECTING BRIDGE SIMULATOR MODAL */}
      {/* ========================================================= */}
      <AnimatePresence>
        {showPlaidModal && (
          <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 p-4">
            <motion.div 
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="bg-white rounded-3xl max-w-sm w-full overflow-hidden shadow-2xl border border-slate-100 font-sans"
            >
              {/* Header */}
              <div className="bg-[#111827] p-6 text-white pb-10 relative select-none">
                <button 
                  onClick={() => setShowPlaidModal(false)}
                  className="absolute top-4 right-4 text-white/70 hover:text-white p-1 rounded-full hover:bg-white/10 cursor-pointer"
                >
                  <X className="h-4 w-4" />
                </button>
                <div className="text-xs font-bold uppercase tracking-widest text-slate-400 mb-1">PLAID SECURED CONNECTION</div>
                <h3 className="text-2xl font-black tracking-tight text-white leading-tight">Link your banking account</h3>
                <p className="text-[11px] text-slate-300 font-light mt-1">Instant buy power setup in under 15 seconds.</p>
              </div>

              {/* Body */}
              <div className="p-6 -mt-6 bg-white rounded-t-2xl relative z-10 space-y-5">
                
                {plaidStep === 'select' && (
                  <div className="space-y-4">
                    <p className="text-xs text-slate-500 font-light">
                      Choose an institution below to establish a credentials lock through automated Plaid APIs.
                    </p>
                    
                    <div className="space-y-2 select-none">
                      {[
                        { title: 'Chase Bank', detail: 'Primary Checking' },
                        { title: 'Bank of America', detail: 'Prime checkings' },
                        { title: 'Fidelity Cash Hub', detail: 'Advanced brokerage link' }
                      ].map((bank) => (
                        <button
                          key={bank.title}
                          type="button"
                          onClick={() => setPlaidSelectedBank(bank.title)}
                          className={`w-full p-3.5 rounded-2xl border text-left flex items-center justify-between transition-all cursor-pointer ${
                            plaidSelectedBank === bank.title 
                              ? 'border-[#A81C24] bg-red-50/10 shadow-sm' 
                              : 'border-slate-200 hover:border-slate-300'
                          }`}
                        >
                          <div>
                            <div className="text-xs font-extrabold text-slate-900">{bank.title}</div>
                            <div className="text-[10px] text-slate-450 font-mono mt-0.5">{bank.detail}</div>
                          </div>
                          {plaidSelectedBank === bank.title && (
                            <div className="h-5 w-5 rounded-full bg-[#A81C24] flex items-center justify-center text-white font-black text-xs">
                              <Check className="h-3.5 w-3.5 text-white stroke-[3]" />
                            </div>
                          )}
                        </button>
                      ))}
                    </div>

                    <button
                      type="button"
                      onClick={handlePlaidTriggerLink}
                      className="w-full py-3.5 bg-slate-950 hover:bg-black text-white rounded-xl text-xs font-extrabold flex items-center justify-center gap-2 cursor-pointer transition-all"
                    >
                      <span>Agree &amp; Link Instantly</span>
                      <ArrowRight className="h-4 w-4" />
                    </button>
                  </div>
                )}

                {plaidStep === 'connecting' && (
                  <div className="py-8 flex flex-col items-center justify-center text-center space-y-4 select-none">
                    <RefreshCw className="h-8 w-8 text-[#A81C24] animate-spin" />
                    <div>
                      <h4 className="text-slate-800 font-extrabold text-sm">Authenticating Credential Locks...</h4>
                      <p className="text-[11px] text-slate-400 mt-1 font-mono">Securing handshake via token bridge with {plaidSelectedBank}</p>
                    </div>
                  </div>
                )}

                {plaidStep === 'success' && (
                  <div className="py-8 flex flex-col items-center justify-center text-center space-y-4 select-none">
                    <div className="h-12 w-12 rounded-full bg-emerald-100 flex items-center justify-center text-emerald-600">
                      <Check className="h-6 w-6 stroke-[3]" />
                    </div>
                    <div>
                      <h4 className="text-emerald-900 font-black text-base">Handshake Established!</h4>
                      <p className="text-[11px] text-slate-500 mt-1 font-light">Successfully synchronized banking data with Clearing sandbox.</p>
                    </div>
                  </div>
                )}

              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* ========================================================= */}
      {/* MODAL 3: ORDER CONFIRMATION MODAL */}
      {/* ========================================================= */}
      <AnimatePresence>
        {reviewOrderModal && (
          <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 p-4">
            <motion.div 
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="bg-white rounded-3xl max-w-sm w-full overflow-hidden shadow-2xl border border-slate-200 font-sans"
            >
              {/* Header */}
              <div className="bg-[#A81C24] text-white p-5 select-none relative">
                <button 
                  onClick={() => setReviewOrderModal(false)}
                  className="absolute top-4.5 right-4 text-white/85 hover:text-white hover:bg-white/10 p-1.5 rounded-full cursor-pointer"
                >
                  <X className="h-4 w-4" />
                </button>
                <div className="text-[10px] uppercase font-bold text-red-100 tracking-wider">Apex Clearing Security Gate</div>
                <h3 className="text-lg font-extrabold text-white leading-tight">Review Market Order</h3>
              </div>

              {/* Order breakdown */}
              <div className="p-5 space-y-5">
                <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 space-y-2 text-xs font-semibold select-none text-slate-700">
                  <div className="flex justify-between">
                    <span className="text-[#6B7280]">Target Stock Ticker:</span>
                    <span className="text-[#111827]">Tesla, Inc. (TSLA)</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-[#6B7280]">Transaction Nature:</span>
                    <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${activeExecuteTab === 'BUY' ? 'bg-emerald-50 text-emerald-700' : 'bg-red-50 text-[#A81C24]'}`}>
                      {activeExecuteTab === 'BUY' ? 'BUY TSLA' : 'SELL TSLA'}
                    </span>
                  </div>
                  <div className="flex justify-between border-t border-slate-100 pt-2 font-mono">
                    <span className="text-[#6B7280]">Stock Ticket Price:</span>
                    <span className="text-slate-900">${tslaPrice.toFixed(2)} USD</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-[#6B7280]">Specified Value:</span>
                    <span className="text-[#111827]">{investMode === 'AMOUNT' ? `$${parseFloat(inputValue).toFixed(2)}` : `${inputValue} Shares`}</span>
                  </div>
                  <div className="flex justify-between border-t border-slate-150 pt-2 text-[#A81C24] font-bold text-sm">
                    <span>{investMode === 'AMOUNT' ? 'Estimated Shares:' : 'Estimated Cost:'}</span>
                    <span>{investMode === 'AMOUNT' ? `${estimatedSharesText} Qty` : estimatedCostText}</span>
                  </div>
                </div>

                <div className="flex gap-2 text-[10px] text-[#6B7280] leading-normal font-light select-none">
                  <Info className="h-4 w-4 text-[#A81C24] shrink-0 mt-0.5" />
                  <p>
                    By clicking Execute below, your order will be routed directly to NASDAQ matching engines under standard Regulation NMS guidelines for immediate trade clearing. Standard commission is $0.00.
                  </p>
                </div>

                <button
                  type="button"
                  onClick={activeExecuteTab === 'BUY' ? executeBuyOrder : executeSellOrder}
                  className="w-full py-3 bg-[#A81C24] hover:bg-[#8f151c] text-white font-extrabold rounded-full text-xs uppercase tracking-widest transition-colors shadow-md cursor-pointer"
                >
                  Execute Order Immediately
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* ========================================================= */}
      {/* MODAL 4: DEPOSIT REVIEW MODAL */}
      {/* ========================================================= */}
      <AnimatePresence>
        {reviewDepositModal && (
          <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 p-4">
            <motion.div 
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="bg-white rounded-3xl max-w-sm w-full overflow-hidden shadow-2xl border border-slate-200 font-sans"
            >
              <div className="bg-[#A81C24] text-white p-5 select-none relative">
                <button 
                  onClick={() => setReviewDepositModal(false)}
                  className="absolute top-4.5 right-4 text-white/85 hover:text-white hover:bg-white/10 p-1.5 rounded-full cursor-pointer"
                >
                  <X className="h-4 w-4" />
                </button>
                <div className="text-[10px] uppercase font-bold text-red-100 tracking-wider">Secured ACH Draft Authorization</div>
                <h3 className="text-lg font-extrabold text-white leading-tight">Authorize ACH Inbound Pull</h3>
              </div>

              <div className="p-5 space-y-4">
                <div className="space-y-3 select-none">
                  <label className="block text-[10px] uppercase font-bold text-slate-400 font-mono tracking-wider">Draft Value</label>
                  <div className="relative">
                    <span className="absolute left-3.5 top-2.5 text-lg font-extrabold text-slate-400">$</span>
                    <input 
                      type="number"
                      step="100"
                      min="5"
                      value={bankingFlowAmt}
                      onChange={(e) => setBankingFlowAmt(e.target.value)}
                      className="w-full pl-7 pr-3 py-2 border-b border-slate-300 font-mono font-extrabold text-lg focus:border-[#A81C24] focus:outline-none"
                    />
                  </div>
                  <span className="text-[11px] text-[#6B7280] block">
                    Source: <strong className="text-slate-800">Chase Online checking (...4321)</strong>
                  </span>
                </div>

                <div className="p-3 bg-red-50/50 text-[#A81C24] border border-red-500/10 rounded-xl text-[11px] leading-normal font-light">
                  <strong>Risk Mitigation Applied:</strong> Incoming deposit up to $1,000 threshold unlocks immediate buying stocks power instantly inside the Order Desk. Overflows clear in 2 business days.
                </div>

                <button
                  type="button"
                  onClick={handleBankingDeposit}
                  className="w-full py-3 bg-slate-950 hover:bg-black text-white font-extrabold rounded-full text-xs uppercase tracking-widest transition-colors shadow-md cursor-pointer"
                >
                  Authorize ACH Pull Online
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* ========================================================= */}
      {/* MODAL 5: WITHDRAWAL REVIEW MODAL */}
      {/* ========================================================= */}
      <AnimatePresence>
        {reviewWithdrawalModal && (
          <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 p-4">
            <motion.div 
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="bg-white rounded-3xl max-w-sm w-full overflow-hidden shadow-2xl border border-slate-200 font-sans"
            >
              <div className="bg-[#A81C24] text-white p-5 select-none relative">
                <button 
                  onClick={() => setReviewWithdrawalModal(false)}
                  className="absolute top-4.5 right-4 text-white/85 hover:text-white hover:bg-white/10 p-1.5 rounded-full cursor-pointer"
                >
                  <X className="h-4 w-4" />
                </button>
                <div className="text-[10px] uppercase font-bold text-red-100 tracking-wider">Outbound ACH Push Gate</div>
                <h3 className="text-lg font-extrabold text-white leading-tight">Request Cash Redraw Payout</h3>
              </div>

              <div className="p-5 space-y-4">
                <div className="space-y-3 select-none">
                  <label className="block text-[10px] uppercase font-bold text-slate-400 font-mono tracking-wider">Outbound Redraw Value</label>
                  <div className="relative">
                    <span className="absolute left-3.5 top-2.5 text-lg font-extrabold text-slate-400">$</span>
                    <input 
                      type="number"
                      step="100"
                      min="1"
                      value={bankingFlowAmt}
                      onChange={(e) => setBankingFlowAmt(e.target.value)}
                      className="w-full pl-7 pr-3 py-2 border-b border-slate-300 font-mono font-extrabold text-lg focus:border-[#A81C24] focus:outline-none"
                    />
                  </div>
                  <span className="text-[11px] text-[#6B7280] block">
                    Withdrawable Limit on settled holds: <strong className="text-slate-800">${act.balances.cash_settled.toLocaleString('en-US', { minimumFractionDigits: 2 })}</strong>
                  </span>
                </div>

                <div className="p-3 bg-amber-50 text-amber-900 border border-amber-100 rounded-xl text-[10px] leading-normal font-light">
                  Withdrawals process through overnight clearing rails. Settlement timing completes next available business day.
                </div>

                <button
                  type="button"
                  onClick={handleBankingWithdrawal}
                  className="w-full py-3 bg-slate-950 hover:bg-black text-white font-extrabold rounded-full text-xs uppercase tracking-widest transition-colors shadow-md cursor-pointer"
                >
                  Authorize Cash Redraw Outbound
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

    </div>
  );
}
