/**
 * Node Manager - Handles node creation, selection, and dragging
 */
class NodeManager {
    constructor(nodesLayerId, connectionManager) {
        this.nodesLayer = document.getElementById(nodesLayerId);
        this.connectionManager = connectionManager;
        this.nodes = new Map();
        this.selectedNode = null;
        this.draggedNode = null;
        this.dragOffset = { x: 0, y: 0 };
        
        this.nodeIdCounter = 0;
        
        this.init();
    }
    
    init() {
        document.addEventListener('mousemove', (e) => this.onMouseMove(e));
        document.addEventListener('mouseup', () => this.onMouseUp());
        
        // Click outside to deselect
        document.addEventListener('click', (e) => {
            if (!e.target.closest('.node')) {
                this.deselectAll();
            }
        });
    }
    
    createNode(agentData, x, y) {
        const nodeId = `node_${++this.nodeIdCounter}`;
        
        const node = {
            id: nodeId,
            agentId: agentData.id,
            agentName: agentData.name,
            description: agentData.description,
            icon: agentData.icon,
            color: agentData.color,
            x: x,
            y: y,
            status: 'idle',
            isCustom: agentData.isCustom || false
        };
        
        this.nodes.set(nodeId, node);
        this.renderNode(node);
        
        return node;
    }
    
    renderNode(node) {
        const nodeEl = document.createElement('div');
        nodeEl.className = 'node';
        nodeEl.id = node.id;
        nodeEl.style.left = `${node.x}px`;
        nodeEl.style.top = `${node.y}px`;
        
        nodeEl.innerHTML = `
            <div class="connection-point input" data-node="${node.id}" data-type="input"></div>
            <div class="node-header">
                <div class="node-icon" style="background: ${node.color}20; color: ${node.color}">
                    ${node.icon}
                </div>
                <span class="node-title">${node.agentName}</span>
                <button class="icon-btn node-delete" data-node="${node.id}">✕</button>
            </div>
            <div class="node-body">
                <div class="node-description">${node.description}</div>
                <div class="node-status">
                    <span class="status-dot"></span>
                    <span class="status-text">Ready</span>
                </div>
            </div>
            <div class="connection-point output" data-node="${node.id}" data-type="output"></div>
        `;
        
        // Event listeners
        nodeEl.addEventListener('mousedown', (e) => this.onNodeMouseDown(e, node));
        nodeEl.addEventListener('click', (e) => this.onNodeClick(e, node));
        
        // Delete button
        nodeEl.querySelector('.node-delete').addEventListener('click', (e) => {
            e.stopPropagation();
            this.deleteNode(node.id);
        });
        
        // Connection points
        const inputPoint = nodeEl.querySelector('.connection-point.input');
        const outputPoint = nodeEl.querySelector('.connection-point.output');
        
        outputPoint.addEventListener('mousedown', (e) => {
            e.stopPropagation();
            this.connectionManager.startConnection(node.id, 'output', e);
        });
        
        inputPoint.addEventListener('mouseup', (e) => {
            this.connectionManager.endConnection(node.id, 'input');
        });
        
        inputPoint.addEventListener('mouseenter', () => {
            this.connectionManager.setHoverTarget(node.id, 'input');
        });
        
        inputPoint.addEventListener('mouseleave', () => {
            this.connectionManager.setHoverTarget(null);
        });
        
        this.nodesLayer.appendChild(nodeEl);
    }
    
    onNodeMouseDown(e, node) {
        if (e.target.classList.contains('connection-point')) return;
        if (e.target.classList.contains('node-delete')) return;
        
        this.draggedNode = node;
        const nodeEl = document.getElementById(node.id);
        const rect = nodeEl.getBoundingClientRect();
        
        this.dragOffset = {
            x: e.clientX - rect.left,
            y: e.clientY - rect.top
        };
        
        this.selectNode(node.id);
        e.stopPropagation();
    }
    
