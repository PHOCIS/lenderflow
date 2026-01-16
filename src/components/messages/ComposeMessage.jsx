import React, { useState } from 'react';
import { base44 } from '@/api/base44Client';
import { useQuery, useMutation } from '@tanstack/react-query';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { X, Send, Loader2 } from 'lucide-react';

const TEMPLATES = {
  DOCS_REQUIRED: {
    subject: 'Documents Required',
    body: 'We need additional documentation to proceed with your account. Please upload the required documents at your earliest convenience.'
  },
  ACCOUNT_ACTIVATED: {
    subject: 'Account Activated',
    body: 'Congratulations! Your clearing account has been activated and is ready to use.'
  },
  DRAW_APPROVED: {
    subject: 'Draw Request Approved',
    body: 'Your draw request has been approved and is being processed for payment.'
  },
  DRAW_PAID: {
    subject: 'Draw Request Paid',
    body: 'Your draw request has been successfully paid and funds have been transferred.'
  },
  RETURN_RECEIVED: {
    subject: 'Return Received - Account Frozen',
    body: 'We have received a return on your account. Your account has been temporarily frozen pending review. Please contact us for more information.'
  },
  DISCLOSURES_RESIGN: {
    subject: 'Disclosures Require Re-Signature',
    body: 'Our terms have been updated. Please review and re-sign the updated disclosures to continue using your account.'
  }
};

