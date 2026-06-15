export type ComplianceStatus = 'APPROVED' | 'PENDING_REVIEW' | 'FLAGGED';

export interface AccountBalances {
  cash_settled: number;       // Settle cash withdrawable
  buying_power: number;       // Buying power = cash_settled + in-flight instant credits
  pending_deposits: number;   // In-flight deposits pending ACH clearance
}

export interface BankAccount {
  id: string;
  name: string;
  mask: string;
  type: string;
}

export interface Account {
  id: string;
  clearing_account_id: string;
  compliance_status: ComplianceStatus;
  balances: AccountBalances;
  connected_bank: BankAccount;
}

export interface Transaction {
  id: string;
  account_id: string;
  type: 'DEPOSIT' | 'WITHDRAWAL';
  amount: number;
  status: 'PENDING' | 'SETTLED' | 'FAILED';
  timestamp: string;
  bankToken: string;
  instantCreditApplied: number;
  settlesInDays: number; // For simulation countdown
  amlHoldDays: number;   // For AML lock simulation
}

export interface LogEntry {
  id: string;
  timestamp: string;
  level: 'INFO' | 'SUCCESS' | 'WARNING' | 'ERROR';
  message: string;
}