    onMouseMove(e) {
        if (this.draggedNode && window.canvasManager) {
            const canvasPos = window.canvasManager.screenToCanvas(e.clientX, e.clientY);
            
            this.draggedNode.x = canvasPos.x - this.dragOffset.x / window.canvasManager.scale;
            this.draggedNode.y = canvasPos.y - this.dragOffset.y / window.canvasManager.scale;
            
            const nodeEl = document.getElementById(this.draggedNode.id);
            nodeEl.style.left = `${this.draggedNode.x}px`;
            nodeEl.style.top = `${this.draggedNode.y}px`;
            
            // Update connections
            this.connectionManager.updateConnections();
        }
    }
    
    onMouseUp() {
        this.draggedNode = null;
    }
    
    onNodeClick(e, node) {
        e.stopPropagation();
        this.selectNode(node.id);
        
        // Emit event for right panel
        window.dispatchEvent(new CustomEvent('nodeSelected', { detail: node }));
    }
    
    selectNode(nodeId) {
        this.deselectAll();
        const nodeEl = document.getElementById(nodeId);
        if (nodeEl) {
            nodeEl.classList.add('selected');
            this.selectedNode = nodeId;
        }
    }
    
    deselectAll() {
        document.querySelectorAll('.node.selected').forEach(el => {
            el.classList.remove('selected');
        });
        this.selectedNode = null;
        window.dispatchEvent(new CustomEvent('nodeDeselected'));
    }
    
    deleteNode(nodeId) {
        // Remove connections
        this.connectionManager.removeNodeConnections(nodeId);
        
        // Remove from DOM
        const nodeEl = document.getElementById(nodeId);
        if (nodeEl) {
            nodeEl.remove();
        }
        
        // Remove from map
        this.nodes.delete(nodeId);
        
        if (this.selectedNode === nodeId) {
            this.selectedNode = null;
        }
    }
    
    updateNodeStatus(nodeId, status, message = '') {
        const node = this.nodes.get(nodeId);
        if (!node) return;
        
        node.status = status;
        
        const nodeEl = document.getElementById(nodeId);
        if (!nodeEl) return;
        
        // Update classes
        nodeEl.classList.remove('running', 'completed', 'error');
        if (status !== 'idle') {
            nodeEl.classList.add(status);
        }
        
        // Update status indicator
        const statusDot = nodeEl.querySelector('.status-dot');
        const statusText = nodeEl.querySelector('.status-text');
        
        statusDot.className = `status-dot ${status}`;
        
        const statusMessages = {
            idle: 'Ready',
            running: 'Running...',
            completed: 'Completed',
            error: 'Error'
        };
        
        statusText.textContent = message || statusMessages[status] || status;
    }
    
    getNode(nodeId) {
        return this.nodes.get(nodeId);
    }
    
    getAllNodes() {
        return Array.from(this.nodes.values());
    }
    
    clearAll() {
        this.nodes.forEach((_, nodeId) => {
            const nodeEl = document.getElementById(nodeId);
            if (nodeEl) nodeEl.remove();
        });
        this.nodes.clear();
        this.selectedNode = null;
        this.nodeIdCounter = 0;
    }
    
    getNodePosition(nodeId) {
        const node = this.nodes.get(nodeId);
        if (!node) return null;
        
        return {
            x: node.x + 100, // Center of node
            y: node.y + 50
        };
    }
    
    getConnectionPointPosition(nodeId, type) {
        const node = this.nodes.get(nodeId);
        if (!node) return null;
        
        const nodeEl = document.getElementById(nodeId);
        if (!nodeEl) return null;
        
        if (type === 'input') {
            return { x: node.x, y: node.y + 50 };
        } else {
            return { x: node.x + 200, y: node.y + 50 };
        }
    }
    
    loadNodes(nodesData) {
        nodesData.forEach(nodeData => {
            const node = {
                id: nodeData.id,
                agentId: nodeData.agentId,
                agentName: nodeData.agentName,
                description: nodeData.description || '',
                icon: nodeData.icon || '🤖',
                color: nodeData.color || '#6366F1',
                x: nodeData.x,
                y: nodeData.y,
                status: 'idle',
                isCustom: nodeData.isCustom || false
            };
            
            this.nodes.set(node.id, node);
            this.renderNode(node);
            
            // Update counter
            const idNum = parseInt(node.id.split('_')[1]);
            if (idNum > this.nodeIdCounter) {
                this.nodeIdCounter = idNum;
            }
        });
    }
}

window.NodeManager = NodeManager;
