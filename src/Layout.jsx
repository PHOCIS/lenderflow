import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { createPageUrl } from '@/utils';
import { LayoutDashboard, Briefcase, FileText, Wallet, ArrowLeftRight, AlertCircle, DollarSign, LogOut, MessageSquare, Bell, Settings } from 'lucide-react';
import { base44 } from '@/api/base44Client';
import { useQuery } from '@tanstack/react-query';
import { Badge } from '@/components/ui/badge';
import Footer from '@/components/Footer';

export default function Layout({ children, currentPageName }) {
    const [user, setUser] = useState(null);
    const [shouldRedirect, setShouldRedirect] = useState(false);

    useEffect(() => {
        base44.auth.me().then(setUser).catch(() => {});
    }, []);

    const { data: customer } = useQuery({
        queryKey: ['customer-check', user?.email],
        queryFn: async () => {
            const customers = await base44.entities.PassportCustomer.filter({ email: user.email });
            return customers[0];
        },
        enabled: !!user
    });

    const { data: onboardingProgress } = useQuery({
        queryKey: ['onboarding-check', customer?.externalId],
        queryFn: async () => {
            const progress = await base44.entities.OnboardingProgress.filter({ 
                customerId: customer.externalId 
            });
            return progress[0];
        },
        enabled: !!customer
    });

    useEffect(() => {
        if (customer && onboardingProgress && !onboardingProgress.onboardingComplete && currentPageName !== 'Onboarding') {
            window.location.href = createPageUrl('Onboarding');
        }
    }, [customer, onboardingProgress, currentPageName]);

    const { data: unreadCount = 0 } = useQuery({
        queryKey: ['unread-notifications', user?.email],
        queryFn: async () => {
            if (!user) return 0;
            const notifications = await base44.entities.Notification.filter({ 
                customerId: user.email,
                readAt: null 
            });
            return notifications.length;
        },
        enabled: !!user,
        refetchInterval: 30000
    });

    const isAdmin = user?.role === 'admin';
    const hasRevenueAccess = user?.customRoles?.includes('Revenue Viewer') || isAdmin;

    const navigation = [
        { name: 'Dashboard', icon: LayoutDashboard, page: 'Dashboard', visible: true },
        { name: 'Accounts', icon: Wallet, page: 'Accounts', visible: true },
        { name: 'Create Account', icon: Wallet, page: 'CreateAccount', visible: true },
        { name: 'Messages', icon: MessageSquare, page: 'Messages', badge: unreadCount, visible: true },
        { name: 'Transactions', icon: ArrowLeftRight, page: 'Transactions', visible: true },
        { name: 'Exceptions', icon: AlertCircle, page: 'Exceptions', visible: true },
        { name: 'Integrations', icon: Briefcase, page: 'Integrations', visible: true },
        { name: 'Revenue', icon: DollarSign, page: 'AdminRevenue', visible: hasRevenueAccess },
        { name: 'CEO Console', icon: LayoutDashboard, page: 'CEOAdmin', visible: isAdmin },
        { name: 'Demo Setup', icon: Settings, page: 'DemoSetup', visible: isAdmin },
        { name: 'User Management', icon: LayoutDashboard, page: 'UserManagement', visible: isAdmin },
        { name: 'Compliance Test', icon: FileText, page: 'ComplianceTest', visible: isAdmin }
    ].filter(item => item.visible);

    const handleLogout = () => {
        base44.auth.logout();
    };

    return (
        <div className="flex h-screen" style={{ backgroundColor: '#021D12' }}>
            {/* Sidebar */}
            <div className="w-64 border-r flex flex-col" style={{ backgroundColor: '#021D12', borderColor: '#31C16B20' }}>
                <div className="p-6 border-b flex items-center justify-center" style={{ borderColor: '#31C16B20' }}>
                    <img 
                        src="https://qtrypzzcjebvfcihiynt.supabase.co/storage/v1/object/public/base44-prod/public/696a938614cdc2b3a3c170fa/ee54325dd_6862d0ace719f93f92a4076e.png" 
                        alt="PHOCIS" 
                        className="h-16 w-auto"
                    />
                </div>

                <nav className="flex-1 p-4 space-y-1">
                    {navigation.map((item) => {
                        const Icon = item.icon;
                        const isActive = currentPageName === item.page;

                        return (
                            <Link
                                key={item.name}
                                to={createPageUrl(item.page)}
                                className="flex items-center gap-3 px-4 py-3 rounded-lg transition-all font-medium relative"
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
                                {item.badge > 0 && (
                                    <Badge 
                                        className="ml-auto"
                                        style={{ 
                                            backgroundColor: '#31C16B', 
                                            color: '#021D12',
                                            minWidth: '20px',
                                            height: '20px',
                                            padding: '0 6px',
                                            fontSize: '11px'
                                        }}
                                    >
                                        {item.badge}
                                    </Badge>
                                )}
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
            <div className="flex-1 overflow-auto flex flex-col">
                <div className="flex-1">
                    {children}
                </div>
                <Footer />
            </div>
        </div>
    );
}