export default function ComposeMessage({ onCancel, onSuccess, preselectedCustomer, preselectedAccount }) {
    const [formData, setFormData] = useState({
        customerId: preselectedCustomer || '',
        accountId: preselectedAccount || '',
        subject: '',
        body: '',
        template: ''
    });

    const { data: customers = [] } = useQuery({
        queryKey: ['customers'],
        queryFn: () => base44.entities.PassportCustomer.list(),
        initialData: []
    });

    const { data: accounts = [] } = useQuery({
        queryKey: ['accounts', formData.customerId],
        queryFn: () => base44.entities.PassportAccount.filter({ 
            customerExternalId: formData.customerId 
        }),
        initialData: [],
        enabled: !!formData.customerId
    });

    const createMutation = useMutation({
        mutationFn: async (data) => {
            const user = await base44.auth.me();
            
            // Create thread
            const thread = await base44.entities.MessageThread.create({
                customerId: data.customerId,
                accountId: data.accountId || null,
                subject: data.subject,
                status: 'OPEN',
                lastMessageAt: new Date().toISOString()
            });

            // Create message
            const message = await base44.entities.Message.create({
                threadId: thread.id,
                senderType: 'PHOCIS_ADMIN',
                senderUserId: user.email,
                body: data.body,
                attachments: []
            });

            // Create receipt
            await base44.entities.MessageReceipt.create({
                messageId: message.id,
                customerId: data.customerId,
                deliveredAt: new Date().toISOString(),
                readAt: null
            });

            // Create notification
            await base44.entities.Notification.create({
                customerId: data.customerId,
                type: 'NEW_MESSAGE',
                entityRef: message.id,
                title: `New message: ${data.subject}`,
                body: data.body.substring(0, 100) + '...'
            });

            return thread;
        },
        onSuccess
    });

    const handleTemplateSelect = (templateKey) => {
        const template = TEMPLATES[templateKey];
        setFormData({
            ...formData,
            template: templateKey,
            subject: template.subject,
            body: template.body
        });
    };

    const handleSubmit = (e) => {
        e.preventDefault();
        createMutation.mutate(formData);
    };

    return (
        <div className="min-h-screen p-6" style={{ backgroundColor: '#021D12' }}>
            <div className="max-w-3xl mx-auto">
                <Card style={{ backgroundColor: '#021D1240', borderColor: '#31C16B40' }}>
                    <CardHeader>
                        <div className="flex justify-between items-center">
                            <CardTitle style={{ color: '#31C16B' }}>Send Update to Lender</CardTitle>
                            <Button variant="ghost" size="icon" onClick={onCancel}>
                                <X className="w-5 h-5" style={{ color: '#9AA5A0' }} />
                            </Button>
                        </div>
                    </CardHeader>
                    <CardContent>
                        <form onSubmit={handleSubmit} className="space-y-4">
                            <div>
                                <Label style={{ color: '#ADE6C4' }}>Template (Optional)</Label>
                                <Select value={formData.template} onValueChange={handleTemplateSelect}>
                                    <SelectTrigger style={{ backgroundColor: '#021D12', borderColor: '#31C16B40', color: '#ADE6C4' }}>
                                        <SelectValue placeholder="Choose a template..." />
                                    </SelectTrigger>
                                    <SelectContent>
                                        {Object.entries(TEMPLATES).map(([key, template]) => (
                                            <SelectItem key={key} value={key}>
                                                {template.subject}
                                            </SelectItem>
                                        ))}
                                    </SelectContent>
                                </Select>
                            </div>

                            <div>
                                <Label style={{ color: '#ADE6C4' }}>Customer *</Label>
                                <Select 
                                    value={formData.customerId} 
                                    onValueChange={(value) => setFormData({...formData, customerId: value, accountId: ''})}
                                    disabled={!!preselectedCustomer}
                                >
                                    <SelectTrigger style={{ backgroundColor: '#021D12', borderColor: '#31C16B40', color: '#ADE6C4' }}>
                                        <SelectValue placeholder="Select customer..." />
                                    </SelectTrigger>
                                    <SelectContent>
                                        {customers.map(customer => (
                                            <SelectItem key={customer.externalId} value={customer.externalId}>
                                                {customer.legalName}
                                            </SelectItem>
                                        ))}
                                    </SelectContent>
                                </Select>
                            </div>

                            <div>
                                <Label style={{ color: '#ADE6C4' }}>Account (Optional)</Label>
                                <Select 
                                    value={formData.accountId} 
                                    onValueChange={(value) => setFormData({...formData, accountId: value})}
                                    disabled={!formData.customerId || !!preselectedAccount}
                                >
                                    <SelectTrigger style={{ backgroundColor: '#021D12', borderColor: '#31C16B40', color: '#ADE6C4' }}>
                                        <SelectValue placeholder="General message (no specific account)" />
                                    </SelectTrigger>
                                    <SelectContent>
                                        <SelectItem value={null}>General message</SelectItem>
                                        {accounts.map(account => (
                                            <SelectItem key={account.id} value={account.id}>
                                                {account.nickname || account.loanNumber || account.accountNumber}
                                            </SelectItem>
                                        ))}
                                    </SelectContent>
                                </Select>
                            </div>

                            <div>
                                <Label style={{ color: '#ADE6C4' }}>Subject *</Label>
                                <Input
                                    required
                                    value={formData.subject}
                                    onChange={(e) => setFormData({...formData, subject: e.target.value})}
                                    style={{ backgroundColor: '#021D12', borderColor: '#31C16B40', color: '#ADE6C4' }}
                                    placeholder="Message subject"
                                />
                            </div>

                            <div>
                                <Label style={{ color: '#ADE6C4' }}>Message *</Label>
                                <Textarea
                                    required
                                    value={formData.body}
                                    onChange={(e) => setFormData({...formData, body: e.target.value})}
                                    style={{ backgroundColor: '#021D12', borderColor: '#31C16B40', color: '#ADE6C4' }}
                                    rows={8}
                                    placeholder="Type your message..."
                                />
                            </div>

                            <div className="flex justify-end gap-3 pt-4">
                                <Button 
                                    type="button" 
                                    variant="outline" 
                                    onClick={onCancel}
                                    style={{ borderColor: '#31C16B40', color: '#9AA5A0' }}
                                >
                                    Cancel
                                </Button>
                                <Button 
                                    type="submit" 
                                    disabled={createMutation.isPending}
                                    style={{ backgroundColor: '#31C16B', color: '#021D12' }}
                                >
                                    {createMutation.isPending ? (
                                        <><Loader2 className="w-4 h-4 mr-2 animate-spin" /> Sending...</>
                                    ) : (
                                        <><Send className="w-4 h-4 mr-2" /> Send Message</>
                                    )}
                                </Button>
                            </div>
                        </form>
                    </CardContent>
                </Card>
            </div>
        </div>
    );
}