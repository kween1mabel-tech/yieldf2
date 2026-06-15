import React from 'react';
import { motion } from 'motion/react';
import { 
  Activity, 
  CreditCard,
  DollarSign,
  MessageSquare,
  Sliders
} from 'lucide-react';

interface SidebarProps {
  sidebarActiveTab: string;
  setSidebarActiveTab: (tab: any) => void;
  complianceStatus: string;
}

export default function DashboardSidebar({ 
  sidebarActiveTab, 
  setSidebarActiveTab, 
  complianceStatus 
}: SidebarProps) {
  const tabs = [
    { id: 'portfolio', label: 'Portfolio Overview', icon: Activity, desc: 'Equity & Live Trading' },
    { id: 'funding', label: 'Funding Desk', icon: DollarSign, desc: 'Deposit & Withdraw Cash' },
    { id: 'wallet', label: 'Add Wallet', icon: CreditCard, desc: 'Secure Wallet Manager' },
    { id: 'chat', label: 'Support Desk', icon: MessageSquare, desc: 'Direct Operator Chat' },
    { id: 'settings', label: 'Access Settings', icon: Sliders, desc: 'Gate Control Overrides' }
  ];

  return (
    <aside className="w-full lg:w-64 shrink-0 flex flex-col gap-4">
      {/* Left Tab List */}
      <div className="bg-white rounded-2xl border border-slate-205 p-2 shadow-xs flex flex-col gap-1 select-none font-sans">
        <div className="px-3 py-2 border-b border-slate-100 mb-1">
          <span className="text-[10px] font-mono font-bold uppercase tracking-wider text-slate-400 block">
            Navigation Console
          </span>
        </div>
        {tabs.map((tab) => {
          const Icon = tab.icon;
          const isActive = sidebarActiveTab === tab.id;
          return (
            <button
              key={tab.id}
              onClick={() => setSidebarActiveTab(tab.id)}
              className={`w-full flex items-center gap-3 px-3.5 py-3 rounded-xl text-[12px] font-extrabold text-left transition-all duration-150 cursor-pointer relative ${
                isActive
                  ? 'bg-[#A81C24] text-white shadow-md shadow-rose-900/10'
                  : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'
              }`}
            >
              <Icon className={`h-4.5 w-4.5 shrink-0 ${isActive ? 'text-white' : 'text-slate-400'}`} />
              <div className="flex-1 min-w-0">
                <span className="block truncate leading-none">{tab.label}</span>
                <span className={`block text-[8.5px] font-medium leading-none mt-1.5 ${isActive ? 'text-rose-200' : 'text-slate-400'}`}>
                  {tab.desc}
                </span>
              </div>
            </button>
          );
        })}
      </div>
    </aside>
  );
}
