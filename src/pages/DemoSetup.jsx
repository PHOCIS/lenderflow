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
                        <CardTitle style={{ color: '#AAF767' }}>Sales Demo Data Generator</CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-4">
                        <Alert style={{ backgroundColor: '#31C16B10', borderColor: '#31C16B' }}>
                            <AlertDescription style={{ color: '#9AA5A0' }}>
                                Creates demo customer data visible only in admin views. No login credentials - you view the demo data through your admin account.
                            </AlertDescription>
                        </Alert>

                        <div className="space-y-3">
                            <h4 className="font-semibold" style={{ color: '#AAF767' }}>Demo Data Includes:</h4>
                            <ul className="space-y-2 text-sm" style={{ color: '#9AA5A0' }}>
                                <li>✓ Customer: Sunset Capital Partners LLC</li>
                                <li>✓ Master Account: $125,000</li>
                                <li>✓ Sub-Account (STANDARD): $500,000 @ 1%</li>
                                <li>✓ Sub-Account (SIDE_CAR): $750,000 @ 3%</li>
                                <li>✓ Sample Transactions & Draws</li>
                                <li>✓ Monthly Statements (Dec 2025, Jan 2026)</li>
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
                                Generate Demo Data
                            </Button>

                            <Button
                                onClick={() => handleSeedDemo(true)}
                                disabled={loading}
                                variant="outline"
                                style={{ borderColor: '#FF6B6B', color: '#FF6B6B' }}
                            >
                                <Trash2 className="h-4 w-4 mr-2" />
                                Reset Demo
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
                                Demo data created! View in your admin screens.
                            </p>
                            <div className="text-sm space-y-1" style={{ color: '#9AA5A0' }}>
                                <p>Customer: {result.data.customer.legalName}</p>
                                <p>Accounts: {result.data.accounts.subAccounts.length + 1}</p>
                                <p>Total AUM: ${(result.data.accounts.master.balance + result.data.accounts.subAccounts.reduce((sum, acc) => sum + acc.balance, 0)).toLocaleString()}</p>
                                <p>Statements: {result.data.stats.statements}</p>
                            </div>
                        </AlertDescription>
                    </Alert>
                )}

                <Card style={{ backgroundColor: '#0C120B', borderColor: '#31C16B20' }}>
                    <CardHeader>
                        <CardTitle style={{ color: '#AAF767' }}>How to Use for Sales Calls</CardTitle>
                    </CardHeader>
                    <CardContent>
                        <ul className="space-y-3 text-sm" style={{ color: '#9AA5A0' }}>
                            <li>
                                <span className="font-semibold" style={{ color: '#AAF767' }}>1. Generate:</span>
                                {' '}Click "Generate Demo Data" before your sales call
                            </li>
                            <li>
                                <span className="font-semibold" style={{ color: '#AAF767' }}>2. View as Admin:</span>
                                {' '}Navigate to Accounts, Transactions, etc. to show demo data
                            </li>
                            <li>
                                <span className="font-semibold" style={{ color: '#AAF767' }}>3. Highlight Features:</span>
                                {' '}Show STANDARD (1%) vs SIDE_CAR (3%) earn programs
                            </li>
                            <li>
                                <span className="font-semibold" style={{ color: '#AAF767' }}>4. Reset:</span>
                                {' '}Use "Reset Demo" to clean up after each call
                            </li>
                        </ul>
                    </CardContent>
                </Card>
            </div>
        </div>
    );
}