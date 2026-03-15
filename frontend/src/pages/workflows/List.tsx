import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Plus, Edit, Trash2, Play } from 'lucide-react';
import { useWorkflows } from '../../hooks/useWorkflows';
import { Workflow } from '../../types';

export default function WorkflowListPage() {
  const navigate = useNavigate();
  const { loading, error, listWorkflows, deleteWorkflow } = useWorkflows();
  const [workflows, setWorkflows] = useState<Workflow[]>([]);
  const [search, setSearch] = useState('');
  const [isActive, setIsActive] = useState<boolean | undefined>();
  const [deleting, setDeleting] = useState<string | null>(null);

  useEffect(() => {
    loadWorkflows();
  }, [search, isActive]);

  const loadWorkflows = async () => {
    try {
      const result = await listWorkflows({ search, isActive });
      setWorkflows(result.workflows);
    } catch (err) {
      console.error(err);
    }
  };

  const handleDelete = async (id: string) => {
    if (confirm('Are you sure you want to delete this workflow?')) {
      setDeleting(id);
      try {
        await deleteWorkflow(id);
        setWorkflows(workflows.filter(w => w.id !== id));
      } catch (err) {
        console.error(err);
      } finally {
        setDeleting(null);
      }
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h1 className="text-3xl font-bold text-gray-900">Workflows</h1>
        <Link
          to="/workflows/new"
          className="btn-primary flex items-center space-x-2"
        >
          <Plus size={20} />
          <span>New Workflow</span>
        </Link>
      </div>

      {error && <div className="bg-red-100 text-red-700 p-4 rounded-lg">{error}</div>}

      {/* Filters */}
      <div className="card p-4 space-y-4">
        <div>
          <label className="label">Search by name</label>
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search workflows..."
            className="input"
          />
        </div>

        <div className="flex gap-4">
          <label className="flex items-center space-x-2">
            <input
              type="checkbox"
              checked={isActive === true}
              onChange={(e) => setIsActive(e.target.checked ? true : undefined)}
              className="w-4 h-4"
            />
            <span className="text-sm text-gray-700">Active Only</span>
          </label>
          {isActive === true && (
            <button
              onClick={() => setIsActive(undefined)}
              className="text-sm text-blue-600 hover:text-blue-700"
            >
              Clear filter
            </button>
          )}
        </div>
      </div>

      {/* Workflows Table */}
      <div className="card overflow-hidden">
        {loading ? (
          <div className="p-8 text-center text-gray-500">Loading workflows...</div>
        ) : workflows.length === 0 ? (
          <div className="p-8 text-center text-gray-500">No workflows found</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-gray-50 border-b border-gray-200">
                <tr>
                  <th className="px-6 py-3 text-left text-sm font-semibold text-gray-700">Name</th>
                  <th className="px-6 py-3 text-left text-sm font-semibold text-gray-700">Description</th>
                  <th className="px-6 py-3 text-left text-sm font-semibold text-gray-700">Version</th>
                  <th className="px-6 py-3 text-left text-sm font-semibold text-gray-700">Status</th>
                  <th className="px-6 py-3 text-left text-sm font-semibold text-gray-700">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-200">
                {workflows.map((workflow) => (
                  <tr key={workflow.id} className="hover:bg-gray-50">
                    <td className="px-6 py-4 font-medium text-gray-900">{workflow.name}</td>
                    <td className="px-6 py-4 text-sm text-gray-600">{workflow.description}</td>
                    <td className="px-6 py-4 text-sm font-mono text-gray-600">v{workflow.version}</td>
                    <td className="px-6 py-4">
                      <span className={`inline-flex px-3 py-1 rounded-full text-xs font-semibold ${
                        workflow.is_active
                          ? 'bg-green-100 text-green-800'
                          : 'bg-gray-100 text-gray-800'
                      }`}>
                        {workflow.is_active ? 'Active' : 'Inactive'}
                      </span>
                    </td>
                    <td className="px-6 py-4 text-sm space-x-2 flex">
                      <button
                        onClick={() => navigate(`/workflows/${workflow.id}/execute`)}
                        className="text-green-600 hover:text-green-700 flex items-center space-x-1"
                        title="Execute"
                      >
                        <Play size={18} />
                      </button>
                      <Link
                        to={`/workflows/${workflow.id}/edit`}
                        className="text-blue-600 hover:text-blue-700 flex items-center space-x-1"
                      >
                        <Edit size={18} />
                      </Link>
                      <button
                        onClick={() => handleDelete(workflow.id)}
                        disabled={deleting === workflow.id}
                        className="text-red-600 hover:text-red-700 disabled:opacity-50"
                      >
                        <Trash2 size={18} />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
