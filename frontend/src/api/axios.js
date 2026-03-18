import axios from 'axios';

const api = axios.create({
  baseURL: 'http://localhost:5000/api',
  headers: { 'Content-Type': 'application/json' },
  timeout: 15000
});

export const workflows = {
  getAll:  (params)     => api.get('/workflows', { params }),
  getById: (id)         => api.get(`/workflows/${id}`),
  create:  (data)       => api.post('/workflows', data),
  update:  (id, data)   => api.put(`/workflows/${id}`, data),
  remove:  (id)         => api.delete(`/workflows/${id}`),
  execute: (id, data)   => api.post(`/workflows/${id}/execute`, data)
};

export const steps = {
  getAll:  (workflowId)       => api.get(`/workflows/${workflowId}/steps`),
  getById: (id)               => api.get(`/steps/${id}`),
  create:  (workflowId, data) => api.post(`/workflows/${workflowId}/steps`, data),
  update:  (id, data)         => api.put(`/steps/${id}`, data),
  remove:  (id)               => api.delete(`/steps/${id}`)
};

export const rules = {
  getAll:  (stepId)       => api.get(`/steps/${stepId}/rules`),
  create:  (stepId, data) => api.post(`/steps/${stepId}/rules`, data),
  update:  (id, data)     => api.put(`/rules/${id}`, data),
  remove:  (id)           => api.delete(`/rules/${id}`)
};

export const executions = {
  getAll:  (params)    => api.get('/executions', { params }),
  getById: (id)        => api.get(`/executions/${id}`),
  cancel:  (id)        => api.post(`/executions/${id}/cancel`),
  retry:   (id)        => api.post(`/executions/${id}/retry`),
  approve: (id, data)  => api.post(`/executions/${id}/approve`, data)
};

export default api;