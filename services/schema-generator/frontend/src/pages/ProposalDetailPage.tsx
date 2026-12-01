import { useEffect, useState } from 'react';
import { Link, useParams, useNavigate } from 'react-router-dom';
import { Edit, RotateCcw, X, Check, ChevronLeft, ChevronRight, Download, Save } from 'lucide-react';
import { api } from '../services/api';
import type { SchemaProposal, PropertySchemaField } from '../types';
import { Button } from '../components/Button';
import { Input, Textarea } from '../components/Input';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '../components/Card';
import { Badge } from '../components/Badge';
import { Modal } from '../components/Modal';
import { Table, TableHeader, TableBody, TableRow, TableHead, TableCell } from '../components/Table';
import { useForm, useFieldArray } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';

const fieldSchema = z.object({
  name: z.string().min(1, 'Field name is required'),
  type: z.enum(['string', 'integer', 'number', 'boolean', 'date', 'array', 'object']),
  description: z.string().optional(),
  required: z.boolean(),
  constraints: z.record(z.any()).optional(),
  unit: z.string().optional(),
  example: z.string().optional(),
});

const schemaFormSchema = z.object({
  name: z.string().min(1, 'Schema name is required'),
  description: z.string().optional(),
  fields: z.array(fieldSchema),
});

type SchemaForm = z.infer<typeof schemaFormSchema>;

const reviseSchema = z.object({
  revision_instruction: z.string().min(1, 'Revision instruction is required').max(1000),
  api_key: z.string().optional(),
  model: z.string().optional(),
});

type ReviseForm = z.infer<typeof reviseSchema>;

const rejectSchema = z.object({
  reason: z.string().min(1, 'Rejection reason is required').max(500),
});

type RejectForm = z.infer<typeof rejectSchema>;

const MANDATORY_FIELDS = ['property_id', 'name', 'location'];

