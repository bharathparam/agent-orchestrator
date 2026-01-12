/**
 * Main Application - Initialize and coordinate all components
 */
document.addEventListener('DOMContentLoaded', async () => {
    // Initialize managers
    window.canvasManager = new CanvasManager('canvasContainer', 'canvas');
    
    const connectionManager = new ConnectionManager('connectionsLayer');
    const nodeManager = new NodeManager('nodesLayer', connectionManager);
    connectionManager.setNodeManager(nodeManager);
    
    const workflowManager = new WorkflowManager(nodeManager, connectionManager);
    
    // Store globally for access
    window.nodeManager = nodeManager;
    window.connectionManager = connectionManager;
    window.workflowManager = workflowManager;
    
    // Load agents
    await loadAgents();
    
    // Setup event listeners
    setupModeToggle();
    setupToolbar();
    setupDragAndDrop();
    setupModals();
    setupWorkflowActions();
    setupPanelEvents();
});

// Load predefined and custom agents
async function loadAgents() {
    try {
        // Load predefined agents
        const predefinedAgents = await api.getAgents();
        renderAgentList('predefinedAgents', predefinedAgents, false);
        
        // Load custom agents
        const customAgents = await api.getCustomAgents();
        renderAgentList('customAgents', customAgents, true);
        
    } catch (error) {
        console.error('Error loading agents:', error);
        // Show fallback agents if API is not available
        const fallbackAgents = [
            { id: 'data_agent', name: 'DataAgent', description: 'Extract, clean, organize data', icon: '📊', color: '#3B82F6' },
            { id: 'forecast_agent', name: 'ForecastAgent', description: 'Predict future trends', icon: '📈', color: '#10B981' },
            { id: 'anomaly_agent', name: 'AnomalyAgent', description: 'Detect irregularities', icon: '🕵️', color: '#F59E0B' },
            { id: 'compliance_agent', name: 'ComplianceAgent', description: 'Check compliance', icon: '🏛', color: '#8B5CF6' },
            { id: 'advice_agent', name: 'AdviceAgent', description: 'Financial advice', icon: '🧠', color: '#EC4899' },
            { id: 'insight_agent', name: 'InsightAgent', description: 'Generate insights', icon: '📊', color: '#06B6D4' },
            { id: 'governance_agent', name: 'GovernanceAgent', description: 'Validate outputs', icon: '🛡', color: '#EF4444' }
        ];
        renderAgentList('predefinedAgents', fallbackAgents, false);
    }
}

function renderAgentList(containerId, agents, isCustom) {
    const container = document.getElementById(containerId);
    container.innerHTML = '';
    
    agents.forEach(agent => {
        const card = document.createElement('div');
        card.className = 'agent-card';
        card.draggable = true;
        card.dataset.agentId = agent.id;
        card.dataset.agentName = agent.name;
        card.dataset.agentDesc = agent.description;
        card.dataset.agentIcon = agent.icon;
        card.dataset.agentColor = agent.color;
        card.dataset.isCustom = isCustom;
        
        card.innerHTML = `
            <div class="agent-icon" style="background: ${agent.color}20; color: ${agent.color}">
                ${agent.icon}
            </div>
            <div class="agent-info">
                <div class="agent-name">${agent.name}</div>
                <div class="agent-desc">${agent.description}</div>
            </div>
        `;
        
        container.appendChild(card);
    });
}

// Mode Toggle (Manual vs Auto)
function setupModeToggle() {
    const modeBtns = document.querySelectorAll('.mode-btn');
    const autoModePanel = document.getElementById('autoModePanel');
    const agentLibrary = document.getElementById('agentLibrary');
    
    modeBtns.forEach(btn => {
        btn.addEventListener('click', () => {
            modeBtns.forEach(b => b.classList.remove('active'));
            btn.classList.add('active');
            
            const mode = btn.dataset.mode;
            if (mode === 'auto') {
                autoModePanel.style.display = 'block';
                agentLibrary.style.display = 'none';
            } else {
                autoModePanel.style.display = 'none';
                agentLibrary.style.display = 'block';
            }
        });
    });
    
    // Execute goal button
    document.getElementById('executeGoalBtn').addEventListener('click', async () => {
        const goal = document.getElementById('goalInput').value.trim();
        if (!goal) {
            alert('Please enter a goal');
            return;
        }
        
        await window.workflowManager.executeWithOrchestrator(goal);
    });
}

