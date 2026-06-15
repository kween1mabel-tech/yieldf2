import { Account, Transaction, LogEntry, ComplianceStatus, BankAccount } from '../types';

const STORAGE_KEY = 'apex_clearing_sandbox_db_v3';

export const DEFAULT_BANKS: BankAccount[] = [
  { id: 'bank-1', name: 'Chase Online', mask: '•••• 4291', type: 'Checking' },
  { id: 'bank-2', name: 'Bank of America Prime', mask: '•••• 8820', type: 'Savings' },
  { id: 'bank-3', name: 'Fidelity Cash Hub', mask: '•••• 1954', type: 'Brokerage Link' }
];

export interface SandboxDb {
  account: Account;
  transactions: Transaction[];
  logs: LogEntry[];
  unsettledTrades: {
    id: string;
    ticker: string;
    shares: number;
    price: number;
    amount: number;
    daysToSettle: number; // 1 for T+1
  }[];
  portfolio: {
    tsla_shares: number;
    avg_price: number;
  };
  wallets: {
    id: string;
    nickname: string;
    coin: string;
    address: string;
    timestamp: string;
  }[];
}

const DEFAULT_DB: SandboxDb = {
  account: {
    id: 'act_dev_889210',
    clearing_account_id: 'clg_partner_ch_00192',
    compliance_status: 'APPROVED',
    balances: {
      cash_settled: 9080.20,       // Available to withdraw to reach total portfolio value of 12,500.45
      buying_power: 9080.20,       // Cash settled + instant credit
      pending_deposits: 0.00      // Sum of pending inbound deposits
    },
    connected_bank: DEFAULT_BANKS[0]
  },
  transactions: [
    {
      id: 'tx_init_1001',
      account_id: 'act_dev_889210',
      type: 'DEPOSIT',
      amount: 1000.00,
      status: 'SETTLED',
      timestamp: '2026-06-10T14:30:00.000Z', // June 10
      bankToken: 'bank-1',
      instantCreditApplied: 1000.00,
      settlesInDays: 0,
      amlHoldDays: 0
    }
  ],
  logs: [
    {
      id: 'log_1',
      timestamp: new Date().toISOString(),
      level: 'INFO',
      message: 'YieldMax FX Ledger environment bootstrapped successfully.'
    }
  ],
  unsettledTrades: [],
  portfolio: {
    tsla_shares: 15.9452,
    avg_price: 195.00
  },
  wallets: [
    {
      id: 'wal_init_1',
      nickname: 'Primary Ledger Cold Key',
      coin: 'BTC',
      address: 'bc1qxy2kg3ut766282910pl9012asf8819llg',
      timestamp: '2026-06-12T10:00:00.000Z'
    },
    {
      id: 'wal_init_2',
      nickname: 'Secure Custody Vault Node',
      coin: 'ETH',
      address: '0x71C5656Cc30a24dec1108Ecf6fa01bce4bc882aa2',
      timestamp: '2026-06-14T11:20:00.000Z'
    }
  ]
};

// Update pending deposits and buying power helper based on current database
function recalculatePendingAndBuyingPower(db: SandboxDb) {
  let pending = 0;
  let instantGranted = 0;
  
  db.transactions.forEach(t => {
    if (t.type === 'DEPOSIT' && t.status === 'PENDING') {
      pending += t.amount;
      instantGranted += t.instantCreditApplied;
    }
  });

  db.account.balances.pending_deposits = pending;
  // Buying Power = Cash Settled (fully available cash) + Instant Credit applied on pending deposits
  db.account.balances.buying_power = db.account.balances.cash_settled + instantGranted;
}

export function getDb(): SandboxDb {
  const raw = localStorage.getItem(STORAGE_KEY);
  if (!raw) {
    // Save defaults
    localStorage.setItem(STORAGE_KEY, JSON.stringify(DEFAULT_DB));
    return JSON.parse(JSON.stringify(DEFAULT_DB));
  }
  return JSON.parse(raw);
}

export function saveDb(db: SandboxDb): void {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(db));
}

export function resetDb(): SandboxDb {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(DEFAULT_DB));
  return JSON.parse(JSON.stringify(DEFAULT_DB));
}

export function addLog(db: SandboxDb, level: LogEntry['level'], message: string): void {
  db.logs.unshift({
    id: 'log_' + Math.random().toString(36).substr(2, 9),
    timestamp: new Date().toISOString(),
    level,
    message
  });
}

// ----------------------------------------------------
// THE CORE LEGISLATIVE CODE LOGICS IMPLEMENTED EXACTLY
// ----------------------------------------------------

