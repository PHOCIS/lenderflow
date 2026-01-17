import React, { useState } from 'react';
import { base44 } from '@/api/base44Client';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { CheckCircle, AlertTriangle, RefreshCw, Play, Trash2 } from 'lucide-react';

export default function DemoSetupPage() {
    const [user, setUser] = useState(null);
    const [loading, setLoading] = useState(false);
    const [result, setResult] = useState(null);
    const [error, setError] = useState(null);

    React.useEffect(() => {
        base44.auth.me().then(setUser).catch(() => {});
    }, []);

    const handleSeedDemo = async (reset = false) => {
        setLoading(true);
        setError(null);
        setResult(null);

        try {
            const response = await base44.functions.invoke('seedDemoAccount', { reset });
            setResult(response.data);
        } catch (err) {
            setError(err.message || 'Failed to seed demo account');
        } finally {
            setLoading(false);
        }
    };

    if (!user || user.role !== 'admin') {
        return (
            <div className="min-h-screen flex items-center justify-center" style={{ backgroundColor: '#021D12' }}>
                <Alert>
                    <AlertTriangle className="h-4 w-4" />
                    <AlertDescription>
                        Access Denied: Admin privileges required
                    </AlertDescription>
                </Alert>
            </div>
        );
    }

    return (
        <div className="min-h-screen p-6" style={{ backgroundColor: '#021D12' }}>
            <div className="max-w-4xl mx-auto space-y-6">
                <div>
                    <h1 className="text-3xl font-bold" style={{ color: '#AAF767' }}>
                        Demo Account Setup
                    </h1>
                    <p className="text-sm mt-1" style={{ color: '#9AA5A0' }}>
                        Create and manage demo accounts for sales demonstrations
                    </p>
                </div>

                <Card style={{ backgroundColor: '#0C120B', borderColor: '#31C16B20' }}>
                    <CardHeader>
                        <CardTitle style={{ color: '#AAF767' }}>Demo Account Credentials</CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-4">
                        <div className="p-4 rounded-lg" style={{ backgroundColor: '#021D1220' }}>
                            <p className="text-sm mb-2" style={{ color: '#9AA5A0' }}>Email:</p>
                            <code className="text-lg font-mono" style={{ color: '#31C16B' }}>
                                demo@phocisdemo.com
                            </code>
                        </div>

                        <Alert style={{ backgroundColor: '#31C16B10', borderColor: '#31C16B' }}>
                            <AlertDescription style={{ color: '#9AA5A0' }}>
                                Use this email to invite the demo user, or create a user with this email manually.
                                After seeding, you can log in with this account to demonstrate the platform.
                            </AlertDescription>
                        </Alert>

                        <div className="space-y-3">
                            <h4 className="font-semibold" style={{ color: '#AAF767' }}>What gets created:</h4>
                            <ul className="space-y-2 text-sm" style={{ color: '#9AA5A0' }}>
                                <li>✓ Demo Customer: Sunset Capital Partners LLC</li>
                                <li>✓ Master Account: $125,000 balance</li>
                                <li>✓ Sub-Account 1 (STANDARD): $500,000 balance, 1% earn rate</li>
                                <li>✓ Sub-Account 2 (SIDE_CAR): $750,000 balance, 3% earn rate</li>
                                <li>✓ 3 Sample Deposit Transactions</li>
                                <li>✓ 2 Draw Requests (1 approved, 1 paid)</li>
                                <li>✓ January 2026 APY Earnings</li>
                                <li>✓ Completed Onboarding</li>
                            </ul>
                        </div>

                        <div className="flex gap-3 pt-4">
                            <Button
                                onClick={() => handleSeedDemo(false)}
                                disabled={loading}
                                style={{ backgroundColor: '#31C16B', color: '#021D12' }}
                            >
                                {loading ? (
                                    <RefreshCw className="h-4 w-4 mr-2 animate-spin" />
                                ) : (
                                    <Play className="h-4 w-4 mr-2" />
                                )}
                                Create Demo Account
                            </Button>

                            <Button
                                onClick={() => handleSeedDemo(true)}
                                disabled={loading}
                                variant="outline"
                                style={{ borderColor: '#FF6B6B', color: '#FF6B6B' }}
                            >
                                <Trash2 className="h-4 w-4 mr-2" />
                                Reset & Recreate
                            </Button>
                        </div>
                    </CardContent>
                </Card>

                {error && (
                    <Alert style={{ backgroundColor: '#FF6B6B20', borderColor: '#FF6B6B' }}>
                        <AlertTriangle className="h-4 w-4" />
                        <AlertDescription style={{ color: '#FF6B6B' }}>
                            {error}
                        </AlertDescription>
                    </Alert>
                )}

                {result && (
                    <Alert style={{ backgroundColor: '#31C16B20', borderColor: '#31C16B' }}>
                        <CheckCircle className="h-4 w-4" />
                        <AlertDescription>
                            <p className="font-semibold mb-2" style={{ color: '#31C16B' }}>
                                {result.message}
                            </p>
                            <div className="text-sm space-y-1" style={{ color: '#9AA5A0' }}>
                                <p>Customer: {result.data.customer.legalName}</p>
                                <p>Email: {result.data.customer.email}</p>
                                <p>Master Account Balance: ${result.data.accounts.master.balance.toLocaleString()}</p>
                                <p>Sub-Accounts: {result.data.accounts.subAccounts.length}</p>
                                <p>Transactions Created: {result.data.stats.transactions}</p>
                                <p>Draw Requests: {result.data.stats.drawRequests}</p>
                            </div>
                        </AlertDescription>
                    </Alert>
                )}

                <Card style={{ backgroundColor: '#0C120B', borderColor: '#31C16B20' }}>
                    <CardHeader>
                        <CardTitle style={{ color: '#AAF767' }}>Sales Demo Tips</CardTitle>
                    </CardHeader>
                    <CardContent>
                        <ul className="space-y-3 text-sm" style={{ color: '#9AA5A0' }}>
                            <li>
                                <span className="font-semibold" style={{ color: '#AAF767' }}>1. Login:</span>
                                {' '}Use demo@phocisdemo.com to access the demo account
                            </li>
                            <li>
                                <span className="font-semibold" style={{ color: '#AAF767' }}>2. Show Dashboard:</span>
                                {' '}Highlight the clean interface and key metrics
                            </li>
                            <li>
                                <span className="font-semibold" style={{ color: '#AAF767' }}>3. Walk Through Accounts:</span>
                                {' '}Show both STANDARD (1%) and SIDE_CAR (3%) earn programs
                            </li>
                            <li>
                                <span className="font-semibold" style={{ color: '#AAF767' }}>4. Demo Draws:</span>
                                {' '}Show the approved and paid draw requests
                            </li>
                            <li>
                                <span className="font-semibold" style={{ color: '#AAF767' }}>5. Show Earnings:</span>
                                {' '}Navigate to account details to show APY earnings
                            </li>
                            <li>
                                <span className="font-semibold" style={{ color: '#AAF767' }}>6. Create New Account:</span>
                                {' '}Demonstrate the account creation flow
                            </li>
                            <li>
                                <span className="font-semibold" style={{ color: '#AAF767' }}>7. Reset Between Calls:</span>
                                {' '}Use "Reset & Recreate" to start fresh for each demo
                            </li>
                        </ul>
                    </CardContent>
                </Card>
            </div>
        </div>
    );
}