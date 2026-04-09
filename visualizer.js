/**
 * GRAIN-128 Visualizer
 * Handles UI interactions and visual block diagram
 */

class Visualizer {
    constructor() {
        this.grain = new GRAIN128();
        this.initialized = false;
        this.currentStep = 0;
        this.setupEventListeners();
    }

    setupEventListeners() {
        document.getElementById('initBtn').addEventListener('click', () => this.initialize());
        document.getElementById('stepBtn').addEventListener('click', () => this.step());
        document.getElementById('stepFastBtn').addEventListener('click', () => this.stepFast());
        document.getElementById('resetBtn').addEventListener('click', () => this.reset());
    }

    initialize() {
        const keyInput = document.getElementById('keyInput').value.trim();
        const ivInput = document.getElementById('ivInput').value.trim();

        if (keyInput.length !== 32) {
            alert('Key must be 32 hex characters (128 bits)');
            return;
        }
        if (ivInput.length !== 24) {
            alert('IV must be 24 hex characters (96 bits)');
            return;
        }

        try {
            this.grain.initialize(keyInput, ivInput);
            this.initialized = true;
            this.currentStep = 0;
            this.updateDisplay();
            this.drawBlockDiagram();
            document.getElementById('stepBtn').disabled = false;
            document.getElementById('stepFastBtn').disabled = false;
            console.log('✓ Initialization complete with 256 pre-clocking cycles');
        } catch (error) {
            alert('Error: ' + error.message);
        }
    }

    step() {
        if (!this.initialized) {
            alert('Please initialize first');
            return;
        }
        this.grain.performClock(false);
        this.currentStep++;
        this.updateDisplay();
        this.animateUpdate();
    }

    stepFast() {
        if (!this.initialized) {
            alert('Please initialize first');
            return;
        }
        const steps = parseInt(document.getElementById('stepsInput').value) || 10;
        for (let i = 0; i < steps; i++) {
            this.grain.performClock(false);
            this.currentStep++;
        }
        this.updateDisplay();
        this.animateUpdate();
    }

    reset() {
        this.grain = new GRAIN128();
        this.initialized = false;
        this.currentStep = 0;
        document.getElementById('stepBtn').disabled = true;
        document.getElementById('stepFastBtn').disabled = true;
        this.clearDisplay();
        console.log('⟲ System reset');
    }

    updateDisplay() {
        this.displayRegisters();
        this.displayComputationSteps();
        this.displayKeystream();
    }

    displayRegisters() {
        const state = this.grain.getState();
        
        const nfsrDisplay = document.getElementById('nfsrDisplay');
        nfsrDisplay.innerHTML = '';
        for (let i = 0; i < state.nfsr.length; i++) {
            const bitDiv = document.createElement('div');
            bitDiv.className = `bit bit-${state.nfsr[i]}`;
            bitDiv.textContent = state.nfsr[i];
            bitDiv.title = `Position ${i}`;
            nfsrDisplay.appendChild(bitDiv);
        }

        const lfsrDisplay = document.getElementById('lfsrDisplay');
        lfsrDisplay.innerHTML = '';
        for (let i = 0; i < state.lfsr.length; i++) {
            const bitDiv = document.createElement('div');
            bitDiv.className = `bit bit-${state.lfsr[i]}`;
            bitDiv.textContent = state.lfsr[i];
            bitDiv.title = `Position ${i}`;
            lfsrDisplay.appendChild(bitDiv);
        }
    }

    displayComputationSteps() {
        const state = this.grain.getState();
        const logDiv = document.getElementById('computationLog');
        
        if (state.steps.length === 0) return;

        const lastStep = state.steps[state.steps.length - 1];
        const stepHtml = `
<div class="log-entry">
<strong>⏱ Step ${lastStep.iteration + 1}:</strong><br>
<code>g(x) = ${lastStep.gOut}</code> | 
<code>f(x) = ${lastStep.fOut}</code> | 
<code>h(x) = ${lastStep.hOut}</code><br>
<span style="color: ${lastStep.outputBit ? '#fbbf24' : '#68d391'}">Output: <strong>${lastStep.outputBit}</strong></span>
</div>
        `;

        logDiv.innerHTML = stepHtml + logDiv.innerHTML;
        logDiv.scrollTop = 0;
    }

    displayKeystream() {
        const state = this.grain.getState();
        const keystreamDiv = document.getElementById('keystreamDisplay');
        
        if (state.keystream) {
            const ks = state.keystream;
            let formatted = '';
            for (let i = 0; i < ks.length; i++) {
                if (i > 0 && i % 32 === 0) formatted += '<br>';
                else if (i > 0 && i % 8 === 0) formatted += ' ';
                formatted += ks[i];
            }
            keystreamDiv.innerHTML = `<strong>${ks.length} bits</strong>:<br><code>${formatted}</code>`;
        }
    }

