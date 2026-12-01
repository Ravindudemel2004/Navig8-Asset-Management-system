import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { FileText, Clock, CheckCircle, XCircle, Plus } from 'lucide-react';
import { api } from '../services/api';
import { useAuth } from '../context/AuthContext';
import type { DashboardStats } from '../types';
import { Button } from '../components/Button';
import { Card, CardHeader, CardTitle, CardContent } from '../components/Card';

export function DashboardPage() {
  const { user } = useAuth();
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchStats = async () => {
      try {
        const data = await api.getDashboardStats();
        setStats(data);
      } catch (error) {
        console.error('Failed to fetch dashboard stats:', error);
      } finally {
        setLoading(false);
      }
    };
    fetchStats();
  }, []);

  const statCards = [
    { label: 'Total Proposals', value: stats?.total_proposals ?? 0, icon: FileText, color: 'text-blue-600', bg: 'bg-blue-100' },
    { label: 'Pending Approval', value: stats?.pending_approvals ?? 0, icon: Clock, color: 'text-yellow-600', bg: 'bg-yellow-100' },
    { label: 'Approved', value: stats?.approved_schemas ?? 0, icon: CheckCircle, color: 'text-green-600', bg: 'bg-green-100' },
    { label: 'Rejected', value: stats?.rejected_proposals ?? 0, icon: XCircle, color: 'text-red-600', bg: 'bg-red-100' },
  ];

  return (
    <div className="p-6 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Dashboard</h1>
          <p className="text-gray-500">Welcome back, {user?.username}</p>
        </div>
        <Link to="/generate">
          <Button>
            <Plus className="h-4 w-4 mr-2" />
            Generate Schema
          </Button>
        </Link>
      </div>

      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          {statCards.map((_, i) => (
            <Card key={i} className="animate-pulse">
              <CardContent className="h-24" />
            </Card>
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          {statCards.map(({ label, value, icon: Icon, color, bg }) => (
            <Card key={label}>
              <CardContent className="flex items-center gap-4">
                <div className={`p-3 rounded-xl ${bg}`}>
                  <Icon className={`h-6 w-6 ${color}`} />
                </div>
                <div>
                  <p className="text-sm text-gray-500">{label}</p>
                  <p className="text-2xl font-bold text-gray-900">{value}</p>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      <Card>
        <CardHeader>
          <CardTitle>Quick Actions</CardTitle>
        </CardHeader>
        <CardContent className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <Link to="/generate">
            <Button variant="outline" className="h-24 flex flex-col items-center justify-center gap-2">
              <Plus className="h-8 w-8" />
              <span>Generate Schema</span>
            </Button>
          </Link>
          <Link to="/proposals">
            <Button variant="outline" className="h-24 flex flex-col items-center justify-center gap-2">
              <FileText className="h-8 w-8" />
              <span>View Proposals</span>
            </Button>
          </Link>
          <Link to="/schemas">
            <Button variant="outline" className="h-24 flex flex-col items-center justify-center gap-2">
              <CheckCircle className="h-8 w-8" />
              <span>Approved Schemas</span>
            </Button>
          </Link>
        </CardContent>
      </Card>
    </div>
  );
}