// Toolbar buttons
function setupToolbar() {
    document.getElementById('zoomInBtn').addEventListener('click', () => {
        window.canvasManager.zoomIn();
    });
    
    document.getElementById('zoomOutBtn').addEventListener('click', () => {
        window.canvasManager.zoomOut();
    });
    
    document.getElementById('fitViewBtn').addEventListener('click', () => {
        window.canvasManager.fitView(window.nodeManager.getAllNodes());
    });
    
    document.getElementById('editNameBtn').addEventListener('click', () => {
        const nameEl = document.getElementById('workflowName');
        const newName = prompt('Enter workflow name:', nameEl.textContent);
        if (newName) {
            nameEl.textContent = newName;
        }
    });
    
    document.getElementById('screenshotBtn').addEventListener('click', async () => {
        alert('Screenshot feature - would capture the canvas');
    });
    
    document.getElementById('closeExecutionBtn').addEventListener('click', () => {
        document.getElementById('executionPanel').style.display = 'none';
    });
}

// Drag and Drop
function setupDragAndDrop() {
    const canvasContainer = document.getElementById('canvasContainer');
    
    // Drag start on agent cards
    document.addEventListener('dragstart', (e) => {
        if (e.target.classList.contains('agent-card')) {
            e.target.classList.add('dragging');
            e.dataTransfer.setData('text/plain', JSON.stringify({
                id: e.target.dataset.agentId,
                name: e.target.dataset.agentName,
                description: e.target.dataset.agentDesc,
                icon: e.target.dataset.agentIcon,
                color: e.target.dataset.agentColor,
                isCustom: e.target.dataset.isCustom === 'true'
            }));
        }
    });
    
    document.addEventListener('dragend', (e) => {
        if (e.target.classList.contains('agent-card')) {
            e.target.classList.remove('dragging');
        }
        canvasContainer.classList.remove('drag-over');
    });
    
    // Drop on canvas
    canvasContainer.addEventListener('dragover', (e) => {
        e.preventDefault();
        canvasContainer.classList.add('drag-over');
    });
    
    canvasContainer.addEventListener('dragleave', () => {
        canvasContainer.classList.remove('drag-over');
    });
    
    canvasContainer.addEventListener('drop', (e) => {
        e.preventDefault();
        canvasContainer.classList.remove('drag-over');
        
        try {
            const agentData = JSON.parse(e.dataTransfer.getData('text/plain'));
            const canvasPos = window.canvasManager.screenToCanvas(e.clientX, e.clientY);
            
            window.nodeManager.createNode(agentData, canvasPos.x - 100, canvasPos.y - 50);
        } catch (error) {
            console.error('Error dropping agent:', error);
        }
    });
}

