import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Search, Filter, ChevronLeft, ChevronRight, RotateCcw, X, Check, Eye, Download } from 'lucide-react';
import { api } from '../services/api';
import type { SchemaProposal } from '../types';
import { Button } from '../components/Button';
import { Input } from '../components/Input';
import { Card, CardContent, CardFooter } from '../components/Card';
import { Badge } from '../components/Badge';
import { Modal } from '../components/Modal';
import { Table, TableHeader, TableBody, TableRow, TableHead, TableCell } from '../components/Table';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';

const rejectSchema = z.object({
  reason: z.string().min(1, 'Rejection reason is required').max(500),
});

type RejectForm = z.infer<typeof rejectSchema>;

const statusOptions = [
  { value: '', label: 'All Statuses' },
  { value: 'pending_approval', label: 'Pending Approval' },
  { value: 'approved', label: 'Approved' },
  { value: 'rejected', label: 'Rejected' },
];

export function ProposalsPage() {
  const [proposals, setProposals] = useState<SchemaProposal[]>([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(20);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [rejectModalOpen, setRejectModalOpen] = useState(false);
  const [selectedProposal, setSelectedProposal] = useState<SchemaProposal | null>(null);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<RejectForm>({
    resolver: zodResolver(rejectSchema),
  });

  const fetchProposals = async () => {
    setLoading(true);
    try {
      const data = await api.listProposals({
        status: statusFilter || undefined,
        property_name: search || undefined,
        limit: pageSize,
        offset: (page - 1) * pageSize,
      });
      setProposals(data);
    } catch (error) {
      console.error('Failed to fetch proposals:', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchProposals();
  }, [page, pageSize, statusFilter, search]);

  const handleReject = async (proposal: SchemaProposal) => {
    setSelectedProposal(proposal);
    setRejectModalOpen(true);
  };

  const handleRejectSubmit = async (data: RejectForm) => {
    if (!selectedProposal) return;
    try {
      await api.rejectProposal(selectedProposal.proposal_id, data.reason);
      setRejectModalOpen(false);
      reset();
      fetchProposals();
    } catch (error) {
      console.error('Failed to reject proposal:', error);
    }
  };

  const handleRevise = async (proposal: SchemaProposal) => {
    const instruction = prompt('Enter revision instruction:');
    if (!instruction) return;
    try {
      await api.reviseProposal(proposal.proposal_id, instruction);
      fetchProposals();
    } catch (error) {
      console.error('Failed to revise proposal:', error);
      alert('Failed to revise proposal');
    }
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'pending_approval':
        return <Badge variant="warning">Pending Approval</Badge>;
      case 'approved':
        return <Badge variant="success">Approved</Badge>;
      case 'rejected':
        return <Badge variant="danger">Rejected</Badge>;
      default:
        return <Badge variant="secondary">{status}</Badge>;
    }
  };

  return (
    <div className="p-6 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Schema Proposals</h1>
          <p className="text-gray-500">Manage and review generated schema proposals</p>
        </div>
      </div>

      <Card>
        <CardContent className="p-4">
          <div className="flex flex-col sm:flex-row gap-4">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
              <Input
                placeholder="Search by property name..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="pl-10"
              />
            </div>
            <div className="relative">
              <Filter className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="pl-10 pr-8 py-2 border border-gray-300 rounded-lg bg-white text-sm focus:outline-none focus:ring-2 focus:ring-primary"
              >
                {statusOptions.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardContent className="p-0">
          {loading ? (
            <div className="p-8 text-center">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary mx-auto" />
              <p className="mt-2 text-gray-500">Loading proposals...</p>
            </div>
          ) : proposals.length === 0 ? (
            <div className="p-8 text-center text-gray-500">
              No proposals found. <Link to="/generate"><Button variant="ghost">Generate your first schema</Button></Link>
            </div>
          ) : (
            <>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Property Name</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>AI Provider</TableHead>
                    <TableHead>Revision</TableHead>
                    <TableHead>Created</TableHead>
                    <TableHead className="w-48">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {proposals.map((proposal) => (
                    <TableRow key={proposal.proposal_id}>
                      <TableCell className="font-medium">{proposal.property_name}</TableCell>
                      <TableCell>{getStatusBadge(proposal.status)}</TableCell>
                      <TableCell className="text-sm text-gray-500">
                        {proposal.ai_provider} / {proposal.ai_model}
                      </TableCell>
                      <TableCell>#{proposal.revision_number}</TableCell>
                      <TableCell className="text-sm text-gray-500">
                        {new Date(proposal.created_at).toLocaleDateString()}
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center gap-2">
                          <Link to={`/proposals/${proposal.proposal_id}`}>
                            <Button variant="ghost" size="sm">
                              <Eye className="h-4 w-4" />
                            </Button>
                          </Link>
                          {proposal.status === 'pending_approval' && (
                            <>
                              <Button variant="ghost" size="sm" onClick={() => handleRevise(proposal)} title="Revise with AI">
                                <RotateCcw className="h-4 w-4" />
                              </Button>
                              <Button variant="ghost" size="sm" onClick={() => handleReject(proposal)} title="Reject">
                                <X className="h-4 w-4" />
                              </Button>
                              <Link to={`/approvals/${proposal.proposal_id}`}>
                                <Button variant="ghost" size="sm">
                                  <Check className="h-4 w-4" />
                                </Button>
                              </Link>
                            </>
                          )}
                          {proposal.status === 'approved' && (
                            <Link to={`/schemas/${proposal.proposal_id}`}>
                              <Button variant="ghost" size="sm">
                                <Download className="h-4 w-4" />
                              </Button>
                            </Link>
                          )}
                        </div>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
              <CardFooter className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <select
                    value={pageSize}
                    onChange={(e) => { setPageSize(Number(e.target.value)); setPage(1); }}
                    className="px-3 py-1 border border-gray-300 rounded-lg text-sm"
                  >
                    <option value={10}>10 per page</option>
                    <option value={20}>20 per page</option>
                    <option value={50}>50 per page</option>
                  </select>
                </div>
                <div className="flex items-center gap-2">
                  <Button variant="outline" size="sm" onClick={() => setPage(p => p - 1)} disabled={page === 1}>
                    <ChevronLeft className="h-4 w-4" />
                  </Button>
                  <span className="text-sm text-gray-500">Page {page}</span>
                  <Button variant="outline" size="sm" onClick={() => setPage(p => p + 1)} disabled={proposals.length < pageSize}>
                    <ChevronRight className="h-4 w-4" />
                  </Button>
                </div>
              </CardFooter>
            </>
          )}
        </CardContent>
      </Card>

      <Modal isOpen={rejectModalOpen} onClose={() => { setRejectModalOpen(false); reset(); }} title="Reject Proposal" description={`Are you sure you want to reject the proposal for "${selectedProposal?.property_name}"? This action cannot be undone.`}>
        <form onSubmit={handleSubmit(handleRejectSubmit)} className="space-y-4">
          <Input label="Rejection Reason" {...register('reason')} error={errors.reason?.message} />
          <div className="flex justify-end gap-3 pt-4">
            <Button type="button" variant="outline" onClick={() => { setRejectModalOpen(false); reset(); }}>
              Cancel
            </Button>
            <Button type="submit" variant="danger" loading={isSubmitting}>
              Reject Proposal
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}