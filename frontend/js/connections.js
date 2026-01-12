/**
 * Connection Manager - Handles connections between nodes
 */
class ConnectionManager {
    constructor(svgLayerId, nodeManager) {
        this.svgLayer = document.getElementById(svgLayerId);
        this.nodeManager = null; // Set later to avoid circular dependency
        this.connections = [];
        
        this.isDrawing = false;
        this.tempLine = null;
        this.startNode = null;
        this.startType = null;
        this.hoverTarget = null;
        
        this.init();
    }
    
    setNodeManager(nodeManager) {
        this.nodeManager = nodeManager;
    }
    
    init() {
        document.addEventListener('mousemove', (e) => this.onMouseMove(e));
        document.addEventListener('mouseup', () => this.onMouseUp());
        
        // Right-click to delete connection
        this.svgLayer.addEventListener('contextmenu', (e) => {
            e.preventDefault();
            if (e.target.classList.contains('connection-line')) {
                const connectionId = e.target.dataset.connectionId;
                this.removeConnection(connectionId);
            }
        });
        
        // Add SVG defs for gradients and markers
        this.addSvgDefs();
    }
    
    addSvgDefs() {
        const defs = document.createElementNS('http://www.w3.org/2000/svg', 'defs');
        defs.innerHTML = `
            <linearGradient id="connectionGradient" x1="0%" y1="0%" x2="100%" y2="0%">
                <stop offset="0%" style="stop-color:#6366f1;stop-opacity:1" />
                <stop offset="50%" style="stop-color:#8b5cf6;stop-opacity:1" />
                <stop offset="100%" style="stop-color:#a855f7;stop-opacity:1" />
            </linearGradient>
            <linearGradient id="activeGradient" x1="0%" y1="0%" x2="100%" y2="0%">
                <stop offset="0%" style="stop-color:#10b981;stop-opacity:1" />
                <stop offset="50%" style="stop-color:#34d399;stop-opacity:1" />
                <stop offset="100%" style="stop-color:#6ee7b7;stop-opacity:1" />
            </linearGradient>
            <marker id="arrowhead" markerWidth="10" markerHeight="7" refX="9" refY="3.5" orient="auto">
                <polygon points="0 0, 10 3.5, 0 7" fill="#8b5cf6" class="connection-arrow"/>
            </marker>
            <marker id="arrowheadActive" markerWidth="10" markerHeight="7" refX="9" refY="3.5" orient="auto">
                <polygon points="0 0, 10 3.5, 0 7" fill="#10b981" class="connection-arrow active"/>
            </marker>
            <filter id="glow">
                <feGaussianBlur stdDeviation="3" result="coloredBlur"/>
                <feMerge>
                    <feMergeNode in="coloredBlur"/>
                    <feMergeNode in="SourceGraphic"/>
                </feMerge>
            </filter>
        `;
        this.svgLayer.appendChild(defs);
    }
    
    startConnection(nodeId, type, event) {
        this.isDrawing = true;
        this.startNode = nodeId;
        this.startType = type;
        
        // Create temporary line
        this.tempLine = document.createElementNS('http://www.w3.org/2000/svg', 'path');
        this.tempLine.classList.add('connection-line', 'temp-connection');
        this.svgLayer.appendChild(this.tempLine);
        
        this.updateTempLine(event);
    }
    
    onMouseMove(e) {
        if (this.isDrawing && this.tempLine) {
            this.updateTempLine(e);
        }
    }
    
    updateTempLine(e) {
        if (!this.nodeManager) return;
        
        const startPos = this.nodeManager.getConnectionPointPosition(this.startNode, this.startType);
        if (!startPos) return;
        
        const canvasPos = window.canvasManager.screenToCanvas(e.clientX, e.clientY);
        
        const path = this.createBezierPath(startPos.x, startPos.y, canvasPos.x, canvasPos.y);
        this.tempLine.setAttribute('d', path);
    }
    
    onMouseUp() {
        if (this.isDrawing) {
            // Remove temp line
            if (this.tempLine) {
                this.tempLine.remove();
                this.tempLine = null;
            }
            
            this.isDrawing = false;
            this.startNode = null;
            this.startType = null;
        }
    }
    