export async function initiateDeposit(
  amount: number, 
  bankToken: string,
  onStepChange?: (step: number) => void
): Promise<{ transactionId: string; status: string; instantCreditApplied: number }> {
  
  if (onStepChange) onStepChange(1);
  // Introduce small delays for step visualization tracking!
  await new Promise(r => setTimeout(r, 600));

  const db = getDb();
  
  // 1. Enforce minimum deposit rule ($5.00)
  if (amount < 5.00) {
    addLog(db, 'ERROR', `Deposit Rejected: Minimum deposit validation failed ($${amount.toFixed(2)} is less than $5.00)`);
    saveDb(db);
    throw new Error("MINIMUM_DEPOSIT_NOT_MET");
  }

  if (onStepChange) onStepChange(2);
  await new Promise(r => setTimeout(r, 600));

  // 2. Validate account status
  const account = db.account;
  if (account.compliance_status !== 'APPROVED') {
    addLog(db, 'ERROR', `Deposit Rejected: Account compliance status is [${account.compliance_status}], require APPROVED.`);
    saveDb(db);
    throw new Error("UNAUTHORIZED_ACCOUNT");
  }

  if (onStepChange) onStepChange(3);
  await new Promise(r => setTimeout(r, 600));

  // 3. Open transaction record
  const txId = 'tx_' + Math.random().toString(36).substr(2, 9);
  const tx: Transaction = {
    id: txId,
    account_id: account.id,
    type: "DEPOSIT",
    amount: amount,
    status: "PENDING",
    timestamp: new Date().toISOString(),
    bankToken: bankToken,
    instantCreditApplied: 0, // Computed soon
    settlesInDays: 3,        // Settlement 2-3 business days
    amlHoldDays: 5           // Registered AML hold counter
  };

  if (onStepChange) onStepChange(4);
  await new Promise(r => setTimeout(r, 600));

  // 4. Call downstream clearinghouse payment gateway
  // Simulating the downstream ACH Pull command
  addLog(db, 'INFO', `Downstream ACH Pull triggered on BankToken: ${bankToken} (Amount: $${amount.toFixed(2)})`);

  if (onStepChange) onStepChange(5);
  await new Promise(r => setTimeout(r, 600));

  // 5. Apply risk mitigation policy (Grant instant credit up to $1,000 max)
  const instantCreditAmount = Math.min(amount, 1000.00);
  tx.instantCreditApplied = instantCreditAmount;
  
  db.transactions.unshift(tx);
  recalculatePendingAndBuyingPower(db);
  
  addLog(db, 'SUCCESS', `Deposit Accepted. Applied Risk Mitigation Rule: Granted instant credit power up to $${instantCreditAmount.toFixed(2)} off a total $${amount.toFixed(2)} deposit.`);
  
  saveDb(db);

  if (onStepChange) onStepChange(6);
  await new Promise(r => setTimeout(r, 600));

  if (onStepChange) onStepChange(7);

  return { transactionId: txId, status: "PROCESSING", instantCreditApplied: instantCreditAmount };
}