// Modal handling
function setupModals() {
    // Close modal buttons
    document.querySelectorAll('.modal-close').forEach(btn => {
        btn.addEventListener('click', () => {
            btn.closest('.modal').style.display = 'none';
        });
    });
    
    // Click outside modal to close
    document.querySelectorAll('.modal').forEach(modal => {
        modal.addEventListener('click', (e) => {
            if (e.target === modal) {
                modal.style.display = 'none';
            }
        });
    });
    
    // Create Agent Modal
    document.getElementById('createAgentBtn').addEventListener('click', () => {
        document.getElementById('createAgentModal').style.display = 'flex';
    });
    
    // Agent type change - show/hide RAG options
    document.getElementById('agentType').addEventListener('change', (e) => {
        const ragOptions = document.querySelector('.rag-only');
        ragOptions.style.display = e.target.value === 'rag' ? 'block' : 'none';
    });
    
    // Create Agent Form
    document.getElementById('createAgentForm').addEventListener('submit', async (e) => {
        e.preventDefault();
        
        const agentConfig = {
            name: document.getElementById('agentName').value,
            context: document.getElementById('agentContext').value,
            agent_type: document.getElementById('agentType').value,
            model_name: document.getElementById('agentModel').value,
            input_config: {},
            output_config: {}
        };
        
        try {
            const newAgent = await api.createCustomAgent(agentConfig);
            
            // Upload documents if RAG agent
            if (agentConfig.agent_type === 'rag') {
                const files = document.getElementById('agentDocuments').files;
                for (const file of files) {
                    await api.uploadDocument(newAgent.id, file);
                }
            }
            
            // Refresh agent list
            const customAgents = await api.getCustomAgents();
            renderAgentList('customAgents', customAgents, true);
            
            // Close modal
            document.getElementById('createAgentModal').style.display = 'none';
            document.getElementById('createAgentForm').reset();
            
            alert('Agent created successfully!');
            
        } catch (error) {
            console.error('Error creating agent:', error);
            alert('Failed to create agent');
        }
    });
    
    // Save Workflow Modal
    document.getElementById('saveWorkflowBtn').addEventListener('click', () => {
        const nameEl = document.getElementById('workflowName');
        document.getElementById('saveWorkflowName').value = nameEl.textContent;
        document.getElementById('saveWorkflowModal').style.display = 'flex';
    });
    
    document.getElementById('saveWorkflowForm').addEventListener('submit', async (e) => {
        e.preventDefault();
        
        const name = document.getElementById('saveWorkflowName').value;
        const description = document.getElementById('saveWorkflowDesc').value;
        const includeScreenshot = document.getElementById('saveScreenshot').checked;
        
        await window.workflowManager.saveWorkflow(name, description, includeScreenshot);
        document.getElementById('saveWorkflowModal').style.display = 'none';
    });
    
    // Load Workflow Modal
    document.getElementById('loadWorkflowBtn').addEventListener('click', async () => {
        const workflowList = document.getElementById('workflowList');
        workflowList.innerHTML = '<p>Loading workflows...</p>';
        
        document.getElementById('loadWorkflowModal').style.display = 'flex';
        
        try {
            const workflows = await api.getWorkflows();
            
            if (workflows.length === 0) {
                workflowList.innerHTML = '<p>No saved workflows found.</p>';
                return;
            }
            
            workflowList.innerHTML = '';
            workflows.forEach(workflow => {
                const item = document.createElement('div');
                item.className = 'workflow-item';
                item.innerHTML = `
                    <img src="${workflow.screenshot || 'data:image/svg+xml,<svg xmlns=%22http://www.w3.org/2000/svg%22/>'}" alt="Preview">
                    <div class="workflow-item-info">
                        <div class="workflow-item-name">${workflow.name}</div>
                        <div class="workflow-item-date">${new Date(workflow.created_at).toLocaleDateString()}</div>
                    </div>
                `;
                
                item.addEventListener('click', async () => {
                    await window.workflowManager.loadWorkflow(workflow.id);
                    document.getElementById('loadWorkflowModal').style.display = 'none';
                });
                
                workflowList.appendChild(item);
            });
            
        } catch (error) {
            console.error('Error loading workflows:', error);
            workflowList.innerHTML = '<p>Failed to load workflows.</p>';
        }
    });
}

// Workflow action buttons
function setupWorkflowActions() {
    document.getElementById('executeWorkflowBtn').addEventListener('click', async () => {
        showInputModal();
    });
    
    document.getElementById('showResultsBtn').addEventListener('click', () => {
        window.workflowManager.showResults();
    });
    
    document.getElementById('clearCanvasBtn').addEventListener('click', () => {
        if (confirm('Are you sure you want to clear the canvas?')) {
            window.workflowManager.clearCanvas();
        }
    });
}

