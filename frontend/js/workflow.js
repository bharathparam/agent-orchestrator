/**
 * Workflow Manager - Handles workflow execution and state
 */
class WorkflowManager {
    constructor(nodeManager, connectionManager) {
        this.nodeManager = nodeManager;
        this.connectionManager = connectionManager;
        this.currentWorkflow = null;
        this.isExecuting = false;
        this.executionResults = [];
        this.ws = null;
    }
    
    async executeWorkflow(inputData = {}) {
        if (this.isExecuting) {
            console.warn('Workflow already executing');
            return;
        }
        
        const executionOrder = this.connectionManager.getExecutionOrder();
        
        if (executionOrder.length === 0) {
            alert('No nodes to execute. Add some agents to the canvas.');
            return;
        }
        
        this.isExecuting = true;
        this.executionResults = [];
        this.showExecutionPanel();
        
        let currentData = inputData;
        
        for (const nodeId of executionOrder) {
            const node = this.nodeManager.getNode(nodeId);
            if (!node) continue;
            
            // Update UI
            this.nodeManager.updateNodeStatus(nodeId, 'running');
            this.addExecutionStep(node, 'running');
            
            // Highlight active connection
            const incomingConnections = this.connectionManager.getConnections()
                .filter(c => c.to === nodeId);
            incomingConnections.forEach(c => {
                this.connectionManager.setConnectionActive(c.id, true);
            });
            
            try {
                // Execute agent
                let result;
                if (node.isCustom) {
                    result = await api.executeCustomAgent(node.agentId, currentData);
                } else {
                    result = await api.executeAgent(node.agentId, currentData);
                }
                
                this.executionResults.push({
                    nodeId,
                    agentName: node.agentName,
                    result
                });
                
                // Pass result to next agent
                currentData = {
                    previous_output: result,
                    all_results: this.executionResults
                };
                
                this.nodeManager.updateNodeStatus(nodeId, 'completed');
                this.updateExecutionStep(node.id, 'completed', result);
                
            } catch (error) {
                console.error(`Error executing ${node.agentName}:`, error);
                this.nodeManager.updateNodeStatus(nodeId, 'error', error.message);
                this.updateExecutionStep(node.id, 'error', { error: error.message });
                break;
            }
            
            // Reset connection highlight
            incomingConnections.forEach(c => {
                this.connectionManager.setConnectionActive(c.id, false);
            });
            
            // Small delay for visual feedback
            await this.delay(500);
        }
        
        this.isExecuting = false;
        this.showResults();
    }
    
    async executeWithOrchestrator(goal) {
        if (this.isExecuting) {
            console.warn('Already executing');
            return;
        }
        
        this.isExecuting = true;
        this.showExecutionPanel();
        this.addExecutionStep({ agentName: 'Orchestrator', icon: '🎯' }, 'running', 'Planning workflow...');
        
        try {
            // Get plan from orchestrator
            const plan = await api.createPlan(goal);
            
            this.updateExecutionStep('orchestrator', 'completed', plan);
            
            // Visualize the plan on canvas
            await this.visualizePlan(plan);
            
            // Execute the plan
            const result = await api.executeOrchestration(goal);
            
            console.log('Orchestration result:', result);
            
            // Extract results from the response
            this.executionResults = result.results || [];
            
            // Update node statuses based on results
            this.executionResults.forEach((res, index) => {
                const nodes = this.nodeManager.getAllNodes();
                if (nodes[index]) {
                    const status = res.response?.status === 'success' ? 'completed' : 'error';
                    this.nodeManager.updateNodeStatus(nodes[index].id, status);
                }
            });
            
            // Auto-fit canvas to show full workflow
            this.fitCanvasToWorkflow();
            
            this.showResults();
            
            // Also show in execution panel
            this.addExecutionStep({ agentName: 'Complete', icon: '✅' }, 'completed', `Executed ${this.executionResults.length} agents`);
            
        } catch (error) {
            console.error('Orchestration error:', error);
            this.updateExecutionStep('orchestrator', 'error', { error: error.message });
        }
        
        this.isExecuting = false;
        
        // Enable edit mode after execution
        this.enableEditMode();
    }
    
