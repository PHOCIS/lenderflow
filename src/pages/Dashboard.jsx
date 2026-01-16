import React, { useState, useEffect } from 'react';
import { base44 } from '@/api/base44Client';
import { useQuery } from '@tanstack/react-query';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { DollarSign, TrendingUp, Briefcase, Activity } from 'lucide-react';
import { Link } from 'react-router-dom';
import { createPageUrl } from '@/utils';

export default function Dashboard() {
    const { data: projects, isLoading: projectsLoading } = useQuery({
        queryKey: ['projects'],
        queryFn: () => base44.entities.Project.list('-created_date'),
        initialData: []
    });

    const { data: accounts, isLoading: accountsLoading } = useQuery({
        queryKey: ['accounts'],
        queryFn: () => base44.entities.PassportAccount.list(),
        initialData: []
    });

    const { data: drawRequests, isLoading: drawsLoading } = useQuery({
        queryKey: ['drawRequests'],
        queryFn: () => base44.entities.DrawRequest.list('-created_date', 10),
        initialData: []
    });

    const totalBalance = accounts.reduce((sum, acc) => sum + (acc.balance || 0), 0);
    const totalAvailable = accounts.reduce((sum, acc) => sum + (acc.availableBalance || 0), 0);
    const totalDisbursed = projects.reduce((sum, p) => sum + (p.budgetUsed || 0), 0);
    const activeDraws = drawRequests.filter(d => d.status !== 'PAID' && d.status !== 'REJECTED').length;

    return (
        <div className="min-h-screen bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900 p-6">
            <div className="max-w-7xl mx-auto">
                <div className="mb-8">
                    <h1 className="text-3xl font-bold text-white mb-2">Dashboard</h1>
                    <p className="text-slate-400">Private Money Lending Platform</p>
                </div>

                {/* Stats Cards */}
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
                    <Card className="bg-slate-800/50 border-slate-700 backdrop-blur">
                        <CardHeader className="pb-3">
                            <CardTitle className="text-sm font-medium text-slate-400">Total Balance</CardTitle>
                        </CardHeader>
                        <CardContent>
                            {accountsLoading ? (
                                <Skeleton className="h-8 w-32 bg-slate-700" />
                            ) : (
                                <div className="flex items-center justify-between">
                                    <div className="text-3xl font-bold text-white">
                                        ${totalBalance.toLocaleString()}
                                    </div>
                                    <DollarSign className="h-8 w-8 text-green-500" />
                                </div>
                            )}
                        </CardContent>
                    </Card>

                    <Card className="bg-slate-800/50 border-slate-700 backdrop-blur">
                        <CardHeader className="pb-3">
                            <CardTitle className="text-sm font-medium text-slate-400">Available Funds</CardTitle>
                        </CardHeader>
                        <CardContent>
                            {accountsLoading ? (
                                <Skeleton className="h-8 w-32 bg-slate-700" />
                            ) : (
                                <div className="flex items-center justify-between">
                                    <div className="text-3xl font-bold text-emerald-400">
                                        ${totalAvailable.toLocaleString()}
                                    </div>
                                    <TrendingUp className="h-8 w-8 text-emerald-500" />
                                </div>
                            )}
                        </CardContent>
                    </Card>

                    <Card className="bg-slate-800/50 border-slate-700 backdrop-blur">
                        <CardHeader className="pb-3">
                            <CardTitle className="text-sm font-medium text-slate-400">Total Disbursed</CardTitle>
                        </CardHeader>
                        <CardContent>
                            {projectsLoading ? (
                                <Skeleton className="h-8 w-32 bg-slate-700" />
                            ) : (
                                <div className="flex items-center justify-between">
                                    <div className="text-3xl font-bold text-blue-400">
                                        ${totalDisbursed.toLocaleString()}
                                    </div>
                                    <Briefcase className="h-8 w-8 text-blue-500" />
                                </div>
                            )}
                        </CardContent>
                    </Card>

                    <Card className="bg-slate-800/50 border-slate-700 backdrop-blur">
                        <CardHeader className="pb-3">
                            <CardTitle className="text-sm font-medium text-slate-400">Active Draws</CardTitle>
                        </CardHeader>
                        <CardContent>
                            {drawsLoading ? (
                                <Skeleton className="h-8 w-32 bg-slate-700" />
                            ) : (
                                <div className="flex items-center justify-between">
                                    <div className="text-3xl font-bold text-yellow-400">
                                        {activeDraws}
                                    </div>
                                    <Activity className="h-8 w-8 text-yellow-500" />
                                </div>
                            )}
                        </CardContent>
                    </Card>
                </div>

                {/* Recent Activity */}
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                    <Card className="bg-slate-800/50 border-slate-700 backdrop-blur">
                        <CardHeader>
                            <CardTitle className="text-white">My Projects</CardTitle>
                        </CardHeader>
                        <CardContent>
                            <div className="space-y-3">
                                {projectsLoading ? (
                                    Array(3).fill(0).map((_, i) => (
                                        <Skeleton key={i} className="h-16 bg-slate-700" />
                                    ))
                                ) : projects.slice(0, 5).map(project => (
                                    <Link
                                        key={project.id}
                                        to={createPageUrl('Projects')}
                                        className="block p-4 bg-slate-700/30 hover:bg-slate-700/50 rounded-lg transition-colors"
                                    >
                                        <div className="flex justify-between items-start">
                                            <div>
                                                <p className="font-medium text-white">{project.projectName}</p>
                                                <p className="text-sm text-slate-400 mt-1">
                                                    Budget: ${project.totalBudget?.toLocaleString()}
                                                </p>
                                            </div>
                                            <div className="text-right">
                                                <p className="text-sm text-emerald-400">
                                                    ${project.availableBalance?.toLocaleString()}
                                                </p>
                                                <p className="text-xs text-slate-500">available</p>
                                            </div>
                                        </div>
                                    </Link>
                                ))}
                                {!projectsLoading && projects.length === 0 && (
                                    <p className="text-slate-400 text-center py-8">No projects yet</p>
                                )}
                            </div>
                        </CardContent>
                    </Card>

                    <Card className="bg-slate-800/50 border-slate-700 backdrop-blur">
                        <CardHeader>
                            <CardTitle className="text-white">Recent Activity</CardTitle>
                        </CardHeader>
                        <CardContent>
                            <div className="space-y-3">
                                {drawsLoading ? (
                                    Array(3).fill(0).map((_, i) => (
                                        <Skeleton key={i} className="h-16 bg-slate-700" />
                                    ))
                                ) : drawRequests.slice(0, 5).map(draw => (
                                    <Link
                                        key={draw.id}
                                        to={createPageUrl('DrawRequests')}
                                        className="block p-4 bg-slate-700/30 hover:bg-slate-700/50 rounded-lg transition-colors"
                                    >
                                        <div className="flex justify-between items-start">
                                            <div>
                                                <p className="font-medium text-white">{draw.drawNumber}</p>
                                                <p className="text-sm text-slate-400 mt-1">
                                                    {draw.status.replace(/_/g, ' ')}
                                                </p>
                                            </div>
                                            <div className="text-right">
                                                <p className="text-sm text-white">
                                                    ${draw.requestedAmount?.toLocaleString()}
                                                </p>
                                                <p className="text-xs text-slate-500">
                                                    {new Date(draw.created_date).toLocaleDateString()}
                                                </p>
                                            </div>
                                        </div>
                                    </Link>
                                ))}
                                {!drawsLoading && drawRequests.length === 0 && (
                                    <p className="text-slate-400 text-center py-8">No recent activity</p>
                                )}
                            </div>
                        </CardContent>
                    </Card>
                </div>
            </div>
        </div>
    );
}