// Right panel events
function setupPanelEvents() {
    const rightPanel = document.getElementById('rightPanel');
    const resizeHandle = document.getElementById('resizeHandle');
    const expandBtn = document.getElementById('expandPanelBtn');
    
    document.getElementById('closePanelBtn').addEventListener('click', () => {
        rightPanel.style.display = 'none';
        // Fit canvas when panel closes
        if (window.workflowManager) {
            window.workflowManager.fitCanvasToWorkflow();
        }
    });
    
    // Expand/collapse panel
    expandBtn.addEventListener('click', () => {
        rightPanel.classList.toggle('expanded');
        expandBtn.textContent = rightPanel.classList.contains('expanded') ? '⬛' : '⬜';
        // Fit canvas after resize
        setTimeout(() => {
            if (window.workflowManager) {
                window.workflowManager.fitCanvasToWorkflow();
            }
        }, 150);
    });
    
    // Resize handle drag
    let isResizing = false;
    let startX, startWidth;
    
    resizeHandle.addEventListener('mousedown', (e) => {
        isResizing = true;
        startX = e.clientX;
        startWidth = rightPanel.offsetWidth;
        resizeHandle.classList.add('active');
        document.body.style.cursor = 'ew-resize';
        document.body.style.userSelect = 'none';
        e.preventDefault();
    });
    
    document.addEventListener('mousemove', (e) => {
        if (!isResizing) return;
        
        const diff = startX - e.clientX;
        const newWidth = Math.min(Math.max(startWidth + diff, 300), 900);
        rightPanel.style.width = `${newWidth}px`;
    });
    
    document.addEventListener('mouseup', () => {
        if (isResizing) {
            isResizing = false;
            resizeHandle.classList.remove('active');
            document.body.style.cursor = '';
            document.body.style.userSelect = '';
            // Fit canvas after resize
            if (window.workflowManager) {
                window.workflowManager.fitCanvasToWorkflow();
            }
        }
    });
    
    // Node selection event
    window.addEventListener('nodeSelected', (e) => {
        const node = e.detail;
        showNodeDetails(node);
    });
    
    window.addEventListener('nodeDeselected', () => {
        // Optionally hide panel or show default content
    });
}

function showNodeDetails(node) {
    const rightPanel = document.getElementById('rightPanel');
    const panelTitle = document.getElementById('panelTitle');
    const panelContent = document.getElementById('panelContent');
    
    rightPanel.style.display = 'flex';
    panelTitle.textContent = node.agentName;
    
    panelContent.innerHTML = `
        <div class="node-details">
            <div class="detail-row">
                <span class="detail-label">Agent ID:</span>
                <span class="detail-value">${node.agentId}</span>
            </div>
            <div class="detail-row">
                <span class="detail-label">Type:</span>
                <span class="detail-value">${node.isCustom ? 'Custom' : 'Predefined'}</span>
            </div>
            <div class="detail-row">
                <span class="detail-label">Status:</span>
                <span class="detail-value">${node.status}</span>
            </div>
            <div class="detail-row">
                <span class="detail-label">Description:</span>
                <p class="detail-desc">${node.description}</p>
            </div>
            <div class="detail-actions">
                <button class="btn-primary" onclick="testAgent('${node.id}')">Test Agent</button>
                ${node.isCustom ? `<button class="btn-danger" onclick="deleteAgent('${node.agentId}')">Delete Agent</button>` : ''}
            </div>
        </div>
    `;
}

async function testAgent(nodeId) {
    const node = window.nodeManager.getNode(nodeId);
    if (!node) return;
    
    const input = prompt('Enter test input:', 'Test input data');
    if (!input) return;
    
    try {
        window.nodeManager.updateNodeStatus(nodeId, 'running');
        
        let result;
        if (node.isCustom) {
            result = await api.executeCustomAgent(node.agentId, { query: input });
        } else {
            result = await api.executeAgent(node.agentId, { query: input });
        }
        
        window.nodeManager.updateNodeStatus(nodeId, 'completed');
        
        // Show result
        const panelContent = document.getElementById('panelContent');
        panelContent.innerHTML += `
            <div class="test-result">
                <h4>Test Result:</h4>
                <pre>${JSON.stringify(result, null, 2)}</pre>
            </div>
        `;
        
    } catch (error) {
        window.nodeManager.updateNodeStatus(nodeId, 'error');
        alert('Test failed: ' + error.message);
    }
}

