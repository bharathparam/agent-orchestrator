/**
 * API Client for Agent Orchestrator Backend
 */
const API_BASE = 'http://localhost:8080/api';
const WS_BASE = 'ws://localhost:8080';

const api = {
    // Predefined Agents
    async getAgents() {
        const response = await fetch(`${API_BASE}/agents/`);
        return response.json();
    },

    async executeAgent(agentId, inputData) {
        const response = await fetch(`${API_BASE}/agents/${agentId}/execute`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(inputData)
        });
        return response.json();
    },

    // Custom Agents
    async getCustomAgents() {
        const response = await fetch(`${API_BASE}/custom-agents/`);
        return response.json();
    },

    async createCustomAgent(agentConfig) {
        const response = await fetch(`${API_BASE}/custom-agents/`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(agentConfig)
        });
        return response.json();
    },

    async uploadDocument(agentId, file) {
        const formData = new FormData();
        formData.append('file', file);
        const response = await fetch(`${API_BASE}/custom-agents/${agentId}/upload-document`, {
            method: 'POST',
            body: formData
        });
        return response.json();
    },

    async executeCustomAgent(agentId, inputData) {
        const response = await fetch(`${API_BASE}/custom-agents/${agentId}/execute`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(inputData)
        });
        return response.json();
    },

    async deleteCustomAgent(agentId) {
        const response = await fetch(`${API_BASE}/custom-agents/${agentId}`, {
            method: 'DELETE'
        });
        return response.json();
    },

    // Workflows
    async getWorkflows() {
        const response = await fetch(`${API_BASE}/workflows/`);
        return response.json();
    },

    async createWorkflow(workflowData) {
        const response = await fetch(`${API_BASE}/workflows/`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(workflowData)
        });
        return response.json();
    },

    async updateWorkflow(workflowId, workflowData) {
        const response = await fetch(`${API_BASE}/workflows/${workflowId}`, {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(workflowData)
        });
        return response.json();
    },

    async deleteWorkflow(workflowId) {
        const response = await fetch(`${API_BASE}/workflows/${workflowId}`, {
            method: 'DELETE'
        });
        return response.json();
    },

    async saveWorkflowScreenshot(workflowId, imageData) {
        const response = await fetch(`${API_BASE}/workflows/${workflowId}/screenshot`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ image: imageData })
        });
        return response.json();
    },

    // Orchestrator
    async createPlan(goal, context = {}) {
        const response = await fetch(`${API_BASE}/orchestrator/plan`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ goal, context, auto_execute: false })
        });
        return response.json();
    },

    async executeOrchestration(goal, context = {}) {
        const response = await fetch(`${API_BASE}/orchestrator/execute`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ goal, context, auto_execute: true })
        });
        return response.json();
    },

    // WebSocket for live updates
    createWebSocket(clientId) {
        return new WebSocket(`${WS_BASE}/ws/${clientId}`);
    },

    createOrchestratorWebSocket(clientId) {
        return new WebSocket(`${WS_BASE}/api/orchestrator/ws/execute/${clientId}`);
    }
};

// Export for use in other modules
window.api = api;