export function ProposalDetailPage() {
  const { proposalId } = useParams<{ proposalId: string }>();
  const navigate = useNavigate();
  const [proposal, setProposal] = useState<SchemaProposal | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [reviseModalOpen, setReviseModalOpen] = useState(false);
  const [rejectModalOpen, setRejectModalOpen] = useState(false);
  const [editMode, setEditMode] = useState(false);

  const {
    register,
    control,
    handleSubmit,
    reset,
    formState: { errors: _errors },
  } = useForm<SchemaForm>({
    resolver: zodResolver(schemaFormSchema),
    defaultValues: { name: '', description: '', fields: [] },
  });

  const {
    register: reviseRegister,
    handleSubmit: reviseHandleSubmit,
    reset: reviseReset,
    formState: { errors: reviseErrors, isSubmitting: reviseSubmitting },
  } = useForm<ReviseForm>({
    resolver: zodResolver(reviseSchema),
  });

  const {
    register: rejectRegister,
    handleSubmit: rejectHandleSubmit,
    reset: rejectReset,
    formState: { errors: rejectErrors, isSubmitting: rejectSubmitting },
  } = useForm<RejectForm>({
    resolver: zodResolver(rejectSchema),
  });

  const { fields, append, remove, move } = useFieldArray({ control, name: 'fields' });

  useEffect(() => {
    if (!proposalId) return;
    const fetchProposal = async () => {
      try {
        const data = await api.getProposal(proposalId);
        setProposal(data);
        reset({
          name: data.schema_definition.name,
          description: data.schema_definition.description,
          fields: data.schema_definition.fields,
        });
      } catch (error) {
        console.error('Failed to fetch proposal:', error);
        navigate('/proposals');
      } finally {
        setLoading(false);
      }
    };
    fetchProposal();
  }, [proposalId, navigate, reset]);

  const isMandatory = (name: string) => MANDATORY_FIELDS.includes(name);

  const onSave = async (data: SchemaForm) => {
    if (!proposal) return;
    setSaving(true);
    try {
      await api.updateProposal(proposal.proposal_id, {
        name: data.name,
        description: data.description,
        fields: data.fields,
        json_schema: {},
      });
      setEditMode(false);
      const updated = await api.getProposal(proposal.proposal_id);
      setProposal(updated);
    } catch (error) {
      console.error('Failed to save proposal:', error);
      alert('Failed to save changes');
    } finally {
      setSaving(false);
    }
  };

  const onRevise = async (data: ReviseForm) => {
    if (!proposal) return;
    try {
      await api.reviseProposal(proposal.proposal_id, data.revision_instruction, data.api_key || undefined, data.model || undefined);
      setReviseModalOpen(false);
      reviseReset();
      const updated = await api.getProposal(proposal.proposal_id);
      setProposal(updated);
    } catch (error) {
      console.error('Failed to revise proposal:', error);
      alert('Failed to revise proposal');
    }
  };

  const onReject = async (data: RejectForm) => {
    if (!proposal) return;
    try {
      await api.rejectProposal(proposal.proposal_id, data.reason);
      setRejectModalOpen(false);
      rejectReset();
      navigate('/proposals');
    } catch (error) {
      console.error('Failed to reject proposal:', error);
      alert('Failed to reject proposal');
    }
  };

  const addField = () => {
    append({
      name: '',
      type: 'string',
      description: '',
      required: false,
      constraints: {},
      unit: '',
      example: '',
    });
  };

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

  const getStatusBadge = () => {
    switch (proposal.status) {
      case 'pending_approval': return <Badge variant="warning">Pending Approval</Badge>;
      case 'approved': return <Badge variant="success">Approved</Badge>;
      case 'rejected': return <Badge variant="danger">Rejected</Badge>;
      default: return <Badge variant="secondary">{proposal.status}</Badge>;
    }
  };

  return (
    <div className="p-6 max-w-6xl mx-auto space-y-6">
      <div className="flex items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <Link to="/proposals">
            <Button variant="ghost" size="sm">
              <ChevronLeft className="h-4 w-4" />
              Back
            </Button>
          </Link>
          <div>
            <h1 className="text-2xl font-bold text-gray-900">{proposal.property_name}</h1>
            <div className="flex items-center gap-3 mt-1">
              {getStatusBadge()}
              <span className="text-sm text-gray-500">Revision #{proposal.revision_number}</span>
              <span className="text-sm text-gray-500">AI: {proposal.ai_provider} / {proposal.ai_model}</span>
            </div>
          </div>
        </div>
        <div className="flex items-center gap-2">
          {proposal.status === 'pending_approval' && !editMode && (
            <Button variant="outline" onClick={() => setEditMode(true)}>
              <Edit className="h-4 w-4 mr-2" />
              Edit
            </Button>
          )}
          {editMode && (
            <>
              <Button variant="outline" onClick={() => { setEditMode(false); reset(); }}>
                Cancel
              </Button>
              <Button onClick={handleSubmit(onSave)} loading={saving}>
                <Save className="h-4 w-4 mr-2" />
                Save Changes
              </Button>
            </>
          )}
          {proposal.status === 'pending_approval' && (
            <>
              <Button variant="outline" onClick={() => setReviseModalOpen(true)}>
                <RotateCcw className="h-4 w-4 mr-2" />
                AI Revise
              </Button>
              <Button variant="outline" onClick={() => setRejectModalOpen(true)}>
                <X className="h-4 w-4 mr-2" />
                Reject
              </Button>
              <Link to={`/approvals/${proposal.proposal_id}`}>
                <Button variant="primary">
                  <Check className="h-4 w-4 mr-2" />
                  Approve
                </Button>
              </Link>
            </>
          )}
          {proposal.status === 'approved' && (
            <Link to={`/schemas/${proposal.proposal_id}`}>
              <Button variant="outline">
                <Download className="h-4 w-4 mr-2" />
                View Approved Schema
              </Button>
            </Link>
          )}
        </div>
      </div>

      {editMode ? (
        <Card>
          <CardHeader>
            <CardTitle>Edit Schema</CardTitle>
            <CardDescription>Modify the schema fields. Mandatory fields (property_id, name, location) cannot be removed or changed.</CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit(onSave)} className="space-y-6">
              <div className="grid gap-4 md:grid-cols-2">
                <Input label="Schema Name" {...register('name')} />
                <Input label="Description" {...register('description')} />
              </div>
              <div>
                <div className="flex items-center justify-between mb-3">
                  <h4 className="font-medium">Fields</h4>
                  <Button type="button" variant="outline" size="sm" onClick={addField}>
                    Add Field
                  </Button>
                </div>
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Name</TableHead>
                      <TableHead>Type</TableHead>
                      <TableHead>Required</TableHead>
                      <TableHead>Description</TableHead>
                      <TableHead>Unit</TableHead>
                      <TableHead>Example</TableHead>
                      <TableHead className="w-24">Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {fields.map((field, index) => (
                      <TableRow key={field.name || index}>
                        <TableCell>
                          <Input
                            {...register(`fields.${index}.name`)}
                            disabled={isMandatory(field.name)}
                            placeholder="Field name"
                            className={isMandatory(field.name) ? 'bg-gray-50' : ''}
                          />
                        </TableCell>
                        <TableCell>
                          <select
                            {...register(`fields.${index}.type`)}
                            disabled={isMandatory(field.name)}
                            className="w-full px-2 py-1 border border-gray-300 rounded text-sm focus:outline-none focus:ring-1 focus:ring-primary"
                          >
                            <option value="string">String</option>
                            <option value="integer">Integer</option>
                            <option value="number">Number</option>
                            <option value="boolean">Boolean</option>
                            <option value="date">Date</option>
                            <option value="array">Array</option>
                            <option value="object">Object</option>
                          </select>
                        </TableCell>
                        <TableCell>
                          <input
                            type="checkbox"
                            {...register(`fields.${index}.required`)}
                            disabled={isMandatory(field.name)}
                            className="h-4 w-4 rounded border-gray-300 text-primary focus:ring-primary"
                          />
                        </TableCell>
                        <TableCell>
                          <Input
                            {...register(`fields.${index}.description`)}
                            placeholder="Description"
                            className="py-1"
                          />
                        </TableCell>
                        <TableCell>
                          <Input
                            {...register(`fields.${index}.unit`)}
                            placeholder="Unit"
                            className="py-1"
                          />
                        </TableCell>
                        <TableCell>
                          <Input
                            {...register(`fields.${index}.example`)}
                            placeholder="Example"
                            className="py-1"
                          />
                        </TableCell>
                        <TableCell>
                          <div className="flex items-center gap-1">
                            {index > 0 && !isMandatory(fields[index - 1]?.name) && (
                              <Button type="button" variant="ghost" size="sm" onClick={() => move(index, index - 1)} title="Move up">
                                <ChevronLeft className="h-4 w-4" />
                              </Button>
                            )}
                            {index < fields.length - 1 && !isMandatory(fields[index + 1]?.name) && (
                              <Button type="button" variant="ghost" size="sm" onClick={() => move(index, index + 1)} title="Move down">
                                <ChevronRight className="h-4 w-4" />
                              </Button>
                            )}
                            {!isMandatory(field.name) && (
                              <Button type="button" variant="ghost" size="sm" onClick={() => remove(index)} title="Remove">
                                <X className="h-4 w-4 text-red-500" />
                              </Button>
                            )}
                          </div>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            </form>
          </CardContent>
        </Card>
      ) : (
        <>
          <Card>
            <CardHeader>
              <CardTitle>{proposal.schema_definition.name}</CardTitle>
              <CardDescription>{proposal.schema_definition.description}</CardDescription>
            </CardHeader>
            <CardContent>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Field Name</TableHead>
                    <TableHead>Type</TableHead>
                    <TableHead>Required</TableHead>
                    <TableHead>Description</TableHead>
                    <TableHead>Unit</TableHead>
                    <TableHead>Example</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {proposal.schema_definition.fields.map((field: PropertySchemaField) => (
                    <TableRow key={field.name}>
                      <TableCell className="font-mono font-medium">{field.name} {isMandatory(field.name) && <Badge variant="secondary" className="ml-1">Mandatory</Badge>}</TableCell>
                      <TableCell><Badge variant="info">{field.type}</Badge></TableCell>
                      <TableCell className="text-center">{field.required ? <span className="text-green-600">✓</span> : <span className="text-gray-400">✗</span>}</TableCell>
                      <TableCell className="text-gray-600 max-w-xs truncate">{field.description}</TableCell>
                      <TableCell>{field.unit || '-'}</TableCell>
                      <TableCell className="font-mono text-sm">{field.example || '-'}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>JSON Schema Preview</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="bg-gray-900 rounded-lg p-4 max-h-96 overflow-auto">
                <pre className="text-green-300 text-sm whitespace-pre-wrap font-mono">
                  {JSON.stringify(proposal.schema_definition.json_schema || {}, null, 2)}
                </pre>
              </div>
            </CardContent>
          </Card>
        </>
      )}

      <Modal isOpen={reviseModalOpen} onClose={() => { setReviseModalOpen(false); reviseReset(); }} title="AI Revision" description="Enter instructions for AI to revise the schema. Mandatory fields will be preserved.">
        <form onSubmit={reviseHandleSubmit(onRevise)} className="space-y-4">
          <Textarea label="Revision Instruction" placeholder="e.g., Add maintenance-related fields, change pressure_capacity to required, add manufacturer warranty field..." {...reviseRegister('revision_instruction')} error={reviseErrors.revision_instruction?.message} />
          <div className="grid gap-4 md:grid-cols-2">
            <Input label="API Key" placeholder="sk-or-..." {...reviseRegister('api_key')} />
            <Input label="Model" placeholder="openrouter/free" {...reviseRegister('model')} />
          </div>
          <div className="flex justify-end gap-3 pt-4">
            <Button type="button" variant="outline" onClick={() => { setReviseModalOpen(false); reviseReset(); }}>
              Cancel
            </Button>
            <Button type="submit" loading={reviseSubmitting}>
              Request Revision
            </Button>
          </div>
        </form>
      </Modal>

      <Modal isOpen={rejectModalOpen} onClose={() => { setRejectModalOpen(false); rejectReset(); }} title="Reject Proposal" description={`Are you sure you want to reject the proposal for "${proposal.property_name}"? This action cannot be undone.`}>
        <form onSubmit={rejectHandleSubmit(onReject)} className="space-y-4">
          <Textarea label="Rejection Reason" {...rejectRegister('reason')} error={rejectErrors.reason?.message} />
          <div className="flex justify-end gap-3 pt-4">
            <Button type="button" variant="outline" onClick={() => { setRejectModalOpen(false); rejectReset(); }}>
              Cancel
            </Button>
            <Button type="submit" variant="danger" loading={rejectSubmitting}>
              Reject Proposal
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}