import { useEffect, useState } from 'react';
import { Link, useParams, useNavigate } from 'react-router-dom';
import { Check, X, ChevronLeft, AlertCircle, CheckCircle } from 'lucide-react';
import { api } from '../services/api';
import type { SchemaProposal } from '../types';
import { Button } from '../components/Button';
import { Textarea } from '../components/Input';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '../components/Card';
import { Badge } from '../components/Badge';
import { Modal } from '../components/Modal';
import { Table, TableHeader, TableBody, TableRow, TableHead, TableCell } from '../components/Table';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';

const MANDATORY_FIELDS = ['property_id', 'name', 'location'];

export function ApprovalPage() {
  const { proposalId } = useParams<{ proposalId: string }>();
  const navigate = useNavigate();
  const [proposal, setProposal] = useState<SchemaProposal | null>(null);
  const [loading, setLoading] = useState(true);
  const [approving, setApproving] = useState(false);
  const [rejectModalOpen, setRejectModalOpen] = useState(false);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<{ reason: string }>({
    resolver: zodResolver(z.object({ reason: z.string().min(1, 'Reason is required').max(500) })),
  });

  useEffect(() => {
    if (!proposalId) return;
    const fetchProposal = async () => {
      try {
        const data = await api.getProposal(proposalId);
        setProposal(data);
      } catch (error) {
        console.error('Failed to fetch proposal:', error);
        navigate('/proposals');
      } finally {
        setLoading(false);
      }
    };
    fetchProposal();
  }, [proposalId, navigate]);

  const handleApprove = async () => {
    if (!proposal) return;
    setApproving(true);
    try {
      await api.approveProposal(proposal.proposal_id);
      navigate('/schemas');
    } catch (error) {
      console.error('Failed to approve proposal:', error);
      alert('Failed to approve proposal');
    } finally {
      setApproving(false);
    }
  };

  const handleReject = async (data: { reason: string }) => {
    if (!proposal) return;
    try {
      await api.rejectProposal(proposal.proposal_id, data.reason);
      setRejectModalOpen(false);
      reset();
      navigate('/proposals');
    } catch (error) {
      console.error('Failed to reject proposal:', error);
      alert('Failed to reject proposal');
    }
  };

  const isMandatory = (name: string) => MANDATORY_FIELDS.includes(name);

  if (loading) {
    return (
      <div className="p-8 text-center">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary mx-auto" />
        <p className="mt-2 text-gray-500">Loading proposal...</p>
      </div>
    );
  }

  if (!proposal) {
    return (
      <div className="p-8 text-center text-gray-500">
        Proposal not found. <Link to="/proposals"><Button variant="ghost">Back to Proposals</Button></Link>
      </div>
    );
  }

  return (
    <div className="p-6 max-w-6xl mx-auto space-y-6">
      <div className="flex items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <Link to="/proposals">
            <Button variant="ghost" size="sm">
              <ChevronLeft className="h-4 w-4" />
              Back to Proposals
            </Button>
          </Link>
          <div>
            <h1 className="text-2xl font-bold text-gray-900">Approve Schema Proposal</h1>
            <p className="text-gray-500">{proposal.property_name} • Revision #{proposal.revision_number}</p>
          </div>
        </div>
        <div className="flex items-center gap-3">
          <Badge variant={proposal.status === 'approved' ? 'success' : proposal.status === 'rejected' ? 'danger' : 'warning'}>
            {proposal.status.replace('_', ' ').toUpperCase()}
          </Badge>
        </div>
      </div>

      {proposal.status !== 'pending_approval' && (
        <div className="p-4 bg-yellow-50 border border-yellow-200 rounded-lg flex items-center gap-3">
          <AlertCircle className="h-6 w-6 text-yellow-600 flex-shrink-0" />
          <div>
            <p className="font-medium text-yellow-800">This proposal has already been {proposal.status}.</p>
            <p className="text-sm text-yellow-700">
              {proposal.status === 'approved' && `Approved by ${proposal.reviewed_by} on ${new Date(proposal.reviewed_at!).toLocaleDateString()}`}
              {proposal.status === 'rejected' && `Rejected by ${proposal.reviewed_by}: ${proposal.rejection_reason}`}
            </p>
          </div>
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <CheckCircle className="h-5 w-5 text-green-600" />
              Schema Overview
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              <div>
                <label className="text-sm font-medium text-gray-500">Schema Name</label>
                <p className="text-lg font-medium text-gray-900">{proposal.schema_definition.name}</p>
              </div>
              <div>
                <label className="text-sm font-medium text-gray-500">Description</label>
                <p className="text-gray-600">{proposal.schema_definition.description}</p>
              </div>
              <div>
                <label className="text-sm font-medium text-gray-500">AI Provider</label>
                <p className="text-gray-600">{proposal.ai_provider} / {proposal.ai_model}</p>
              </div>
              <div>
                <label className="text-sm font-medium text-gray-500">Created By</label>
                <p className="text-gray-600">{proposal.created_by} on {new Date(proposal.created_at).toLocaleDateString()}</p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Table className="h-5 w-5" />
              Fields ({proposal.schema_definition.fields.length})
            </CardTitle>
          </CardHeader>
          <CardContent>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Name</TableHead>
                  <TableHead>Type</TableHead>
                  <TableHead>Req</TableHead>
                  <TableHead>Description</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {proposal.schema_definition.fields.map((field: any) => (
                  <TableRow key={field.name}>
                    <TableCell className="font-mono font-medium">{field.name} {isMandatory(field.name) && <Badge variant="secondary" className="ml-1 text-xs">M</Badge>}</TableCell>
                    <TableCell><Badge variant="info">{field.type}</Badge></TableCell>
                    <TableCell className="text-center">{field.required ? <Check className="h-4 w-4 text-green-600 mx-auto" /> : <X className="h-4 w-4 text-gray-300 mx-auto" />}</TableCell>
                    <TableCell className="text-gray-600 max-w-xs truncate">{field.description}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>JSON Schema</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="bg-gray-900 rounded-lg p-4 max-h-96 overflow-auto">
            <pre className="text-green-300 text-sm whitespace-pre-wrap font-mono">
              {JSON.stringify(proposal.schema_definition.json_schema || {}, null, 2)}
            </pre>
          </div>
        </CardContent>
      </Card>

      {proposal.status === 'pending_approval' && (
        <Card className="border-2 border-primary">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <CheckCircle className="h-5 w-5 text-primary" />
              Approval Actions
            </CardTitle>
            <CardDescription>Review the schema carefully before approving. This action cannot be undone.</CardDescription>
          </CardHeader>
          <CardContent className="flex flex-col sm:flex-row gap-4">
            <Button onClick={handleApprove} loading={approving} className="flex-1" size="lg">
              <Check className="h-5 w-5 mr-2" />
              Approve Schema
            </Button>
            <Button variant="outline" onClick={() => setRejectModalOpen(true)} className="flex-1" size="lg">
              <X className="h-5 w-5 mr-2" />
              Reject
            </Button>
          </CardContent>
        </Card>
      )}

      <Modal isOpen={rejectModalOpen} onClose={() => { setRejectModalOpen(false); reset(); }} title="Reject Proposal" description="Please provide a reason for rejecting this proposal.">
        <form onSubmit={handleSubmit(handleReject)} className="space-y-4">
          <Textarea label="Rejection Reason" {...register('reason')} error={errors.reason?.message} placeholder="Explain why this schema should be rejected..." />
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