export async function initiateWithdrawal(
  amount: number,
  targetBankToken: string,
  onStepChange?: (step: number) => void
): Promise<{ transactionId: string; status: string }> {

  if (onStepChange) onStepChange(1);
  await new Promise(r => setTimeout(r, 650));

  const db = getDb();
  const account = db.account;

  // Real AML verification constraint: Check if we have deposits from a DIFFERENT bank inside a 5-day lock window
  const activeDifferentBankPending = db.transactions.some(t => {
    return t.type === 'DEPOSIT' && 
           t.status === 'PENDING' && 
           t.bankToken !== targetBankToken && 
           t.amlHoldDays > 0;
  });

  const sourceBank = DEFAULT_BANKS.find(b => b.id === targetBankToken)?.name || targetBankToken;
  const originalBank = DEFAULT_BANKS.find(b => b.id === account.connected_bank.id)?.name || "Original Portal";

  // Check AML compliance flags when connecting different accounts
  if (targetBankToken !== account.connected_bank.id) {
    // Checking active deposits
    const depositsWithAmlLock = db.transactions.filter(t => t.type === 'DEPOSIT' && t.amlHoldDays > 0);
    if (depositsWithAmlLock.length > 0) {
      addLog(db, 'ERROR', `Withdrawal Intercepted by AML Guard: Target destination account (${sourceBank}) differs from primary deposit source with active lock thresholds.`);
      saveDb(db);
      throw new Error(`AML_LOCK_ACTIVE: Deposited cash must sit in account for 5 days before withdrawing to a DIFFERENT bank account.`);
    }
  }

  if (onStepChange) onStepChange(2);
  await new Promise(r => setTimeout(r, 650));

  // 1. Safety check: Protect against systemic overdrafts
  if (amount > account.balances.cash_settled) {
    addLog(db, 'ERROR', `Withdrawal Rejected: Insufficient settled withdrawable cash ($${amount.toFixed(2)} requested, only $${account.balances.cash_settled.toFixed(2)} settles cash is available)`);
    saveDb(db);
    throw new Error("INSUFFICIENT_SETTLED_CASH_WITHDRAWABLE");
  }

  if (onStepChange) onStepChange(3);
  await new Promise(r => setTimeout(r, 650));

  // 2. Debit the internal balances instantly to prevent double-dipping
  account.balances.cash_settled -= amount;
  account.balances.buying_power -= amount; // Settle Cash decrement automatically reduces General Buying power.

  if (onStepChange) onStepChange(4);
  await new Promise(r => setTimeout(r, 650));

  // 3. Log transaction
  const txId = 'tx_' + Math.random().toString(36).substr(2, 9);
  const tx: Transaction = {
    id: txId,
    account_id: account.id,
    type: "WITHDRAWAL",
    amount: amount,
    status: "PENDING",
    timestamp: new Date().toISOString(),
    bankToken: targetBankToken,
    instantCreditApplied: 0,
    settlesInDays: 1, // Outbound ACH clearing settles next day
    amlHoldDays: 0
  };
  
  db.transactions.unshift(tx);
  addLog(db, 'INFO', `Internal ledger debited cleanly. Opened outbound lock record ${txId}.`);

  if (onStepChange) onStepChange(5);
  await new Promise(r => setTimeout(r, 650));

  // 4. Dispatch payout request to ACH engine
  addLog(db, 'SUCCESS', `Dispatched API payout file to clearing partner for outbound push wire of $${amount.toFixed(2)} to ${sourceBank}.`);
  
  saveDb(db);

  if (onStepChange) onStepChange(6);
  return { transactionId: txId, status: "PROCESSING" };
}

// Interactive helper to trigger stock purchases (fractional shares)
export function buyTeslaStock(usdAmount: number, pricePerShare: number): void {
  const db = getDb();
  if (usdAmount > db.account.balances.buying_power) {
    throw new Error(`INSUFFICIENT_BUYING_POWER: Cannot purchase stock. Requested total is $${usdAmount.toFixed(2)}, available Buying Power is $${db.account.balances.buying_power.toFixed(2)}.`);
  }

  const sharesBought = usdAmount / pricePerShare;
  let remainingToPay = usdAmount;

  // 1. Pay with settled cash first
  if (db.account.balances.cash_settled > 0) {
    const fromSettled = Math.min(db.account.balances.cash_settled, remainingToPay);
    db.account.balances.cash_settled -= fromSettled;
    remainingToPay -= fromSettled;
  }

  // 2. Pay with pending instant credit if settled cash is not enough
  if (remainingToPay > 0) {
    for (let i = 0; i < db.transactions.length; i++) {
      const t = db.transactions[i];
      if (t.type === 'DEPOSIT' && t.status === 'PENDING' && t.instantCreditApplied > 0) {
        const fromInstant = Math.min(t.instantCreditApplied, remainingToPay);
        t.instantCreditApplied -= fromInstant;
        remainingToPay -= fromInstant;
        if (remainingToPay <= 0) break;
      }
    }
  }

  // Fallback
  if (remainingToPay > 0) {
    db.account.balances.cash_settled -= remainingToPay;
  }

  // Update portfolio shares and cost basis
  if (!db.portfolio) {
    db.portfolio = { tsla_shares: 0, avg_price: 250.00 };
  }

  const originalShares = db.portfolio.tsla_shares;
  const originalAvg = db.portfolio.avg_price;

  const totalShares = originalShares + sharesBought;
  const totalCost = (originalShares * originalAvg) + usdAmount;
  const newAvg = totalShares > 0 ? (totalCost / totalShares) : 0;

  db.portfolio.tsla_shares = totalShares;
  db.portfolio.avg_price = newAvg;

  addLog(db, 'SUCCESS', `Fractional purchase filled: bought ${sharesBought.toFixed(4)} shares of TSLA at $${pricePerShare.toFixed(2)} ($${usdAmount.toFixed(2)} net). Cost basis is now $${newAvg.toFixed(2)}/share.`);
  recalculatePendingAndBuyingPower(db);
  saveDb(db);
}