    enableEditMode() {
        // Switch UI to manual mode for editing
        const modeBtns = document.querySelectorAll('.mode-btn');
        modeBtns.forEach(btn => {
            btn.classList.remove('active');
            if (btn.dataset.mode === 'manual') {
                btn.classList.add('active');
            }
        });
        
        // Show agent library, hide auto panel
        const autoPanel = document.getElementById('autoModePanel');
        const agentLibrary = document.getElementById('agentLibrary');
        if (autoPanel) autoPanel.style.display = 'none';
        if (agentLibrary) agentLibrary.style.display = 'block';
        
        // Show edit hint
        this.addExecutionStep({ agentName: 'Edit Mode', icon: '✏️' }, 'completed', 'Drag nodes to rearrange, or add more agents from sidebar');
    }
    
    async visualizePlan(plan) {
        // Clear existing nodes
        this.nodeManager.clearAll();
        this.connectionManager.clearAll();
        
        const executionOrder = plan.execution_order || [];
        const agentMap = {
            1: { id: 'data_agent', name: 'DataAgent', icon: '📊', color: '#3B82F6', desc: 'Extract & Clean Data' },
            2: { id: 'forecast_agent', name: 'ForecastAgent', icon: '📈', color: '#10B981', desc: 'Predict Future Trends' },
            3: { id: 'anomaly_agent', name: 'AnomalyAgent', icon: '🕵️', color: '#F59E0B', desc: 'Detect Anomalies' },
            4: { id: 'compliance_agent', name: 'ComplianceAgent', icon: '🏛', color: '#8B5CF6', desc: 'Check Compliance' },
            5: { id: 'advice_agent', name: 'AdviceAgent', icon: '🧠', color: '#EC4899', desc: 'Financial Advice' },
            6: { id: 'insight_agent', name: 'InsightAgent', icon: '📊', color: '#06B6D4', desc: 'Generate Insights' },
            7: { id: 'governance_agent', name: 'GovernanceAgent', icon: '🛡', color: '#EF4444', desc: 'Validate & Govern' }
        };
        
        const createdNodes = [];
        const startX = 2350;
        const startY = 2450;
        const spacing = 300;
        
        // Fit view first so user can see animation
        const previewNodes = executionOrder.map((step, index) => ({
            x: startX + index * spacing,
            y: startY
        }));
        window.canvasManager.fitView(previewNodes);
        
        // Create nodes with staggered animation
        for (let index = 0; index < executionOrder.length; index++) {
            const step = executionOrder[index];
            const agentNum = step.agent;
            const agentInfo = agentMap[agentNum];
            
            if (agentInfo) {
                const node = this.nodeManager.createNode({
                    id: agentInfo.id,
                    name: agentInfo.name,
                    description: step.reason || agentInfo.desc,
                    icon: agentInfo.icon,
                    color: agentInfo.color
                }, startX + index * spacing, startY);
                
                // Add appear animation class
                const nodeEl = document.getElementById(node.id);
                if (nodeEl) {
                    nodeEl.classList.add('appear');
                }
                
                createdNodes.push(node);
                
                // Staggered delay for each node
                await this.delay(200);
                
                // Add connection to previous node with delay
                if (index > 0) {
                    await this.delay(150);
                    this.connectionManager.addConnection(createdNodes[index - 1].id, node.id);
                }
            }
        }
        
        // Final fit view
        await this.delay(300);
        window.canvasManager.fitView(createdNodes);
    }
    
    showExecutionPanel() {
        const panel = document.getElementById('executionPanel');
        const content = document.getElementById('executionContent');
        panel.style.display = 'flex';
        content.innerHTML = '';
    }
    
    hideExecutionPanel() {
        document.getElementById('executionPanel').style.display = 'none';
    }
    