    drawBlockDiagram() {
        const svg = document.getElementById('blockDiagram');
        svg.innerHTML = '';

        const w = 900, h = 500;
        const colors = {
            nfsr: '#667eea',
            lfsr: '#48bb78',
            func: '#f6ad55',
            wire: '#2d3748',
            box: '#e2e8f0'
        };

        const el = (tag, attrs) => {
            const e = document.createElementNS('http://www.w3.org/2000/svg', tag);
            Object.entries(attrs).forEach(([k, v]) => e.setAttribute(k, v));
            return e;
        };

        const title = el('text', { x: w/2, y: 25, 'text-anchor': 'middle', 'font-size': '18', 'font-weight': 'bold', fill: colors.wire });
        title.textContent = 'GRAIN-128 Block Diagram';
        svg.appendChild(title);

        svg.appendChild(el('rect', { x: 50, y: 200, width: 200, height: 60, fill: colors.box, stroke: colors.nfsr, 'stroke-width': '2' }));
        const nfsrLabel = el('text', { x: 150, y: 240, 'text-anchor': 'middle', 'font-weight': 'bold', fill: colors.nfsr });
        nfsrLabel.textContent = 'NFSR';
        svg.appendChild(nfsrLabel);

        svg.appendChild(el('rect', { x: 450, y: 200, width: 200, height: 60, fill: colors.box, stroke: colors.lfsr, 'stroke-width': '2' }));
        const lfsrLabel = el('text', { x: 550, y: 240, 'text-anchor': 'middle', 'font-weight': 'bold', fill: colors.lfsr });
        lfsrLabel.textContent = 'LFSR';
        svg.appendChild(lfsrLabel);

        const funcs = [
            { x: 300, y: 100, label: 'g(x)' },
            { x: 700, y: 100, label: 'f(x)' },
            { x: 500, y: 380, label: 'h(x)' }
        ];
        
        funcs.forEach(f => {
            svg.appendChild(el('circle', { cx: f.x, cy: f.y, r: 25, fill: colors.box, stroke: colors.func, 'stroke-width': '2' }));
            const label = el('text', { x: f.x, y: f.y + 5, 'text-anchor': 'middle', 'font-weight': 'bold', fill: colors.func });
            label.textContent = f.label;
            svg.appendChild(label);
        });

        const lines = [
            { x1: 250, y1: 230, x2: 275, y2: 100, stroke: colors.nfsr },
            { x1: 300, y1: 75, x2: 300, y2: 50, stroke: colors.func },
            { x1: 300, y1: 50, x2: 350, y2: 50, stroke: colors.wire },
            { x1: 350, y1: 50, x2: 350, y2: 150, stroke: colors.wire },
            { x1: 350, y1: 150, x2: 150, y1: 150, stroke: colors.wire },
            { x1: 150, y1: 150, x2: 150, y2: 200, stroke: colors.wire },

            { x1: 650, y1: 230, x2: 725, y2: 100, stroke: colors.lfsr },
            { x1: 700, y1: 75, x2: 700, y2: 50, stroke: colors.func },
            { x1: 700, y1: 50, x2: 650, y2: 50, stroke: colors.wire },
            { x1: 650, y1: 50, x2: 650, y2: 150, stroke: colors.wire },
            { x1: 650, y1: 150, x2: 550, y2: 150, stroke: colors.wire },
            { x1: 550, y1: 150, x2: 550, y2: 200, stroke: colors.wire },

            { x1: 150, y1: 260, x2: 150, y2: 300, stroke: colors.nfsr },
            { x1: 150, y1: 300, x2: 475, y2: 300, stroke: colors.wire },
            { x1: 475, y1: 300, x2: 475, y2: 380, stroke: colors.wire },

            { x1: 550, y1: 260, x2: 550, y2: 320, stroke: colors.lfsr },
            { x1: 550, y1: 320, x2: 525, y2: 320, stroke: colors.wire },
            { x1: 525, y1: 320, x2: 525, y2: 380, stroke: colors.wire },

            { x1: 500, y1: 405, x2: 500, y2: 430, stroke: colors.func }
        ];

        lines.forEach(line => {
            svg.appendChild(el('line', {
                x1: line.x1, y1: line.y1, x2: line.x2, y2: line.y2,
                stroke: line.stroke, 'stroke-width': '2', 'marker-end': 'url(#arrowhead)'
            }));
        });

        const defs = el('defs', {});
        const marker = el('marker', { id: 'arrowhead', markerWidth: '10', markerHeight: '10', refX: '9', refY: '3', orient: 'auto' });
        marker.appendChild(el('polygon', { points: '0 0, 10 3, 0 6', fill: colors.wire }));
        defs.appendChild(marker);
        svg.appendChild(defs);

        const outLabel = el('text', { x: 520, y: 460, 'font-weight': 'bold', fill: colors.wire });
        outLabel.textContent = '↓ Keystream';
        svg.appendChild(outLabel);
    }

    animateUpdate() {
        const bits = document.querySelectorAll('.bit');
        bits.forEach(bit => {
            bit.classList.add('highlight');
            setTimeout(() => bit.classList.remove('highlight'), 400);
        });
    }

    clearDisplay() {
        document.getElementById('nfsrDisplay').innerHTML = '';
        document.getElementById('lfsrDisplay').innerHTML = '';
        document.getElementById('computationLog').innerHTML = '';
        document.getElementById('keystreamDisplay').innerHTML = '';
    }
}

document.addEventListener('DOMContentLoaded', () => {
    window.visualizer = new Visualizer();
});