    endConnection(nodeId, type) {
        if (!this.isDrawing) return;
        if (nodeId === this.startNode) return; // Can't connect to self
        if (type === this.startType) return; // Can't connect output to output
        
        // Determine from/to based on connection types
        let fromNode, toNode;
        if (this.startType === 'output') {
            fromNode = this.startNode;
            toNode = nodeId;
        } else {
            fromNode = nodeId;
            toNode = this.startNode;
        }
        
        // Check if connection already exists
        const exists = this.connections.some(c => 
            c.from === fromNode && c.to === toNode
        );
        
        if (!exists) {
            this.addConnection(fromNode, toNode);
        }
        
        // Clean up
        if (this.tempLine) {
            this.tempLine.remove();
            this.tempLine = null;
        }
        this.isDrawing = false;
        this.startNode = null;
        this.startType = null;
    }
    
    setHoverTarget(nodeId, type) {
        this.hoverTarget = nodeId ? { nodeId, type } : null;
    }
    
    addConnection(fromNodeId, toNodeId) {
        const connectionId = `conn_${fromNodeId}_${toNodeId}`;
        
        const connection = {
            id: connectionId,
            from: fromNodeId,
            to: toNodeId
        };
        
        this.connections.push(connection);
        this.renderConnection(connection);
        
        // Mark connection points as connected
        this.updateConnectionPointStyles();
        
        return connection;
    }
    
    renderConnection(connection) {
        if (!this.nodeManager) return;
        
        const fromPos = this.nodeManager.getConnectionPointPosition(connection.from, 'output');
        const toPos = this.nodeManager.getConnectionPointPosition(connection.to, 'input');
        
        if (!fromPos || !toPos) return;
        
        // Create connection group
        const group = document.createElementNS('http://www.w3.org/2000/svg', 'g');
        group.id = connection.id;
        group.dataset.connectionId = connection.id;
        
        // Background glow path
        const glowPath = document.createElementNS('http://www.w3.org/2000/svg', 'path');
        glowPath.classList.add('connection-glow');
        glowPath.setAttribute('d', this.createBezierPath(fromPos.x, fromPos.y, toPos.x, toPos.y));
        glowPath.setAttribute('stroke', 'rgba(99, 102, 241, 0.2)');
        glowPath.setAttribute('stroke-width', '12');
        glowPath.setAttribute('fill', 'none');
        glowPath.setAttribute('stroke-linecap', 'round');
        
        // Main connection path
        const path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
        path.classList.add('connection-line');
        path.dataset.connectionId = connection.id;
        path.setAttribute('d', this.createBezierPath(fromPos.x, fromPos.y, toPos.x, toPos.y));
        path.setAttribute('marker-end', 'url(#arrowhead)');
        
        group.appendChild(glowPath);
        group.appendChild(path);
        
        this.svgLayer.appendChild(group);
    }
    
    createBezierPath(x1, y1, x2, y2) {
        const dx = x2 - x1;
        const dy = y2 - y1;
        
        // Smoother bezier with dynamic control points
        let controlOffset;
        if (dx > 0) {
            controlOffset = Math.min(Math.abs(dx) * 0.5, 200);
        } else {
            // Handle backwards connections with a loop
            controlOffset = Math.max(100, Math.abs(dx) * 0.3 + 50);
        }
        
        const cp1x = x1 + controlOffset;
        const cp1y = y1;
        const cp2x = x2 - controlOffset;
        const cp2y = y2;
        
        return `M ${x1} ${y1} C ${cp1x} ${cp1y}, ${cp2x} ${cp2y}, ${x2} ${y2}`;
    }
    
    updateConnections() {
        this.connections.forEach(connection => {
            const group = document.getElementById(connection.id);
            if (!group || !this.nodeManager) return;
            
            const fromPos = this.nodeManager.getConnectionPointPosition(connection.from, 'output');
            const toPos = this.nodeManager.getConnectionPointPosition(connection.to, 'input');
            
            if (fromPos && toPos) {
                const pathData = this.createBezierPath(fromPos.x, fromPos.y, toPos.x, toPos.y);
                const paths = group.querySelectorAll('path');
                paths.forEach(path => path.setAttribute('d', pathData));
            }
        });
    }
    