    addExecutionStep(node, status, message = '') {
        const content = document.getElementById('executionContent');
        const stepId = node.id || 'orchestrator';
        
        const stepEl = document.createElement('div');
        stepEl.className = `execution-step ${status}`;
        stepEl.id = `step_${stepId}`;
        stepEl.innerHTML = `
            <span class="step-icon">${node.icon || '⚡'}</span>
            <div class="step-info">
                <div class="step-name">${node.agentName}</div>
                <div class="step-status">${message || this.getStatusMessage(status)}</div>
            </div>
        `;
        
        content.appendChild(stepEl);
        content.scrollTop = content.scrollHeight;
    }
    
    updateExecutionStep(nodeId, status, result = null) {
        const stepEl = document.getElementById(`step_${nodeId}`);
        if (!stepEl) return;
        
        stepEl.className = `execution-step ${status}`;
        
        const statusEl = stepEl.querySelector('.step-status');
        if (statusEl) {
            if (status === 'error' && result?.error) {
                statusEl.textContent = `Error: ${result.error}`;
            } else {
                statusEl.textContent = this.getStatusMessage(status);
            }
        }
    }
    
    getStatusMessage(status) {
        const messages = {
            running: 'Processing...',
            completed: 'Completed successfully',
            error: 'Failed',
            idle: 'Waiting'
        };
        return messages[status] || status;
    }
    
    showResults() {
        // Show results in right panel
        const rightPanel = document.getElementById('rightPanel');
        const panelTitle = document.getElementById('panelTitle');
        const panelContent = document.getElementById('panelContent');
        
        rightPanel.style.display = 'flex';
        panelTitle.textContent = '📋 Execution Results';
        
        let html = '<div class="results-container">';
        
        if (this.executionResults.length === 0) {
            html += '<p class="no-results">No results yet. Execute a workflow to see results.</p>';
        } else {
            this.executionResults.forEach((result, index) => {
                const agentName = result.agent || result.agentName || `Agent ${index + 1}`;
                const response = result.response || result.result || result;
                const output = response?.output || response;
                
                // Extract the actual content
                let content = '';
                if (output?.processed_data) {
                    content = output.processed_data;
                } else if (output?.anomaly_report) {
                    content = output.anomaly_report;
                } else if (output?.compliance_report) {
                    content = output.compliance_report;
                } else if (output?.forecasts) {
                    content = output.forecasts;
                } else if (output?.advisory_report) {
                    content = output.advisory_report;
                } else if (output?.visualization_spec) {
                    content = output.visualization_spec;
                } else if (output?.governance_report) {
                    content = output.governance_report;
                } else if (output?.response) {
                    content = output.response;
                } else if (typeof output === 'string') {
                    content = output;
                } else {
                    content = JSON.stringify(output, null, 2);
                }
                
                // Format markdown-like content
                const formattedContent = this.formatContent(content);
                
                const status = response?.status || 'success';
                const statusIcon = status === 'success' ? '✅' : '❌';
                const execTime = response?.execution_time ? `${response.execution_time.toFixed(2)}s` : '';
                
                html += `
                    <div class="result-item ${status}">
                        <div class="result-header">
                            <h4>${statusIcon} ${index + 1}. ${agentName}</h4>
                            ${execTime ? `<span class="exec-time">${execTime}</span>` : ''}
                        </div>
                        <div class="result-content">${formattedContent}</div>
                    </div>
                `;
            });
        }
        
        html += '</div>';
        panelContent.innerHTML = html;
        
        // Scroll to top
        panelContent.scrollTop = 0;
        
        // Auto-fit canvas to accommodate the results panel
        setTimeout(() => {
            this.fitCanvasToWorkflow();
        }, 200);
    }
    
