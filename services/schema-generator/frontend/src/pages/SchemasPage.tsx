import { useEffect, useState } from 'react';
import { Search, ChevronLeft, ChevronRight, Download, Eye } from 'lucide-react';
import { api } from '../services/api';
import type { ApprovedSchema } from '../types';
import { Button } from '../components/Button';
import { Input } from '../components/Input';
import { Card, CardContent, CardFooter } from '../components/Card';
import { Badge } from '../components/Badge';
import { Modal } from '../components/Modal';
import { Table, TableHeader, TableBody, TableRow, TableHead, TableCell } from '../components/Table';

export function SchemasPage() {
  const [schemas, setSchemas] = useState<ApprovedSchema[]>([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(20);
  const [search, setSearch] = useState('');
  const [selectedSchema, setSelectedSchema] = useState<ApprovedSchema | null>(null);
  const [jsonModalOpen, setJsonModalOpen] = useState(false);

  const fetchSchemas = async () => {
    setLoading(true);
    try {
      const data = await api.listApprovedSchemas({
        property_name: search || undefined,
        limit: pageSize,
        offset: (page - 1) * pageSize,
      });
      setSchemas(data);
    } catch (error) {
      console.error('Failed to fetch schemas:', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchSchemas();
  }, [page, pageSize, search]);

  const handleViewJson = async (schema: ApprovedSchema) => {
    try {
      const jsonSchema = await api.exportSchemaJson(schema.schema_id);
      setSelectedSchema({ ...schema, schema_definition: { ...schema.schema_definition, json_schema: jsonSchema } });
      setJsonModalOpen(true);
    } catch (error) {
      console.error('Failed to export schema:', error);
      alert('Failed to load JSON schema');
    }
  };

  const downloadJson = (schema: ApprovedSchema) => {
    const jsonSchema = schema.schema_definition.json_schema;
    if (!jsonSchema) return;
    const blob = new Blob([JSON.stringify(jsonSchema, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${schema.property_name.toLowerCase().replace(/\s+/g, '_')}_schema_v${schema.version}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="p-6 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Approved Schemas</h1>
          <p className="text-gray-500">Browse and download approved property schemas</p>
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
                onChange={(e) => { setSearch(e.target.value); setPage(1); }}
                className="pl-10"
              />
            </div>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardContent className="p-0">
          {loading ? (
            <div className="p-8 text-center">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary mx-auto" />
              <p className="mt-2 text-gray-500">Loading schemas...</p>
            </div>
          ) : schemas.length === 0 ? (
            <div className="p-8 text-center text-gray-500">
              No approved schemas found.
            </div>
          ) : (
            <>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Property Name</TableHead>
                    <TableHead>Schema ID</TableHead>
                    <TableHead>Version</TableHead>
                    <TableHead>Approved By</TableHead>
                    <TableHead>Approved At</TableHead>
                    <TableHead className="w-48">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {schemas.map((schema) => (
                    <TableRow key={schema.schema_id}>
                      <TableCell className="font-medium">{schema.property_name}</TableCell>
                      <TableCell className="font-mono text-sm">{schema.schema_id}</TableCell>
                      <TableCell><Badge variant="info">v{schema.version}</Badge></TableCell>
                      <TableCell>{schema.approved_by}</TableCell>
                      <TableCell className="text-sm text-gray-500">{new Date(schema.approved_at).toLocaleDateString()}</TableCell>
                      <TableCell>
                        <div className="flex items-center gap-2">
                          <Button variant="ghost" size="sm" onClick={() => handleViewJson(schema)} title="View JSON">
                            <Eye className="h-4 w-4" />
                          </Button>
                          <Button variant="ghost" size="sm" onClick={() => downloadJson(schema)} title="Download JSON">
                            <Download className="h-4 w-4" />
                          </Button>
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
                  <Button variant="outline" size="sm" onClick={() => setPage(p => p + 1)} disabled={schemas.length < pageSize}>
                    <ChevronRight className="h-4 w-4" />
                  </Button>
                </div>
              </CardFooter>
            </>
          )}
        </CardContent>
      </Card>

      <Modal isOpen={jsonModalOpen} onClose={() => setJsonModalOpen(false)} title="JSON Schema" size="xl" description={`${selectedSchema?.property_name} v${selectedSchema?.version}`}>
        <div className="bg-gray-900 rounded-lg p-4 max-h-[60vh] overflow-auto">
          <pre className="text-green-300 text-sm whitespace-pre-wrap font-mono">
            {JSON.stringify(selectedSchema?.schema_definition.json_schema || {}, null, 2)}
          </pre>
        </div>
      </Modal>
    </div>
  );
}