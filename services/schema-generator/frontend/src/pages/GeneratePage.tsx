import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Link } from 'react-router-dom';
import { Loader2, Sparkles, ArrowRight, Eye, Settings } from 'lucide-react';
import { api } from '../services/api';
import type { GenerateSchemaResponse } from '../types';
import { Button } from '../components/Button';
import { Input } from '../components/Input';
import { Card, CardHeader, CardTitle, CardDescription, CardContent, CardFooter } from '../components/Card';
import { Badge } from '../components/Badge';

const generateSchema = z.object({
  property_name: z.string().min(1, 'Property name is required').max(200),
  api_key: z.string().optional(),
  model: z.string().optional(),
});

type GenerateForm = z.infer<typeof generateSchema>;

export function GeneratePage() {
  const [generatedSchema, setGeneratedSchema] = useState<GenerateSchemaResponse | null>(null);
  const [generating, setGenerating] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<GenerateForm>({
    resolver: zodResolver(generateSchema),
  });

  const onSubmit = async (data: GenerateForm) => {
    setError(null);
    setGenerating(true);
    try {
      const result = await api.generateSchema(data.property_name, data.api_key, data.model);
      setGeneratedSchema(result);
    } catch (err: any) {
      setError(err.response?.data?.detail || 'Failed to generate schema');
    } finally {
      setGenerating(false);
    }
  };

  const handleGenerateAnother = () => {
    setGeneratedSchema(null);
    reset();
  };

  return (
    <div className="p-6 max-w-3xl mx-auto space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Generate Property Schema</h1>
        <p className="text-gray-500 mt-1">
          Enter a property name and let AI generate a comprehensive schema with relevant attributes.
        </p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Sparkles className="h-5 w-5 text-primary" />
            Property Name
          </CardTitle>
          <CardDescription>
            Example: Industrial Air Compressor, Electric Motor, Water Pump, Generator, Transformer
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
            {error && (
              <div className="p-3 text-sm text-red-600 bg-red-50 border border-red-200 rounded-lg" role="alert">
                {error}
              </div>
            )}
            <Input
              label="Property Name"
              placeholder="e.g., Industrial Air Compressor"
              {...register('property_name')}
              error={errors.property_name?.message}
              disabled={generating}
            />
            <div className="grid gap-4 md:grid-cols-2">
              <Input
                label="API Key"
                placeholder="sk-or-..."
                {...register('api_key')}
                error={errors.api_key?.message}
                disabled={generating}
              />
              <Input
                label="Model"
                placeholder="openrouter/free"
                {...register('model')}
                error={errors.model?.message}
                disabled={generating}
              />
            </div>
            <div className="flex gap-3">
              <Button type="submit" loading={generating} className="flex-1">
                <Loader2 className="h-4 w-4" />
                Generate Schema
                <ArrowRight className="h-4 w-4" />
              </Button>
              {generatedSchema && (
                <Button type="button" variant="outline" onClick={handleGenerateAnother}>
                  Generate Another
                </Button>
              )}
            </div>
          </form>
        </CardContent>
      </Card>

      {generatedSchema && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              Generated Schema Preview
              <Badge variant="info">{generatedSchema.status}</Badge>
            </CardTitle>
            <CardDescription>Proposal ID: {generatedSchema.proposal_id}</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-4 max-h-96 overflow-y-auto">
              <div className="p-4 bg-gray-50 rounded-lg">
                <h4 className="font-medium text-gray-900 mb-2">{generatedSchema.schema.name}</h4>
                <p className="text-sm text-gray-500 mb-3">{generatedSchema.schema.description}</p>
                <div className="flex flex-wrap gap-2">
                  {generatedSchema.schema.fields.map((field) => (
                    <Badge
                      key={field.name}
                      variant={field.required ? 'success' : 'secondary'}
                      className="gap-1"
                    >
                      {field.name}
                      <span className="text-xs opacity-75">{field.type}</span>
                    </Badge>
                  ))}
                </div>
              </div>
            </div>
          </CardContent>
          <CardFooter className="flex justify-end gap-3">
            <Link to={`/proposals/${generatedSchema.proposal_id}`}>
              <Button variant="outline">
                <Eye className="h-4 w-4" />
                View Full Schema
              </Button>
            </Link>
            <Link to={`/proposals/${generatedSchema.proposal_id}`}>
              <Button>
                <Settings className="h-4 w-4" />
                Edit & Manage
              </Button>
            </Link>
          </CardFooter>
        </Card>
      )}
    </div>
  );
}