async function deleteAgent(agentId) {
    if (!confirm('Are you sure you want to delete this custom agent?')) return;
    
    try {
        await api.deleteCustomAgent(agentId);
        
        // Refresh list
        const customAgents = await api.getCustomAgents();
        renderAgentList('customAgents', customAgents, true);
        
        // Close panel
        document.getElementById('rightPanel').style.display = 'none';
        
        alert('Agent deleted');
        
    } catch (error) {
        alert('Failed to delete agent');
    }
}

// Add some additional styles for the details panel
const additionalStyles = document.createElement('style');
additionalStyles.textContent = `
    .node-details {
        display: flex;
        flex-direction: column;
        gap: 12px;
    }
    
    .detail-row {
        display: flex;
        flex-direction: column;
        gap: 4px;
    }
    
    .detail-label {
        font-size: 12px;
        color: var(--text-secondary);
        text-transform: uppercase;
        letter-spacing: 0.5px;
    }
    
    .detail-value {
        font-size: 14px;
    }
    
    .detail-desc {
        font-size: 14px;
        color: var(--text-secondary);
        line-height: 1.5;
    }
    
    .detail-actions {
        display: flex;
        flex-direction: column;
        gap: 8px;
        margin-top: 16px;
    }
    
    .test-result {
        margin-top: 20px;
        padding: 16px;
        background: var(--bg-tertiary);
        border-radius: 8px;
    }
    
    .test-result h4 {
        margin-bottom: 12px;
        font-size: 14px;
    }
    
    .test-result pre {
        font-size: 12px;
        overflow-x: auto;
        white-space: pre-wrap;
        word-break: break-word;
    }
    
    .results-container {
        display: flex;
        flex-direction: column;
        gap: 16px;
    }
    
    .result-item {
        padding: 16px;
        background: var(--bg-tertiary);
        border-radius: 12px;
        border-left: 4px solid var(--accent-primary);
    }
    
    .result-item.success {
        border-left-color: var(--success);
    }
    
    .result-item.error {
        border-left-color: var(--danger);
    }
    
    .result-header {
        display: flex;
        justify-content: space-between;
        align-items: center;
        margin-bottom: 12px;
        padding-bottom: 8px;
        border-bottom: 1px solid var(--border-color);
    }
    
    .result-item h4 {
        font-size: 15px;
        color: var(--text-primary);
        margin: 0;
    }
    
    .exec-time {
        font-size: 12px;
        color: var(--text-secondary);
        background: var(--bg-secondary);
        padding: 2px 8px;
        border-radius: 4px;
    }
    
    .result-content {
        font-size: 13px;
        line-height: 1.6;
        color: var(--text-secondary);
        max-height: 400px;
        overflow-y: auto;
    }
    
    .result-content h3, .result-content h4, .result-content h5 {
        color: var(--text-primary);
        margin: 16px 0 8px 0;
    }
    
    .result-content h3 { font-size: 16px; }
    .result-content h4 { font-size: 14px; }
    .result-content h5 { font-size: 13px; }
    
    .result-content strong {
        color: var(--text-primary);
    }
    
    .result-content ul {
        margin: 8px 0;
        padding-left: 20px;
    }
    
    .result-content li {
        margin: 4px 0;
    }
    
    .result-content .code-block {
        background: var(--bg-primary);
        padding: 12px;
        border-radius: 6px;
        font-size: 11px;
        overflow-x: auto;
        margin: 8px 0;
    }
    
    .result-content p {
        margin: 8px 0;
    }
    
    .no-results {
        text-align: center;
        color: var(--text-secondary);
        padding: 40px;
    }
`;
document.head.appendChild(additionalStyles);


