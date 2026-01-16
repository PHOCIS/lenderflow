import React, { useState } from 'react';
import { base44 } from '@/api/base44Client';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Checkbox } from '@/components/ui/checkbox';
import { Label } from '@/components/ui/label';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Shield, Users, AlertCircle } from 'lucide-react';
import {
    Dialog,
    DialogContent,
    DialogHeader,
    DialogTitle,
    DialogTrigger,
} from '@/components/ui/dialog';

const AVAILABLE_ROLES = [
    { id: 'Revenue Viewer', label: 'Revenue Viewer', description: 'View revenue reports and earnings data' },
    { id: 'Compliance Officer', label: 'Compliance Officer', description: 'Review compliance documents and audit logs' },
    { id: 'Draw Approver', label: 'Draw Approver', description: 'Approve and reject draw requests' },
    { id: 'Account Manager', label: 'Account Manager', description: 'Manage customer accounts and settings' },
    { id: 'Support Specialist', label: 'Support Specialist', description: 'Access support tools and messaging' }
];

export default function UserManagementPage() {
    const [editingUser, setEditingUser] = useState(null);
    const [selectedRoles, setSelectedRoles] = useState([]);
    const queryClient = useQueryClient();

    const { data: currentUser } = useQuery({
        queryKey: ['current-user'],
        queryFn: () => base44.auth.me()
    });

    const { data: users, isLoading } = useQuery({
        queryKey: ['all-users'],
        queryFn: () => base44.entities.User.list('-created_date'),
        initialData: []
    });

    const updateRolesMutation = useMutation({
        mutationFn: ({ userId, customRoles }) => 
            base44.entities.User.update(userId, { customRoles }),
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ['all-users'] });
            setEditingUser(null);
            setSelectedRoles([]);
        }
    });

    if (currentUser?.role !== 'admin') {
        return (
            <div className="min-h-screen p-6 flex items-center justify-center" style={{ backgroundColor: '#021D12' }}>
                <Alert style={{ backgroundColor: '#FF000020', borderColor: '#FF0000', maxWidth: '500px' }}>
                    <AlertCircle className="w-4 h-4" style={{ color: '#FF0000' }} />
                    <AlertDescription style={{ color: '#FF0000' }}>
                        Access Denied: Admin privileges required
                    </AlertDescription>
                </Alert>
            </div>
        );
    }

    const handleEditRoles = (user) => {
        setEditingUser(user);
        setSelectedRoles(user.customRoles || []);
    };

    const handleToggleRole = (roleId) => {
        setSelectedRoles(prev => 
            prev.includes(roleId) 
                ? prev.filter(r => r !== roleId)
                : [...prev, roleId]
        );
    };

    const handleSaveRoles = () => {
        updateRolesMutation.mutate({
            userId: editingUser.id,
            customRoles: selectedRoles
        });
    };

    return (
        <div className="min-h-screen p-6" style={{ backgroundColor: '#021D12' }}>
            <div className="max-w-7xl mx-auto">
                <div className="mb-8">
                    <div className="flex items-center gap-3 mb-2">
                        <Users className="w-8 h-8" style={{ color: '#31C16B' }} />
                        <h1 className="text-3xl font-bold" style={{ color: '#31C16B' }}>
                            User Management
                        </h1>
                    </div>
                    <p style={{ color: '#9AA5A0' }}>
                        Manage user roles and permissions for sensitive features
                    </p>
                </div>

                <Alert className="mb-6" style={{ backgroundColor: '#31C16B20', borderColor: '#31C16B40' }}>
                    <Shield className="w-4 h-4" style={{ color: '#31C16B' }} />
                    <AlertDescription style={{ color: '#ADE6C4' }}>
                        <strong>Permission Model:</strong> Base roles (admin/user) determine core access. 
                        Custom roles grant granular permissions for revenue, compliance, and operational features.
                    </AlertDescription>
                </Alert>

                <Card style={{ backgroundColor: '#021D1240', borderColor: '#31C16B40' }}>
                    <CardHeader>
                        <CardTitle style={{ color: '#31C16B' }}>Active Users</CardTitle>
                    </CardHeader>
                    <CardContent>
                        <div className="space-y-3">
                            {users.map(user => (
                                <div
                                    key={user.id}
                                    className="p-4 rounded-lg flex items-center justify-between"
                                    style={{ backgroundColor: '#021D12', borderColor: '#31C16B40', borderWidth: 1 }}
                                >
                                    <div className="flex-1">
                                        <div className="flex items-center gap-3 mb-2">
                                            <span className="font-semibold" style={{ color: '#31C16B' }}>
                                                {user.full_name || user.email}
                                            </span>
                                            <Badge style={{ 
                                                backgroundColor: user.role === 'admin' ? '#31C16B40' : '#31C16B20',
                                                color: '#31C16B'
                                            }}>
                                                {user.role}
                                            </Badge>
                                        </div>
                                        <p className="text-sm mb-2" style={{ color: '#9AA5A0' }}>
                                            {user.email}
                                        </p>
                                        {user.customRoles && user.customRoles.length > 0 && (
                                            <div className="flex flex-wrap gap-2">
                                                {user.customRoles.map(role => (
                                                    <Badge 
                                                        key={role}
                                                        variant="outline"
                                                        style={{ borderColor: '#31C16B40', color: '#ADE6C4' }}
                                                    >
                                                        {role}
                                                    </Badge>
                                                ))}
                                            </div>
                                        )}
                                    </div>
                                    <Dialog>
                                        <DialogTrigger asChild>
                                            <Button
                                                onClick={() => handleEditRoles(user)}
                                                variant="outline"
                                                style={{ borderColor: '#31C16B40', color: '#31C16B' }}
                                            >
                                                Edit Roles
                                            </Button>
                                        </DialogTrigger>
                                        <DialogContent style={{ backgroundColor: '#021D12', borderColor: '#31C16B40' }}>
                                            <DialogHeader>
                                                <DialogTitle style={{ color: '#31C16B' }}>
                                                    Edit Roles: {editingUser?.full_name || editingUser?.email}
                                                </DialogTitle>
                                            </DialogHeader>
                                            <div className="space-y-4 py-4">
                                                {AVAILABLE_ROLES.map(role => (
                                                    <div
                                                        key={role.id}
                                                        className="flex items-start gap-3 p-3 rounded-lg"
                                                        style={{ backgroundColor: '#31C16B10', borderColor: '#31C16B40', borderWidth: 1 }}
                                                    >
                                                        <Checkbox
                                                            id={role.id}
                                                            checked={selectedRoles.includes(role.id)}
                                                            onCheckedChange={() => handleToggleRole(role.id)}
                                                        />
                                                        <div className="flex-1">
                                                            <Label 
                                                                htmlFor={role.id}
                                                                className="font-semibold cursor-pointer"
                                                                style={{ color: '#31C16B' }}
                                                            >
                                                                {role.label}
                                                            </Label>
                                                            <p className="text-xs mt-1" style={{ color: '#9AA5A0' }}>
                                                                {role.description}
                                                            </p>
                                                        </div>
                                                    </div>
                                                ))}
                                            </div>
                                            <div className="flex justify-end gap-2">
                                                <Button
                                                    variant="outline"
                                                    onClick={() => setEditingUser(null)}
                                                    style={{ borderColor: '#31C16B40', color: '#9AA5A0' }}
                                                >
                                                    Cancel
                                                </Button>
                                                <Button
                                                    onClick={handleSaveRoles}
                                                    disabled={updateRolesMutation.isPending}
                                                    style={{ backgroundColor: '#31C16B', color: '#021D12' }}
                                                >
                                                    Save Roles
                                                </Button>
                                            </div>
                                        </DialogContent>
                                    </Dialog>
                                </div>
                            ))}
                        </div>
                    </CardContent>
                </Card>

                <div className="mt-6 p-4 rounded-lg" style={{ backgroundColor: '#31C16B10', borderColor: '#31C16B40', borderWidth: 1 }}>
                    <h4 className="font-semibold mb-3" style={{ color: '#31C16B' }}>Role Permissions Matrix</h4>
                    <div className="grid md:grid-cols-2 gap-3 text-sm">
                        <div>
                            <span style={{ color: '#ADE6C4' }}>Revenue Viewer:</span>
                            <span style={{ color: '#9AA5A0' }}> Admin Revenue page, earnings data</span>
                        </div>
                        <div>
                            <span style={{ color: '#ADE6C4' }}>Compliance Officer:</span>
                            <span style={{ color: '#9AA5A0' }}> Document review, audit logs</span>
                        </div>
                        <div>
                            <span style={{ color: '#ADE6C4' }}>Draw Approver:</span>
                            <span style={{ color: '#9AA5A0' }}> Approve/reject draw requests</span>
                        </div>
                        <div>
                            <span style={{ color: '#ADE6C4' }}>Account Manager:</span>
                            <span style={{ color: '#9AA5A0' }}> Customer account management</span>
                        </div>
                        <div>
                            <span style={{ color: '#ADE6C4' }}>Support Specialist:</span>
                            <span style={{ color: '#9AA5A0' }}> Messaging, notifications, help desk</span>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
}