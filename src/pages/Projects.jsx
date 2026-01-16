import React, { useState } from 'react';
import { base44 } from '@/api/base44Client';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Plus, Briefcase, DollarSign } from 'lucide-react';
import ProjectForm from '../components/projects/ProjectForm';

export default function Projects() {
    const [showForm, setShowForm] = useState(false);
    const queryClient = useQueryClient();

    const { data: projects, isLoading } = useQuery({
        queryKey: ['projects'],
        queryFn: () => base44.entities.Project.list('-created_date'),
        initialData: []
    });

    const createProject = useMutation({
        mutationFn: (data) => base44.entities.Project.create(data),
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ['projects'] });
            setShowForm(false);
        }
    });

    const statusColors = {
        ACTIVE: 'bg-green-500/20 text-green-400 border-green-500/50',
        COMPLETED: 'bg-blue-500/20 text-blue-400 border-blue-500/50',
        SUSPENDED: 'bg-yellow-500/20 text-yellow-400 border-yellow-500/50',
        CLOSED: 'bg-gray-500/20 text-gray-400 border-gray-500/50'
    };

    return (
        <div className="min-h-screen bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900 p-6">
            <div className="max-w-7xl mx-auto">
                <div className="flex justify-between items-center mb-8">
                    <div>
                        <h1 className="text-3xl font-bold text-white mb-2">My Projects</h1>
                        <p className="text-slate-400">Manage lending projects and draw requests</p>
                    </div>
                    <Button 
                        onClick={() => setShowForm(!showForm)}
                        className="bg-emerald-600 hover:bg-emerald-700"
                    >
                        <Plus className="w-5 h-5 mr-2" />
                        New Project
                    </Button>
                </div>

                {showForm && (
                    <ProjectForm
                        onSubmit={(data) => createProject.mutate(data)}
                        onCancel={() => setShowForm(false)}
                    />
                )}

                <div className="grid grid-cols-1 lg:grid-cols-2 xl:grid-cols-3 gap-6">
                    {isLoading ? (
                        Array(6).fill(0).map((_, i) => (
                            <Card key={i} className="bg-slate-800/50 border-slate-700">
                                <CardHeader>
                                    <div className="space-y-2">
                                        <div className="h-6 bg-slate-700 rounded w-3/4 animate-pulse" />
                                        <div className="h-4 bg-slate-700 rounded w-1/2 animate-pulse" />
                                    </div>
                                </CardHeader>
                            </Card>
                        ))
                    ) : (
                        projects.map(project => (
                            <Card key={project.id} className="bg-slate-800/50 border-slate-700 hover:border-emerald-500/50 transition-all cursor-pointer">
                                <CardHeader>
                                    <div className="flex justify-between items-start mb-4">
                                        <Briefcase className="h-8 w-8 text-emerald-500" />
                                        <Badge variant="outline" className={statusColors[project.status]}>
                                            {project.status}
                                        </Badge>
                                    </div>
                                    <CardTitle className="text-white text-xl">{project.projectName}</CardTitle>
                                    {project.borrowerName && (
                                        <p className="text-sm text-slate-400 mt-1">{project.borrowerName}</p>
                                    )}
                                </CardHeader>
                                <CardContent className="space-y-4">
                                    <div className="grid grid-cols-2 gap-4">
                                        <div>
                                            <p className="text-xs text-slate-400">Total Budget</p>
                                            <p className="text-lg font-bold text-white">
                                                ${project.totalBudget?.toLocaleString()}
                                            </p>
                                        </div>
                                        <div>
                                            <p className="text-xs text-slate-400">Available</p>
                                            <p className="text-lg font-bold text-emerald-400">
                                                ${project.availableBalance?.toLocaleString() || '0'}
                                            </p>
                                        </div>
                                    </div>
                                    <div className="pt-3 border-t border-slate-700">
                                        <div className="flex justify-between text-sm">
                                            <span className="text-slate-400">Budget Used</span>
                                            <span className="text-white font-medium">
                                                ${project.budgetUsed?.toLocaleString() || '0'}
                                            </span>
                                        </div>
                                    </div>
                                </CardContent>
                            </Card>
                        ))
                    )}
                </div>

                {!isLoading && projects.length === 0 && (
                    <div className="text-center py-16">
                        <Briefcase className="h-16 w-16 text-slate-600 mx-auto mb-4" />
                        <p className="text-slate-400 text-lg mb-4">No projects yet</p>
                        <Button onClick={() => setShowForm(true)} className="bg-emerald-600 hover:bg-emerald-700">
                            Create Your First Project
                        </Button>
                    </div>
                )}
            </div>
        </div>
    );
}