// Sample data templates for manual mode
const sampleInputs = {
    financial: {
        query: "Analyze Q4 2024 financial data",
        company: "TechStartup Inc.",
        period: "Q4 2024",
        revenue: 2900000,
        expenses: 2450000,
        transactions: [
            { date: "2024-10-01", type: "income", category: "sales", amount: 450000 },
            { date: "2024-10-03", type: "expense", category: "salaries", amount: 280000 },
            { date: "2024-10-20", type: "expense", category: "travel", amount: 95000, note: "suspicious" },
            { date: "2024-10-28", type: "expense", category: "misc", amount: 250000, note: "large payment" },
            { date: "2024-11-01", type: "income", category: "sales", amount: 520000 },
            { date: "2024-12-01", type: "income", category: "sales", amount: 680000 }
        ],
        bank_balance: 2450000,
        accounts_receivable: 850000
    },
    fraud: {
        query: "Check for fraud and policy violations in employee expenses",
        company: "RetailMart Pvt Ltd",
        employee_expenses: [
            { employee: "Rahul Sharma", category: "travel", amount: 4500, description: "Cab to client" },
            { employee: "Priya Patel", category: "travel", amount: 45000, description: "Flight - SUSPICIOUS" },
            { employee: "Priya Patel", category: "hotel", amount: 28000, description: "5-star hotel - POLICY VIOLATION" },
            { employee: "Priya Patel", category: "meals", amount: 12500, description: "Dinner for 2 - SUSPICIOUS" },
            { employee: "Vikram Singh", category: "equipment", amount: 85000, description: "Personal laptop - NOT APPROVED" }
        ],
        policy: {
            max_hotel_per_night: 8000,
            max_flight_domestic: 25000,
            requires_approval_above: 10000
        }
    },
    compliance: {
        query: "Check GST and regulatory compliance",
        company: "DigitalPay Solutions",
        gst_number: "29ABCDE1234F1Z5",
        quarterly_summary: {
            total_revenue: 45000000,
            gst_collected: 8100000,
            gst_paid: 4800000,
            shortfall: 450000
        },
        issues: [
            "GST shortfall of ₹4.5L needs payment",
            "Invoice INV-2024-1089 missing GST on B2B transaction",
            "Late filing penalty applicable"
        ]
    },
    advice: {
        query: "Provide investment and savings recommendations",
        client: {
            name: "Arjun Mehta",
            age: 35,
            annual_income: 3600000,
            monthly_expenses: 120000,
            risk_appetite: "moderate"
        },
        portfolio: {
            savings_account: 850000,
            fixed_deposits: 1500000,
            mutual_funds: 2800000,
            stocks: 950000
        },
        goals: [
            "Retirement at 55",
            "House purchase in 5 years",
            "Children education fund"
        ]
    }
};

function showInputModal() {
    const modal = document.getElementById('executeInputModal');
    const textarea = document.getElementById('workflowInputData');
    
    // Set default sample
    textarea.value = JSON.stringify(sampleInputs.financial, null, 2);
    
    modal.style.display = 'flex';
    
    // Setup sample buttons
    modal.querySelectorAll('.btn-sample').forEach(btn => {
        btn.onclick = () => {
            const sampleKey = btn.dataset.sample;
            textarea.value = JSON.stringify(sampleInputs[sampleKey], null, 2);
            
            // Highlight active button
            modal.querySelectorAll('.btn-sample').forEach(b => b.classList.remove('active'));
            btn.classList.add('active');
        };
    });
    
    // Run workflow button
    document.getElementById('runWorkflowBtn').onclick = async () => {
        try {
            const data = JSON.parse(textarea.value || '{}');
            modal.style.display = 'none';
            await window.workflowManager.executeWorkflow(data);
        } catch (error) {
            alert('Invalid JSON: ' + error.message);
        }
    };
}
