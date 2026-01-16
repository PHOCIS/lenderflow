import React, { useState } from 'react';
import { base44 } from '@/api/base44Client';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { MessageSquare, ArrowLeft, Paperclip } from 'lucide-react';
import MessageThreadView from '../components/messages/MessageThreadView';
import ComposeMessage from '../components/messages/ComposeMessage';

export default function MessagesPage() {
    const [selectedThread, setSelectedThread] = useState(null);
    const [showCompose, setShowCompose] = useState(false);
    const [user, setUser] = useState(null);
    const queryClient = useQueryClient();

    React.useEffect(() => {
        base44.auth.me().then(setUser);
    }, []);

    const { data: threads, isLoading } = useQuery({
        queryKey: ['message-threads', user?.email],
        queryFn: () => base44.entities.MessageThread.filter({ 
            customerId: user.email 
        }, '-lastMessageAt'),
        initialData: [],
        enabled: !!user
    });

    const { data: unreadCounts = {} } = useQuery({
        queryKey: ['unread-counts', user?.email],
        queryFn: async () => {
            if (!user) return {};
            const receipts = await base44.entities.MessageReceipt.filter({ 
                customerId: user.email,
                readAt: null 
            });
            const counts = {};
            for (const receipt of receipts) {
                const messages = await base44.entities.Message.filter({ id: receipt.messageId });
                if (messages[0]) {
                    counts[messages[0].threadId] = (counts[messages[0].threadId] || 0) + 1;
                }
            }
            return counts;
        },
        enabled: !!user
    });

    if (!user) {
        return <div className="p-6" style={{ color: '#9AA5A0' }}>Loading...</div>;
    }

    if (user.role === 'admin' && showCompose) {
        return (
            <ComposeMessage 
                onCancel={() => setShowCompose(false)}
                onSuccess={() => {
                    setShowCompose(false);
                    queryClient.invalidateQueries({ queryKey: ['message-threads'] });
                }}
            />
        );
    }

    if (selectedThread) {
        return (
            <MessageThreadView
                thread={selectedThread}
                onBack={() => {
                    setSelectedThread(null);
                    queryClient.invalidateQueries({ queryKey: ['message-threads'] });
                    queryClient.invalidateQueries({ queryKey: ['unread-notifications'] });
                }}
            />
        );
    }

    return (
        <div className="min-h-screen p-6" style={{ backgroundColor: '#021D12' }}>
            <div className="max-w-4xl mx-auto">
                <div className="flex justify-between items-center mb-6">
                    <h1 className="text-3xl font-bold" style={{ color: '#31C16B' }}>Messages</h1>
                    {user.role === 'admin' && (
                        <Button 
                            onClick={() => setShowCompose(true)}
                            style={{ backgroundColor: '#31C16B', color: '#021D12' }}
                        >
                            <MessageSquare className="w-4 h-4 mr-2" />
                            Send Update
                        </Button>
                    )}
                </div>

                <div className="space-y-3">
                    {isLoading ? (
                        <div style={{ color: '#9AA5A0' }}>Loading messages...</div>
                    ) : threads.length === 0 ? (
                        <Card style={{ backgroundColor: '#021D1240', borderColor: '#31C16B40' }}>
                            <CardContent className="p-8 text-center">
                                <MessageSquare className="w-12 h-12 mx-auto mb-3" style={{ color: '#9AA5A0' }} />
                                <p style={{ color: '#9AA5A0' }}>No messages yet</p>
                            </CardContent>
                        </Card>
                    ) : (
                        threads.map(thread => {
                            const unreadCount = unreadCounts[thread.id] || 0;
                            return (
                                <Card 
                                    key={thread.id}
                                    className="cursor-pointer hover:border-[#31C16B] transition-colors"
                                    style={{ backgroundColor: '#021D1240', borderColor: '#31C16B40' }}
                                    onClick={() => setSelectedThread(thread)}
                                >
                                    <CardContent className="p-4">
                                        <div className="flex justify-between items-start">
                                            <div className="flex-1">
                                                <div className="flex items-center gap-3 mb-1">
                                                    <h3 className="font-semibold" style={{ color: '#31C16B' }}>
                                                        {thread.subject}
                                                    </h3>
                                                    {unreadCount > 0 && (
                                                        <Badge style={{ backgroundColor: '#31C16B', color: '#021D12' }}>
                                                            {unreadCount} new
                                                        </Badge>
                                                    )}
                                                </div>
                                                <p className="text-sm" style={{ color: '#9AA5A0' }}>
                                                    {thread.accountId ? 'Account-specific' : 'General'} • 
                                                    {' '}{new Date(thread.lastMessageAt || thread.created_date).toLocaleDateString()}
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
                            );
                        })
                    )}
                </div>
            </div>
        </div>
    );
}