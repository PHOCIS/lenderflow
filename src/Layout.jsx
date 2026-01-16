import React from 'react';
import { Link } from 'react-router-dom';
import { createPageUrl } from '@/utils';
import { LayoutDashboard, Briefcase, FileText, Wallet, ArrowLeftRight, AlertCircle, LogOut } from 'lucide-react';
import { base44 } from '@/api/base44Client';

export default function Layout({ children, currentPageName }) {
    const navigation = [
        { name: 'Dashboard', icon: LayoutDashboard, page: 'Dashboard' },
        { name: 'Projects', icon: Briefcase, page: 'Projects' },
        { name: 'Draw Requests', icon: FileText, page: 'DrawRequests' },
        { name: 'Accounts', icon: Wallet, page: 'Accounts' },
        { name: 'Transactions', icon: ArrowLeftRight, page: 'Transactions' },
        { name: 'Exceptions', icon: AlertCircle, page: 'Exceptions' },
        { name: 'Docs', icon: FileText, page: 'Documentation' },
        { name: 'Testing', icon: FileText, page: 'Testing' }
    ];

    const handleLogout = () => {
        base44.auth.logout();
    };

    return (
        <div className="flex h-screen" style={{ backgroundColor: '#021D12' }}>
            {/* Sidebar */}
            <div className="w-64 border-r flex flex-col" style={{ backgroundColor: '#021D12', borderColor: '#31C16B20' }}>
                <div className="p-6 border-b" style={{ borderColor: '#31C16B20' }}>
                    <h1 className="text-xl font-bold" style={{ color: '#31C16B' }}>PHOCIS Banking</h1>
                    <p className="text-xs mt-1" style={{ color: '#9AA5A0' }}>Private Money Lending</p>
                </div>

                <nav className="flex-1 p-4 space-y-1">
                    {navigation.map((item) => {
                        const Icon = item.icon;
                        const isActive = currentPageName === item.page;

                        return (
                            <Link
                                key={item.name}
                                to={createPageUrl(item.page)}
                                className="flex items-center gap-3 px-4 py-3 rounded-lg transition-all font-medium"
                                style={{
                                    backgroundColor: isActive ? '#31C16B' : 'transparent',
                                    color: isActive ? '#021D12' : '#9AA5A0'
                                }}
                                onMouseEnter={(e) => {
                                    if (!isActive) {
                                        e.currentTarget.style.backgroundColor = '#31C16B20';
                                        e.currentTarget.style.color = '#31C16B';
                                    }
                                }}
                                onMouseLeave={(e) => {
                                    if (!isActive) {
                                        e.currentTarget.style.backgroundColor = 'transparent';
                                        e.currentTarget.style.color = '#9AA5A0';
                                    }
                                }}
                            >
                                <Icon className="w-5 h-5" />
                                <span>{item.name}</span>
                            </Link>
                        );
                    })}
                </nav>

                <div className="p-4 border-t" style={{ borderColor: '#31C16B20' }}>
                    <button
                        onClick={handleLogout}
                        className="flex items-center gap-3 px-4 py-3 rounded-lg transition-all w-full font-medium"
                        style={{ color: '#9AA5A0' }}
                        onMouseEnter={(e) => {
                            e.currentTarget.style.backgroundColor = '#31C16B20';
                            e.currentTarget.style.color = '#31C16B';
                        }}
                        onMouseLeave={(e) => {
                            e.currentTarget.style.backgroundColor = 'transparent';
                            e.currentTarget.style.color = '#9AA5A0';
                        }}
                    >
                        <LogOut className="w-5 h-5" />
                        <span>Logout</span>
                    </button>
                </div>
            </div>

            {/* Main content */}
            <div className="flex-1 overflow-auto">
                {children}
            </div>
        </div>
    );
}