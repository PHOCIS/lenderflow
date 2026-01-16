import React, { useState } from 'react';
import { base44 } from '@/api/base44Client';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { ArrowLeft, User, Shield, Paperclip } from 'lucide-react';

export default function MessageThreadView({ thread, onBack }) {
    const queryClient = useQueryClient();
    const [user, setUser] = useState(null);

    React.useEffect(() => {
        base44.auth.me().then(setUser);
    }, []);

    const { data: messages = [] } = useQuery({
        queryKey: ['messages', thread.id],
        queryFn: () => base44.entities.Message.filter({ 
            threadId: thread.id 
        }, 'created_date'),
        enabled: !!thread
    });

    // Mark messages as read
    React.useEffect(() => {
        if (!user || !messages.length) return;
        
        const markAsRead = async () => {
            for (const message of messages) {
                if (message.senderType !== 'CUSTOMER') {
                    const receipts = await base44.entities.MessageReceipt.filter({ 
                        messageId: message.id,
                        customerId: user.email,
                        readAt: null
                    });
                    for (const receipt of receipts) {
                        await base44.entities.MessageReceipt.update(receipt.id, {
                            readAt: new Date().toISOString()
                        });
                    }
                    
                    // Mark notification as read
                    const notifications = await base44.entities.Notification.filter({
                        customerId: user.email,
                        entityRef: message.id,
                        readAt: null
                    });
                    for (const notif of notifications) {
                        await base44.entities.Notification.update(notif.id, {
                            readAt: new Date().toISOString()
                        });
                    }
                }
            }
            queryClient.invalidateQueries({ queryKey: ['unread-notifications'] });
            queryClient.invalidateQueries({ queryKey: ['unread-counts'] });
        };
        
        markAsRead();
    }, [messages, user]);

    return (
        <div className="min-h-screen p-6" style={{ backgroundColor: '#021D12' }}>
            <div className="max-w-4xl mx-auto">
                <Button 
                    variant="ghost" 
                    onClick={onBack}
                    className="mb-6"
                    style={{ color: '#31C16B' }}
                >
                    <ArrowLeft className="w-4 h-4 mr-2" />
                    Back to Messages
                </Button>

                <Card className="mb-6" style={{ backgroundColor: '#021D1240', borderColor: '#31C16B40' }}>
                    <CardContent className="p-6">
                        <div className="flex justify-between items-start">
                            <div>
                                <h1 className="text-2xl font-bold mb-2" style={{ color: '#31C16B' }}>
                                    {thread.subject}
                                </h1>
                                <p className="text-sm" style={{ color: '#9AA5A0' }}>
                                    {thread.accountId ? 'Account-specific message' : 'General message'}
                                </p>
                            </div>
                            <Badge 
                                variant="outline"
                                style={{ 
                                    borderColor: thread.status === 'OPEN' ? '#31C16B40' : '#9AA5A040',
                                    color: thread.status === 'OPEN' ? '#31C16B' : '#9AA5A0'
                                }}
                            >
                                {thread.status}
                            </Badge>
                        </div>
                    </CardContent>
                </Card>

                <div className="space-y-4">
                    {messages.map((message) => {
                        const isAdmin = message.senderType === 'PHOCIS_ADMIN';
                        return (
                            <Card 
                                key={message.id}
                                style={{ 
                                    backgroundColor: isAdmin ? '#021D1240' : '#31C16B20',
                                    borderColor: isAdmin ? '#31C16B40' : '#31C16B60'
                                }}
                            >
                                <CardContent className="p-4">
                                    <div className="flex items-start gap-3">
                                        <div 
                                            className="p-2 rounded-full"
                                            style={{ backgroundColor: isAdmin ? '#31C16B20' : '#31C16B40' }}
                                        >
                                            {isAdmin ? (
                                                <Shield className="w-4 h-4" style={{ color: '#31C16B' }} />
                                            ) : (
                                                <User className="w-4 h-4" style={{ color: '#31C16B' }} />
                                            )}
                                        </div>
                                        <div className="flex-1">
                                            <div className="flex items-center gap-2 mb-2">
                                                <span className="font-semibold text-sm" style={{ color: '#31C16B' }}>
                                                    {isAdmin ? 'PHOCIS Team' : 'You'}
                                                </span>
                                                <span className="text-xs" style={{ color: '#9AA5A0' }}>
                                                    {new Date(message.created_date).toLocaleString()}
                                                </span>
                                            </div>
                                            <p className="text-sm whitespace-pre-wrap" style={{ color: '#ADE6C4' }}>
                                                {message.body}
                                            </p>
                                            {message.attachments?.length > 0 && (
                                                <div className="mt-3 space-y-2">
                                                    {message.attachments.map((url, idx) => (
                                                        <a 
                                                            key={idx}
                                                            href={url}
                                                            target="_blank"
                                                            rel="noopener noreferrer"
                                                            className="flex items-center gap-2 text-sm hover:underline"
                                                            style={{ color: '#31C16B' }}
                                                        >
                                                            <Paperclip className="w-3 h-3" />
                                                            Attachment {idx + 1}
                                                        </a>
                                                    ))}
                                                </div>
                                            )}
                                        </div>
                                    </div>
                                </CardContent>
                            </Card>
                        );
                    })}
                </div>
            </div>
        </div>
    );
}