    formatContent(content) {
        if (typeof content !== 'string') {
            content = JSON.stringify(content, null, 2);
        }
        
        // Convert markdown-like formatting to HTML
        let formatted = content
            // Headers
            .replace(/^### (.+)$/gm, '<h5>$1</h5>')
            .replace(/^## (.+)$/gm, '<h4>$1</h4>')
            .replace(/^# (.+)$/gm, '<h3>$1</h3>')
            // Bold
            .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
            // Lists
            .replace(/^- (.+)$/gm, '<li>$1</li>')
            .replace(/^(\d+)\. (.+)$/gm, '<li>$2</li>')
            // Code blocks
            .replace(/```json\n([\s\S]*?)```/g, '<pre class="code-block">$1</pre>')
            .replace(/```([\s\S]*?)```/g, '<pre class="code-block">$1</pre>')
            // Line breaks
            .replace(/\n\n/g, '</p><p>')
            .replace(/\n/g, '<br>');
        
        // Wrap lists
        formatted = formatted.replace(/(<li>.*<\/li>)+/g, '<ul>$&</ul>');
        
        return `<p>${formatted}</p>`;
    }
    
    async saveWorkflow(name, description, includeScreenshot = true) {
        const nodes = this.nodeManager.getAllNodes().map(node => ({
            id: node.id,
            agentId: node.agentId,
            agentName: node.agentName,
            description: node.description,
            icon: node.icon,
            color: node.color,
            x: node.x,
            y: node.y,
            isCustom: node.isCustom
        }));
        
        const connections = this.connectionManager.getConnections().map(conn => ({
            from: conn.from,
            to: conn.to
        }));
        
        const workflowData = {
            name,
            description,
            nodes,
            connections
        };
        
        try {
            const savedWorkflow = await api.createWorkflow(workflowData);
            this.currentWorkflow = savedWorkflow;
            
            if (includeScreenshot) {
                const screenshot = await this.captureScreenshot();
                await api.saveWorkflowScreenshot(savedWorkflow.id, screenshot);
            }
            
            alert('Workflow saved successfully!');
            return savedWorkflow;
            
        } catch (error) {
            console.error('Error saving workflow:', error);
            alert('Failed to save workflow');
            throw error;
        }
    }
    
    async loadWorkflow(workflowId) {
        try {
            const workflows = await api.getWorkflows();
            const workflow = workflows.find(w => w.id === workflowId);
            
            if (!workflow) {
                throw new Error('Workflow not found');
            }
            
            // Clear canvas
            this.nodeManager.clearAll();
            this.connectionManager.clearAll();
            
            // Load nodes
            this.nodeManager.loadNodes(workflow.nodes || []);
            
            // Load connections
            this.connectionManager.loadConnections(workflow.connections || []);
            
            this.currentWorkflow = workflow;
            
            // Update workflow name
            document.getElementById('workflowName').textContent = workflow.name;
            
            // Fit view
            window.canvasManager.fitView(this.nodeManager.getAllNodes());
            
        } catch (error) {
            console.error('Error loading workflow:', error);
            alert('Failed to load workflow');
        }
    }
    
    async captureScreenshot() {
        // Simple canvas capture using html2canvas or similar
        // For now, return a placeholder
        return 'data:image/png;base64,placeholder';
    }
    
    clearCanvas() {
        this.nodeManager.clearAll();
        this.connectionManager.clearAll();
        this.currentWorkflow = null;
        this.executionResults = [];
        document.getElementById('workflowName').textContent = 'Untitled Workflow';
    }
    
    resetNodeStatuses() {
        this.nodeManager.getAllNodes().forEach(node => {
            this.nodeManager.updateNodeStatus(node.id, 'idle');
        });
    }
    
    delay(ms) {
        return new Promise(resolve => setTimeout(resolve, ms));
    }
    
    fitCanvasToWorkflow() {
        const nodes = this.nodeManager.getAllNodes();
        if (nodes.length > 0) {
            // Add slight delay for smooth transition
            setTimeout(() => {
                window.canvasManager.fitView(nodes);
            }, 100);
        }
    }
}

window.WorkflowManager = WorkflowManager;
