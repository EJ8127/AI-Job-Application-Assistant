'use client';

import React, { useEffect, useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import {
    Plus,
    Search,
    User,
    Mail,
    Phone,
    Briefcase,
    Star,
    CheckCircle2,
    XCircle,
    Clock,
    Filter,
    FileText,
} from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import {
    getProfessionalReferences,
    deleteProfessionalReference,
    getReferenceRequests,
    type ProfessionalReference,
    type ReferencesResponse,
    type ReferenceRequest,
} from '@/lib/reference.api';
import ReferenceForm from './ReferenceForm';
import ReferenceCard from './ReferenceCard';
import ReferenceRequestList from './ReferenceRequestList';
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from '@/components/ui/select';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';

export default function ReferenceManagement() {
    const { user } = useAuth();
    const [loading, setLoading] = useState(true);
    const [references, setReferences] = useState<ProfessionalReference[]>([]);
    const [selectedReference, setSelectedReference] = useState<ProfessionalReference | null>(null);
    const [viewMode, setViewMode] = useState<'list' | 'form' | 'detail'>('list');
    const [editingReference, setEditingReference] = useState<ProfessionalReference | null>(null);
    const [searchTerm, setSearchTerm] = useState('');
    const [filterType, setFilterType] = useState<string>('');
    const [filterAvailability, setFilterAvailability] = useState<string>('');
    const [currentPage, setCurrentPage] = useState(1);
    const [totalPages, setTotalPages] = useState(1);
    const [totalReferences, setTotalReferences] = useState(0);
    const [error, setError] = useState('');
    const [activeTab, setActiveTab] = useState('references');
    const [allRequests, setAllRequests] = useState<ReferenceRequest[]>([]);
    const [overallResponseRate, setOverallResponseRate] = useState(0);

    useEffect(() => {
        if (user) {
            loadReferences();
        }
    }, [user, currentPage, filterType, filterAvailability]);

    const loadReferences = async () => {
        if (!user?.uid) return;

        setLoading(true);
        try {
            const params: any = {
                page: currentPage,
                limit: 20,
            };

            if (searchTerm) params.search = searchTerm;
            if (filterType && filterType !== 'all') params.referenceType = filterType;
            if (filterAvailability === 'available') params.willingToProvide = true;
            if (filterAvailability === 'unavailable') params.willingToProvide = false;
            if (filterAvailability === 'active') params.isActive = true;
            if (filterAvailability === 'inactive') params.isActive = false;

            const response: ReferencesResponse = await getProfessionalReferences(params);

            setReferences(response.references);
            setTotalPages(response.pagination.totalPages);
            setTotalReferences(response.pagination.total);

            // Load all requests to calculate accurate overall response rate
            await loadAllRequests();
        } catch (error) {
            setError('Failed to load references');
        } finally {
            setLoading(false);
        }
    };

    const loadAllRequests = async () => {
        try {
            // Fetch all requests (no pagination limit to get complete data)
            const response = await getReferenceRequests({ limit: 1000 });
            setAllRequests(response.requests);

            // Calculate overall response rate directly from request data
            const totalRequests = response.requests.length;
            const completedRequests = response.requests.filter(req => req.status === 'completed').length;

            const responseRate = totalRequests > 0
                ? Math.round((completedRequests / totalRequests) * 100)
                : 0;

            console.log(`[Frontend] Overall Response Rate Calculation:`);
            console.log(`  - Total requests: ${totalRequests}`);
            console.log(`  - Completed requests: ${completedRequests}`);
            console.log(`  - Response rate: ${responseRate}%`);
            console.log(`  - All statuses:`, response.requests.map(r => r.status));

            setOverallResponseRate(responseRate);
        } catch (error) {
            console.error('Failed to load all requests:', error);
        }
    };

    const handleSearch = () => {
        setCurrentPage(1);
        loadReferences();
    };

    const handleDelete = async (id: string) => {
        if (!confirm('Are you sure you want to delete this reference?')) return;

        try {
            await deleteProfessionalReference(id);
            await loadReferences();
            if (selectedReference?.id === id) {
                setSelectedReference(null);
                setViewMode('list');
            }
        } catch (error: any) {
            alert(error.message || 'Failed to delete reference');
        }
    };

    const handleEdit = (reference: ProfessionalReference) => {
        setEditingReference(reference);
        setViewMode('form');
    };

    const handleAddNew = () => {
        setEditingReference(null);
        setViewMode('form');
    };

    const handleFormSuccess = () => {
        setViewMode('list');
        setEditingReference(null);
        loadReferences();
    };

    const handleFormCancel = () => {
        setViewMode('list');
        setEditingReference(null);
    };

    const getSuccessRateColor = (rate?: number | null) => {
        if (!rate) return 'text-gray-500';
        if (rate >= 80) return 'text-green-600';
        if (rate >= 60) return 'text-yellow-600';
        return 'text-red-600';
    };

    if (loading && references.length === 0) {
        return (
            <div className="flex items-center justify-center min-h-screen">
                <div>Loading references...</div>
            </div>
        );
    }

    return (
        <div className="container mx-auto py-6 px-4">
            <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
                <div className="flex items-center justify-between mb-6">
                    <div>
                        <h1 className="text-3xl font-bold">Professional References</h1>
                        <p className="text-gray-600 mt-1">
                            Manage your references and track reference requests
                        </p>
                    </div>
                    <TabsList>
                        <TabsTrigger value="references">
                            <User className="w-4 h-4 mr-2" />
                            References
                        </TabsTrigger>
                        <TabsTrigger value="requests">
                            <FileText className="w-4 h-4 mr-2" />
                            Requests
                        </TabsTrigger>
                    </TabsList>
                </div>

                <TabsContent value="references">
                    {viewMode === 'form' ? (
                        <ReferenceForm
                            reference={editingReference}
                            onSuccess={handleFormSuccess}
                            onCancel={handleFormCancel}
                        />
                    ) : (
                        <>
                            {/* Search and Filters */}
                            <Card className="mb-6">
                                <CardContent className="pt-6">
                                    <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                                        <div className="md:col-span-2">
                                            <div className="flex gap-2">
                                                <div className="relative flex-1">
                                                    <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4" />
                                                    <Input
                                                        placeholder="Search by name, company, or relationship..."
                                                        value={searchTerm}
                                                        onChange={(e) => setSearchTerm(e.target.value)}
                                                        onKeyDown={(e) => e.key === 'Enter' && handleSearch()}
                                                        className="pl-10"
                                                    />
                                                </div>
                                                <Button onClick={handleSearch} variant="outline">
                                                    Search
                                                </Button>
                                            </div>
                                        </div>
                                        <Select value={filterType} onValueChange={setFilterType}>
                                            <SelectTrigger>
                                                <SelectValue placeholder="Filter by type" />
                                            </SelectTrigger>
                                            <SelectContent>
                                                <SelectItem value="all">All Types</SelectItem>
                                                <SelectItem value="professional">Professional</SelectItem>
                                                <SelectItem value="academic">Academic</SelectItem>
                                                <SelectItem value="personal">Personal</SelectItem>
                                                <SelectItem value="character">Character</SelectItem>
                                            </SelectContent>
                                        </Select>
                                        <Select value={filterAvailability} onValueChange={setFilterAvailability}>
                                            <SelectTrigger>
                                                <SelectValue placeholder="Filter by availability" />
                                            </SelectTrigger>
                                            <SelectContent>
                                                <SelectItem value="all">All References</SelectItem>
                                                <SelectItem value="available">Available</SelectItem>
                                                <SelectItem value="unavailable">Unavailable</SelectItem>
                                                <SelectItem value="active">Active</SelectItem>
                                                <SelectItem value="inactive">Inactive</SelectItem>
                                            </SelectContent>
                                        </Select>
                                    </div>
                                </CardContent>
                            </Card>

                            {/* Stats */}
                            <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
                                <Card>
                                    <CardContent className="pt-6">
                                        <div className="flex items-center justify-between">
                                            <div>
                                                <p className="text-sm text-gray-600">Total References</p>
                                                <p className="text-2xl font-bold">{totalReferences}</p>
                                            </div>
                                            <User className="w-8 h-8 text-blue-500" />
                                        </div>
                                    </CardContent>
                                </Card>
                                <Card>
                                    <CardContent className="pt-6">
                                        <div className="flex items-center justify-between">
                                            <div>
                                                <p className="text-sm text-gray-600">Available</p>
                                                <p className="text-2xl font-bold text-green-600">
                                                    {references.filter(r => {
                                                        const willing = r.willingToProvide ?? (r as any).willing_to_provide;
                                                        const active = r.isActive ?? (r as any).is_active;
                                                        return willing && active;
                                                    }).length}
                                                </p>
                                            </div>
                                            <CheckCircle2 className="w-8 h-8 text-green-500" />
                                        </div>
                                    </CardContent>
                                </Card>
                                <Card>
                                    <CardContent className="pt-6">
                                        <div className="flex items-center justify-between">
                                            <div>
                                                <p className="text-sm text-gray-600">Times Used</p>
                                                <p className="text-2xl font-bold">
                                                    {references.reduce((sum, r) => sum + (r.timesUsed || (r as any).times_used || 0), 0)}
                                                </p>
                                            </div>
                                            <FileText className="w-8 h-8 text-purple-500" />
                                        </div>
                                    </CardContent>
                                </Card>
                                <Card>
                                    <CardContent className="pt-6">
                                        <div className="flex items-center justify-between">
                                            <div>
                                                <p className="text-sm text-gray-600">Avg Response Rate</p>
                                                <p className="text-2xl font-bold text-yellow-600">
                                                    {overallResponseRate}%
                                                </p>
                                            </div>
                                            <Star className="w-8 h-8 text-yellow-500" />
                                        </div>
                                    </CardContent>
                                </Card>
                            </div>

                            {/* Header */}
                            <div className="flex items-center justify-between mb-6">
                                <h2 className="text-xl font-semibold">
                                    Your References ({totalReferences})
                                </h2>
                                <Button onClick={handleAddNew} className="bg-cyan-600 hover:bg-cyan-700">
                                    <Plus className="w-4 h-4 mr-2" />
                                    Add Reference
                                </Button>
                            </div>

                            {error && (
                                <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded mb-4">
                                    {error}
                                </div>
                            )}

                            {/* References List */}
                            {references.length === 0 ? (
                                <Card>
                                    <CardContent className="py-12 text-center">
                                        <User className="w-12 h-12 text-gray-400 mx-auto mb-4" />
                                        <h3 className="text-lg font-semibold mb-2">No references yet</h3>
                                        <p className="text-gray-600 mb-4">
                                            Add your first professional reference to get started
                                        </p>
                                        <Button onClick={handleAddNew} className="bg-cyan-600 hover:bg-cyan-700">
                                            <Plus className="w-4 h-4 mr-2" />
                                            Add Your First Reference
                                        </Button>
                                    </CardContent>
                                </Card>
                            ) : (
                                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                                    {references.map((reference) => (
                                        <ReferenceCard
                                            key={reference.id}
                                            reference={reference}
                                            onEdit={handleEdit}
                                            onDelete={handleDelete}
                                            onClick={() => {
                                                setSelectedReference(reference);
                                                setViewMode('detail');
                                            }}
                                        />
                                    ))}
                                </div>
                            )}

                            {/* Pagination */}
                            {totalPages > 1 && (
                                <div className="flex items-center justify-center gap-2 mt-6">
                                    <Button
                                        variant="outline"
                                        onClick={() => setCurrentPage(p => Math.max(1, p - 1))}
                                        disabled={currentPage === 1}
                                    >
                                        Previous
                                    </Button>
                                    <span className="text-sm text-gray-600">
                                        Page {currentPage} of {totalPages}
                                    </span>
                                    <Button
                                        variant="outline"
                                        onClick={() => setCurrentPage(p => Math.min(totalPages, p + 1))}
                                        disabled={currentPage === totalPages}
                                    >
                                        Next
                                    </Button>
                                </div>
                            )}
                        </>
                    )}
                </TabsContent>

                <TabsContent value="requests">
                    <ReferenceRequestList
                        references={references}
                        onRequestUpdated={loadReferences}
                    />
                </TabsContent>
            </Tabs>
        </div>
    );
}