    removeConnection(connectionId) {
        const index = this.connections.findIndex(c => c.id === connectionId);
        if (index !== -1) {
            this.connections.splice(index, 1);
            
            const pathEl = document.getElementById(connectionId);
            if (pathEl) {
                pathEl.remove();
            }
            
            this.updateConnectionPointStyles();
        }
    }
    
    removeNodeConnections(nodeId) {
        const toRemove = this.connections.filter(c => 
            c.from === nodeId || c.to === nodeId
        );
        
        toRemove.forEach(connection => {
            this.removeConnection(connection.id);
        });
    }
    
    updateConnectionPointStyles() {
        // Reset all connection points
        document.querySelectorAll('.connection-point').forEach(point => {
            point.classList.remove('connected');
        });
        
        // Mark connected points
        this.connections.forEach(connection => {
            const fromNode = document.getElementById(connection.from);
            const toNode = document.getElementById(connection.to);
            
            if (fromNode) {
                fromNode.querySelector('.connection-point.output')?.classList.add('connected');
            }
            if (toNode) {
                toNode.querySelector('.connection-point.input')?.classList.add('connected');
            }
        });
    }
    
    setConnectionActive(connectionId, active) {
        const group = document.getElementById(connectionId);
        if (group) {
            const path = group.querySelector('.connection-line');
            const glow = group.querySelector('.connection-glow');
            
            if (active) {
                path?.classList.add('active');
                path?.setAttribute('marker-end', 'url(#arrowheadActive)');
                if (glow) {
                    glow.setAttribute('stroke', 'rgba(16, 185, 129, 0.3)');
                    glow.setAttribute('stroke-width', '16');
                }
            } else {
                path?.classList.remove('active');
                path?.setAttribute('marker-end', 'url(#arrowhead)');
                if (glow) {
                    glow.setAttribute('stroke', 'rgba(99, 102, 241, 0.2)');
                    glow.setAttribute('stroke-width', '12');
                }
            }
        }
    }
    
    getConnections() {
        return [...this.connections];
    }
    
    getNodeConnections(nodeId) {
        return this.connections.filter(c => 
            c.from === nodeId || c.to === nodeId
        );
    }
    
    getExecutionOrder() {
        // Topological sort to get execution order
        const nodes = this.nodeManager.getAllNodes();
        const nodeIds = new Set(nodes.map(n => n.id));
        
        // Build adjacency list
        const inDegree = new Map();
        const outgoing = new Map();
        
        nodeIds.forEach(id => {
            inDegree.set(id, 0);
            outgoing.set(id, []);
        });
        
        this.connections.forEach(conn => {
            if (nodeIds.has(conn.from) && nodeIds.has(conn.to)) {
                outgoing.get(conn.from).push(conn.to);
                inDegree.set(conn.to, inDegree.get(conn.to) + 1);
            }
        });
        
        // Find nodes with no incoming edges
        const queue = [];
        inDegree.forEach((degree, nodeId) => {
            if (degree === 0) queue.push(nodeId);
        });
        
        const order = [];
        while (queue.length > 0) {
            const nodeId = queue.shift();
            order.push(nodeId);
            
            outgoing.get(nodeId).forEach(nextId => {
                inDegree.set(nextId, inDegree.get(nextId) - 1);
                if (inDegree.get(nextId) === 0) {
                    queue.push(nextId);
                }
            });
        }
        
        return order;
    }
    
    clearAll() {
        this.connections.forEach(connection => {
            const pathEl = document.getElementById(connection.id);
            if (pathEl) pathEl.remove();
        });
        this.connections = [];
    }
    
    loadConnections(connectionsData) {
        connectionsData.forEach(conn => {
            this.addConnection(conn.from, conn.to);
        });
    }
}

window.ConnectionManager = ConnectionManager;