// Interactive helper to trigger stock sales and simulate Reg T Settlement Locks
export function sellTeslaStock(shares: number, pricePerShare: number): void {
  const db = getDb();
  
  if (!db.portfolio) {
    db.portfolio = { tsla_shares: 0, avg_price: 250.00 };
  }

  if (db.portfolio.tsla_shares < shares) {
    throw new Error(`INSUFFICIENT_TSLA_SHARES: Cannot execute sell. Requested sale of ${shares} shares of TSLA, but portfolio only contains ${db.portfolio.tsla_shares.toFixed(4)} shares.`);
  }

  const totalSaleAmount = shares * pricePerShare;
  
  // Deduct from portfolio
  db.portfolio.tsla_shares -= shares;

  // Reg T rule: Inbound sale proceeds are immediately available as BUYING POWER,
  // but cannot be withdrawn (not added to cash_settled / withdrawable cash) until T+1 Settled.
  db.account.balances.buying_power += totalSaleAmount;
  
  // Track unsettled stock trade record
  db.unsettledTrades.push({
    id: 'trd_' + Math.random().toString(36).substr(2, 9),
    ticker: 'TSLA',
    shares,
    price: pricePerShare,
    amount: totalSaleAmount,
    daysToSettle: 1 // T+1 settlement hold
  });

  addLog(db, 'SUCCESS', `Sold ${shares} shares of TSLA at $${pricePerShare.toFixed(2)} totaling $${totalSaleAmount.toFixed(2)}. Proceeds are credited instantly to stock Buying Power (Reg T: Proceeds available for trading), but will settle in 1 Business Day to become withdrawable cash.`);
  saveDb(db);
}

// Master fast-forward simulation function
export function simulateBusinessDayPassage(): void {
  const db = getDb();
  
  addLog(db, 'INFO', `🔔 [Ledger Operations Dispatch] Dispatching T+1 settlement batch cycle updates...`);

  // 1. Process unsettled stock trades (Reg T Settlement Hold T+1)
  const remainingTrades: typeof db.unsettledTrades = [];
  let totalSettledCredits = 0;

  db.unsettledTrades.forEach(trade => {
    const updatedDays = trade.daysToSettle - 1;
    if (updatedDays <= 0) {
      totalSettledCredits += trade.amount;
      addLog(db, 'SUCCESS', `✔ Reg T Clearing Executed: Stock Sale proceeds of $${trade.amount.toFixed(2)} (TSLA) have settled. Added to withdrawable cash balances.`);
    } else {
      trade.daysToSettle = updatedDays;
      remainingTrades.push(trade);
    }
  });

  db.unsettledTrades = remainingTrades;
  db.account.balances.cash_settled += totalSettledCredits;

  // 2. Process pending transaction settlement
  db.transactions.forEach(t => {
    if (t.status === 'PENDING') {
      // Countdown settlement days
      if (t.settlesInDays > 0) {
        t.settlesInDays -= 1;
      }
      
      // Countdown AML hold days
      if (t.amlHoldDays > 0) {
        t.amlHoldDays -= 1;
      }

      // Check if settled
      if (t.settlesInDays === 0) {
        t.status = 'SETTLED';
        if (t.type === 'DEPOSIT') {
          // A Deposit settles fully! Under deposit settling:
          // We convert the in-flight cash to Settled Cash (withdrawable status).
          // Wait, they already had instant buying power (up to 1000). Now the remaining amount settles fully!
          // So cash_settled is incremented by the aggregate amount.
          db.account.balances.cash_settled += t.amount;
          addLog(db, 'SUCCESS', `✔ ACH Webhook Webhook Settled: Deposit ${t.id} has cleared. $${t.amount.toFixed(2)} is now fully settled and withdrawable.`);
        } else if (t.type === 'WITHDRAWAL') {
          addLog(db, 'SUCCESS', `✔ Outbound ACH Dispatched & Completed: Withdrawal ${t.id} of $${t.amount.toFixed(2)} completed transfer.`);
        }
      } else {
        addLog(db, 'INFO', `🕒 Hold update: Tx ${t.id} (${t.type}) settles in ${t.settlesInDays} business days.`);
      }
    } else {
      // Just check AML hold on already settled deposits
      if (t.amlHoldDays > 0) {
        t.amlHoldDays -= 1;
        if (t.amlHoldDays === 0) {
          addLog(db, 'INFO', `🔓 AML hold lifted on deposit ${t.id}. Cash eligible for outbound transfers targeting different banks.`);
        }
      }
    }
  });

  recalculatePendingAndBuyingPower(db);
  saveDb(db);
}
