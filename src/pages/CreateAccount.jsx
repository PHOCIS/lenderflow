import React, { useState } from 'react';
import { base44 } from '@/api/base44Client';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { CheckCircle2, ArrowRight } from 'lucide-react';

export default function CreateAccountPage() {
    const [step, setStep] = useState(1);
    const [loading, setLoading] = useState(false);
    const [customer, setCustomer] = useState(null);
    const [account, setAccount] = useState(null);

    const [customerData, setCustomerData] = useState({
        externalId: `cust-${Date.now()}`,
        type: 'BUSINESS',
        legalName: '',
        ein: '',
        email: '',
        phone: '',
        businessCategory: 'LLC',
        addressLine1: '',
        city: '',
        state: '',
        zip: ''
    });

    const [accountData, setAccountData] = useState({
        externalId: `acct-${Date.now()}`,
        accountType: 'CHECKING'
    });

    const handleCreateCustomer = async (e) => {
        e.preventDefault();
        setLoading(true);
        try {
            const result = await base44.functions.invoke('createPassportCustomer', {
                externalId: customerData.externalId,
                type: customerData.type,
                business: {
                    legalName: customerData.legalName,
                    ein: customerData.ein,
                    email: customerData.email,
                    phone: customerData.phone,
                    businessCategory: customerData.businessCategory,
                    mailingAddress: {
                        addressLine1: customerData.addressLine1,
                        city: customerData.city,
                        state: customerData.state,
                        zip: customerData.zip
                    }
                }
            });

            setCustomer(result.data.customer);
            setStep(2);
        } catch (error) {
            alert('Error creating customer: ' + error.message);
        } finally {
            setLoading(false);
        }
    };

    const handleCreateAccount = async (e) => {
        e.preventDefault();
        setLoading(true);
        try {
            const result = await base44.functions.invoke('createPassportAccount', {
                externalId: accountData.externalId,
                customerExternalId: customer.externalId,
                accountType: accountData.accountType
            });

            setAccount(result.data.account);
            setStep(3);
        } catch (error) {
            alert('Error creating account: ' + error.message);
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="min-h-screen p-6" style={{ backgroundColor: '#021D12' }}>
            <div className="max-w-4xl mx-auto">
                <h1 className="text-3xl font-bold mb-8" style={{ color: '#31C16B' }}>
                    Create New Account
                </h1>

                {/* Progress Steps */}
                <div className="flex items-center justify-center mb-8 gap-4">
                    <div className="flex items-center gap-2">
                        <div className={`w-8 h-8 rounded-full flex items-center justify-center ${step >= 1 ? 'bg-[#31C16B]' : 'bg-[#9AA5A0]'}`}>
                            {step > 1 ? <CheckCircle2 className="w-5 h-5" style={{ color: '#021D12' }} /> : <span style={{ color: '#021D12' }}>1</span>}
                        </div>
                        <span style={{ color: step >= 1 ? '#31C16B' : '#9AA5A0' }}>Customer</span>
                    </div>
                    <ArrowRight className="w-5 h-5" style={{ color: '#9AA5A0' }} />
                    <div className="flex items-center gap-2">
                        <div className={`w-8 h-8 rounded-full flex items-center justify-center ${step >= 2 ? 'bg-[#31C16B]' : 'bg-[#9AA5A0]'}`}>
                            {step > 2 ? <CheckCircle2 className="w-5 h-5" style={{ color: '#021D12' }} /> : <span style={{ color: '#021D12' }}>2</span>}
                        </div>
                        <span style={{ color: step >= 2 ? '#31C16B' : '#9AA5A0' }}>Account</span>
                    </div>
                    <ArrowRight className="w-5 h-5" style={{ color: '#9AA5A0' }} />
                    <div className="flex items-center gap-2">
                        <div className={`w-8 h-8 rounded-full flex items-center justify-center ${step >= 3 ? 'bg-[#31C16B]' : 'bg-[#9AA5A0]'}`}>
                            {step >= 3 ? <CheckCircle2 className="w-5 h-5" style={{ color: '#021D12' }} /> : <span style={{ color: '#021D12' }}>3</span>}
                        </div>
                        <span style={{ color: step >= 3 ? '#31C16B' : '#9AA5A0' }}>Complete</span>
                    </div>
                </div>

                {/* Step 1: Customer */}
                {step === 1 && (
                    <Card style={{ backgroundColor: '#021D1240', borderColor: '#31C16B40' }}>
                        <CardHeader>
                            <CardTitle style={{ color: '#31C16B' }}>Step 1: Create Customer</CardTitle>
                        </CardHeader>
                        <CardContent>
                            <form onSubmit={handleCreateCustomer} className="space-y-4">
                                <div className="grid md:grid-cols-2 gap-4">
                                    <div>
                                        <Label style={{ color: '#ADE6C4' }}>Business Legal Name *</Label>
                                        <Input
                                            required
                                            value={customerData.legalName}
                                            onChange={(e) => setCustomerData({...customerData, legalName: e.target.value})}
                                            style={{ backgroundColor: '#021D12', borderColor: '#31C16B40', color: '#ADE6C4' }}
                                        />
                                    </div>
                                    <div>
                                        <Label style={{ color: '#ADE6C4' }}>EIN *</Label>
                                        <Input
                                            required
                                            value={customerData.ein}
                                            onChange={(e) => setCustomerData({...customerData, ein: e.target.value})}
                                            placeholder="12-3456789"
                                            style={{ backgroundColor: '#021D12', borderColor: '#31C16B40', color: '#ADE6C4' }}
                                        />
                                    </div>
                                    <div>
                                        <Label style={{ color: '#ADE6C4' }}>Email *</Label>
                                        <Input
                                            required
                                            type="email"
                                            value={customerData.email}
                                            onChange={(e) => setCustomerData({...customerData, email: e.target.value})}
                                            style={{ backgroundColor: '#021D12', borderColor: '#31C16B40', color: '#ADE6C4' }}
                                        />
                                    </div>
                                    <div>
                                        <Label style={{ color: '#ADE6C4' }}>Phone *</Label>
                                        <Input
                                            required
                                            value={customerData.phone}
                                            onChange={(e) => setCustomerData({...customerData, phone: e.target.value})}
                                            placeholder="555-123-4567"
                                            style={{ backgroundColor: '#021D12', borderColor: '#31C16B40', color: '#ADE6C4' }}
                                        />
                                    </div>
                                    <div>
                                        <Label style={{ color: '#ADE6C4' }}>Business Category *</Label>
                                        <Select
                                            value={customerData.businessCategory}
                                            onValueChange={(value) => setCustomerData({...customerData, businessCategory: value})}
                                        >
                                            <SelectTrigger style={{ backgroundColor: '#021D12', borderColor: '#31C16B40', color: '#ADE6C4' }}>
                                                <SelectValue />
                                            </SelectTrigger>
                                            <SelectContent>
                                                <SelectItem value="SOLE_PROPRIETOR">Sole Proprietor</SelectItem>
                                                <SelectItem value="LLC">LLC</SelectItem>
                                                <SelectItem value="C_CORP">C Corp</SelectItem>
                                                <SelectItem value="S_CORP">S Corp</SelectItem>
                                            </SelectContent>
                                        </Select>
                                    </div>
                                </div>

                                <div className="space-y-4">
                                    <h3 className="font-semibold" style={{ color: '#31C16B' }}>Mailing Address</h3>
                                    <Input
                                        required
                                        placeholder="Address Line 1"
                                        value={customerData.addressLine1}
                                        onChange={(e) => setCustomerData({...customerData, addressLine1: e.target.value})}
                                        style={{ backgroundColor: '#021D12', borderColor: '#31C16B40', color: '#ADE6C4' }}
                                    />
                                    <div className="grid md:grid-cols-3 gap-4">
                                        <Input
                                            required
                                            placeholder="City"
                                            value={customerData.city}
                                            onChange={(e) => setCustomerData({...customerData, city: e.target.value})}
                                            style={{ backgroundColor: '#021D12', borderColor: '#31C16B40', color: '#ADE6C4' }}
                                        />
                                        <Input
                                            required
                                            placeholder="State"
                                            value={customerData.state}
                                            onChange={(e) => setCustomerData({...customerData, state: e.target.value})}
                                            maxLength={2}
                                            style={{ backgroundColor: '#021D12', borderColor: '#31C16B40', color: '#ADE6C4' }}
                                        />
                                        <Input
                                            required
                                            placeholder="ZIP"
                                            value={customerData.zip}
                                            onChange={(e) => setCustomerData({...customerData, zip: e.target.value})}
                                            style={{ backgroundColor: '#021D12', borderColor: '#31C16B40', color: '#ADE6C4' }}
                                        />
                                    </div>
                                </div>

                                <Button
                                    type="submit"
                                    disabled={loading}
                                    className="w-full"
                                    style={{ backgroundColor: '#31C16B', color: '#021D12' }}
                                >
                                    {loading ? 'Creating Customer...' : 'Create Customer'}
                                </Button>
                            </form>
                        </CardContent>
                    </Card>
                )}

                {/* Step 2: Account */}
                {step === 2 && (
                    <Card style={{ backgroundColor: '#021D1240', borderColor: '#31C16B40' }}>
                        <CardHeader>
                            <CardTitle style={{ color: '#31C16B' }}>Step 2: Create Account</CardTitle>
                        </CardHeader>
                        <CardContent>
                            <div className="mb-4 p-3 rounded" style={{ backgroundColor: '#31C16B20' }}>
                                <p className="text-sm" style={{ color: '#ADE6C4' }}>
                                    Customer: <strong>{customer.legalName}</strong>
                                </p>
                            </div>

                            <form onSubmit={handleCreateAccount} className="space-y-4">
                                <div>
                                    <Label style={{ color: '#ADE6C4' }}>Account Type *</Label>
                                    <Select
                                        value={accountData.accountType}
                                        onValueChange={(value) => setAccountData({...accountData, accountType: value})}
                                    >
                                        <SelectTrigger style={{ backgroundColor: '#021D12', borderColor: '#31C16B40', color: '#ADE6C4' }}>
                                            <SelectValue />
                                        </SelectTrigger>
                                        <SelectContent>
                                            <SelectItem value="CHECKING">Checking</SelectItem>
                                            <SelectItem value="SAVINGS">Savings</SelectItem>
                                            <SelectItem value="MONEY_MARKET">Money Market</SelectItem>
                                        </SelectContent>
                                    </Select>
                                </div>

                                <Button
                                    type="submit"
                                    disabled={loading}
                                    className="w-full"
                                    style={{ backgroundColor: '#31C16B', color: '#021D12' }}
                                >
                                    {loading ? 'Creating Account...' : 'Create Account'}
                                </Button>
                            </form>
                        </CardContent>
                    </Card>
                )}

                {/* Step 3: Complete */}
                {step === 3 && (
                    <Card style={{ backgroundColor: '#021D1240', borderColor: '#31C16B40' }}>
                        <CardHeader>
                            <CardTitle style={{ color: '#31C16B' }}>
                                <CheckCircle2 className="inline w-6 h-6 mr-2" />
                                Account Created Successfully!
                            </CardTitle>
                        </CardHeader>
                        <CardContent>
                            <div className="space-y-4">
                                <div className="p-4 rounded" style={{ backgroundColor: '#31C16B20' }}>
                                    <h3 className="font-semibold mb-2" style={{ color: '#31C16B' }}>Customer Details</h3>
                                    <div className="space-y-1 text-sm" style={{ color: '#ADE6C4' }}>
                                        <p>Name: {customer.legalName}</p>
                                        <p>External ID: {customer.externalId}</p>
                                        <p>Passport ID: {customer.passportId}</p>
                                        <p>Status: {customer.status}</p>
                                    </div>
                                </div>

                                <div className="p-4 rounded" style={{ backgroundColor: '#31C16B20' }}>
                                    <h3 className="font-semibold mb-2" style={{ color: '#31C16B' }}>Account Details</h3>
                                    <div className="space-y-1 text-sm" style={{ color: '#ADE6C4' }}>
                                        <p>Type: {account.accountType}</p>
                                        <p>Account Number: {account.accountNumber}</p>
                                        <p>Routing Number: {account.routingNumber}</p>
                                        <p>External ID: {account.externalId}</p>
                                        <p>Passport ID: {account.passportId}</p>
                                        <p>Status: {account.status}</p>
                                    </div>
                                </div>

                                <Button
                                    onClick={() => window.location.href = '/Accounts'}
                                    className="w-full"
                                    style={{ backgroundColor: '#31C16B', color: '#021D12' }}
                                >
                                    Go to Accounts
                                </Button>
                            </div>
                        </CardContent>
                    </Card>
                )}
            </div>
        </div>
    );
}