/**
 * Canvas Manager - Handles pan, zoom, and canvas interactions
 */
class CanvasManager {
    constructor(containerId, canvasId) {
        this.container = document.getElementById(containerId);
        this.canvas = document.getElementById(canvasId);
        
        this.scale = 1;
        this.minScale = 0.25;
        this.maxScale = 2;
        this.offsetX = 0;
        this.offsetY = 0;
        
        this.isPanning = false;
        this.startX = 0;
        this.startY = 0;
        
        this.init();
    }
    
    init() {
        // Pan with middle mouse or space + drag
        this.container.addEventListener('mousedown', (e) => this.onMouseDown(e));
        document.addEventListener('mousemove', (e) => this.onMouseMove(e));
        document.addEventListener('mouseup', () => this.onMouseUp());
        
        // Zoom with scroll
        this.container.addEventListener('wheel', (e) => this.onWheel(e), { passive: false });
        
        // Keyboard shortcuts
        document.addEventListener('keydown', (e) => this.onKeyDown(e));
        document.addEventListener('keyup', (e) => this.onKeyUp(e));
        
        // Center canvas initially
        this.centerCanvas();
    }
    
    onMouseDown(e) {
        // Middle mouse button or space key held
        if (e.button === 1 || (e.button === 0 && this.spacePressed)) {
            this.isPanning = true;
            this.startX = e.clientX - this.offsetX;
            this.startY = e.clientY - this.offsetY;
            this.container.style.cursor = 'grabbing';
            e.preventDefault();
        }
    }
    
    onMouseMove(e) {
        if (this.isPanning) {
            this.offsetX = e.clientX - this.startX;
            this.offsetY = e.clientY - this.startY;
            this.updateTransform();
        }
    }
    
    onMouseUp() {
        this.isPanning = false;
        this.container.style.cursor = this.spacePressed ? 'grab' : 'default';
    }
    
    onWheel(e) {
        e.preventDefault();
        
        const rect = this.container.getBoundingClientRect();
        const mouseX = e.clientX - rect.left;
        const mouseY = e.clientY - rect.top;
        
        // Calculate zoom
        const delta = e.deltaY > 0 ? 0.9 : 1.1;
        const newScale = Math.min(Math.max(this.scale * delta, this.minScale), this.maxScale);
        
        // Adjust offset to zoom towards mouse position
        const scaleChange = newScale / this.scale;
        this.offsetX = mouseX - (mouseX - this.offsetX) * scaleChange;
        this.offsetY = mouseY - (mouseY - this.offsetY) * scaleChange;
        
        this.scale = newScale;
        this.updateTransform();
        this.updateZoomDisplay();
    }
    
    onKeyDown(e) {
        if (e.code === 'Space' && !this.spacePressed) {
            this.spacePressed = true;
            this.container.style.cursor = 'grab';
        }
    }
    
    onKeyUp(e) {
        if (e.code === 'Space') {
            this.spacePressed = false;
            this.container.style.cursor = 'default';
        }
    }
    
    updateTransform() {
        this.canvas.style.transform = `translate(${this.offsetX}px, ${this.offsetY}px) scale(${this.scale})`;
    }
    
    updateZoomDisplay() {
        const zoomLevel = document.getElementById('zoomLevel');
        if (zoomLevel) {
            zoomLevel.textContent = `${Math.round(this.scale * 100)}%`;
        }
    }
    
    centerCanvas() {
        const rect = this.container.getBoundingClientRect();
        this.offsetX = rect.width / 2 - 2500;
        this.offsetY = rect.height / 2 - 2500;
        this.updateTransform();
    }
    
    zoomIn() {
        this.scale = Math.min(this.scale * 1.2, this.maxScale);
        this.updateTransform();
        this.updateZoomDisplay();
    }
    
    zoomOut() {
        this.scale = Math.max(this.scale / 1.2, this.minScale);
        this.updateTransform();
        this.updateZoomDisplay();
    }
    
    fitView(nodes) {
        if (!nodes || nodes.length === 0) {
            this.centerCanvas();
            return;
        }
        
        // Calculate bounding box of all nodes
        let minX = Infinity, minY = Infinity;
        let maxX = -Infinity, maxY = -Infinity;
        
        nodes.forEach(node => {
            minX = Math.min(minX, node.x);
            minY = Math.min(minY, node.y);
            maxX = Math.max(maxX, node.x + 200);
            maxY = Math.max(maxY, node.y + 100);
        });
        
        const rect = this.container.getBoundingClientRect();
        const padding = 100;
        
        const scaleX = (rect.width - padding * 2) / (maxX - minX);
        const scaleY = (rect.height - padding * 2) / (maxY - minY);
        this.scale = Math.min(Math.max(Math.min(scaleX, scaleY), this.minScale), this.maxScale);
        
        const centerX = (minX + maxX) / 2;
        const centerY = (minY + maxY) / 2;
        
        this.offsetX = rect.width / 2 - centerX * this.scale;
        this.offsetY = rect.height / 2 - centerY * this.scale;
        
        this.updateTransform();
        this.updateZoomDisplay();
    }
    
    screenToCanvas(screenX, screenY) {
        const rect = this.container.getBoundingClientRect();
        return {
            x: (screenX - rect.left - this.offsetX) / this.scale,
            y: (screenY - rect.top - this.offsetY) / this.scale
        };
    }
    
    canvasToScreen(canvasX, canvasY) {
        const rect = this.container.getBoundingClientRect();
        return {
            x: canvasX * this.scale + this.offsetX + rect.left,
            y: canvasY * this.scale + this.offsetY + rect.top
        };
    }
}

window.CanvasManager = CanvasManager;
