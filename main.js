/**
MAP
\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\TODO///////////////////////////////
.1:seperate and make the visualiser events
 */
class AudioManager {
    constructor() {
        this.ctx = null;
        this.nodes = new Map();
        this.masterGain = null;
        this.gateNode = null;
        this.analyser = null;
    }

    async init() {

        this.ctx = new (window.AudioContext || window.webkitAudioContext)();
        
        // promise load async
        try {
            await this.ctx.audioWorklet.addModule('osc.js');
            await this.ctx.audioWorklet.addModule('gain.js');
            await this.ctx.audioWorklet.addModule('adsr.js');
            await this.ctx.audioWorklet.addModule('filter.js');
            await this.ctx.audioWorklet.addModule('lfo.js');
            await this.ctx.audioWorklet.addModule('distortion.js');
            console.log("AudioWorklet loaded successfully.");
        } catch (e) {
            console.error("Failed to load AudioWorklet:", e);
        }

        // Create Master Gain Stage
        this.masterGain = new AudioWorkletNode(this.ctx, 'gain-processor');
        
        // Create Analyser
        this.analyser = this.ctx.createAnalyser();
        this.analyser.fftSize = 2048;
        
        // Connect Master -> Analyser -> Destination
        this.masterGain.parameters.get('gain').setValueAtTime(1, this.ctx.currentTime);
        this.masterGain.connect(this.analyser);
        this.analyser.connect(this.ctx.destination);

        // Create Filter Stage
        const filterNode = new AudioWorkletNode(this.ctx, 'filter-processor');

        // Create Distortion Stage
        const distortionNode = new AudioWorkletNode(this.ctx, 'distortion-processor');

        // Connect Filter -> Distortion -> Master
        filterNode.connect(distortionNode);
        distortionNode.connect(this.masterGain);

        // Create LFO
        const lfoNode = new AudioWorkletNode(this.ctx, 'lfo-processor');

        // Create the primary oscillator
        const oscNode = new AudioWorkletNode(this.ctx, 'osc-processor');
        const osc1Gain = new AudioWorkletNode(this.ctx, 'gain-processor');
        osc1Gain.parameters.get('gain').setValueAtTime(1, this.ctx.currentTime);

        // Connect Osc A -> Osc A Gain -> Filter
        oscNode.connect(osc1Gain);
       
       
       //event setter
        // osc1Gain.connect(filterNode);
        // const waveArray = new Float32Array(9)
        // waveArray[0.5]
        // waveArray[1]
        // waveArray[0.5]
        // waveArray[1        ]
        // waveArray[0.5]
        // waveArray[1]
        // waveArray[0.5]
        // waveArray[1]
        // waveArray[0.5]
        // waveArray[1]


        

        // Create the second oscillator (Oscillator B)
        const oscNode2 = new AudioWorkletNode(this.ctx, 'osc-processor');
        const osc2Gain = new AudioWorkletNode(this.ctx, 'gain-processor');
        osc2Gain.parameters.get('gain').setValueAtTime(1, this.ctx.currentTime);

        oscNode2.parameters.get('frequency').setValueAtTime(220, this.ctx.currentTime);
        oscNode2.parameters.get('type').setValueAtTime(3, this.ctx.currentTime);

        // Connect Osc B -> Osc B Gain -> Filter
        oscNode2.connect(osc2Gain);
        osc2Gain.connect(filterNode);

        // Create ADSR Envelope
        const adsrNode = new AudioWorkletNode(this.ctx, 'adsr-processor');
        
        // Gate Signal (Control Source)
        this.gateNode = this.ctx.createConstantSource();
        this.gateNode.offset.value = 0;
        this.gateNode.start();
        this.gateNode.connect(adsrNode);

        // Modulate Oscillator Amplitude with ADSR output
        adsrNode.connect(oscNode.parameters.get('amplitude'));
        adsrNode.connect(oscNode2.parameters.get('amplitude'));
        
        // Modulate Oscillator Frequencies with LFO (Vibrato)
        lfoNode.connect(oscNode.parameters.get('frequency'));
        lfoNode.connect(oscNode2.parameters.get('frequency'));

        this.nodes.set('osc1', oscNode);
        this.nodes.set('osc1Gain', osc1Gain);
        this.nodes.set('osc2', oscNode2);
        this.nodes.set('osc2Gain', osc2Gain);
        this.nodes.set('adsr1', adsrNode);
        this.nodes.set('filter1', filterNode);
        this.nodes.set('distortion1', distortionNode);
        this.nodes.set('lfo1', lfoNode);
        this.setupUIBindings();
        this.startVisualizer();
    }

    setupUIBindings() {
        const osc = this.nodes.get('osc1');
        const freqInput = document.getElementById('osc-freq');
        const typeInput = document.getElementById('osc-type');
        const pwInput = document.getElementById('osc-pw');
        const pwControl = document.getElementById('pw-control');
        const masterVolInput = document.getElementById('master-vol');

        // Oscillator B Elements
        const osc2 = this.nodes.get('osc2');
        const freqInput2 = document.getElementById('osc-freq-2');
        const typeInput2 = document.getElementById('osc-type-2');
        const pwInput2 = document.getElementById('osc-pw-2');
        const pwControl2 = document.getElementById('pw-control-2');
        
        const adsr = this.nodes.get('adsr1');
        const osc1Gain = this.nodes.get('osc1Gain');
        const osc2Gain = this.nodes.get('osc2Gain');
        const mix1Input = document.getElementById('mix-osc-1');
        const mix2Input = document.getElementById('mix-osc-2');

        const filter = this.nodes.get('filter1');
        const filterFreqInput = document.getElementById('filter-freq');
        const filterQInput = document.getElementById('filter-q');

        const distortion = this.nodes.get('distortion1');
        const distTypeInput = document.getElementById('dist-type');
        const distDriveInput = document.getElementById('dist-drive');
        const distMixInput = document.getElementById('dist-mix');

        const lfo = this.nodes.get('lfo1');
        const lfoRateInput = document.getElementById('lfo-rate');
        const lfoDepthInput = document.getElementById('lfo-depth');
        const lfoTypeInput = document.getElementById('lfo-type');

        const envControls = {
            a: document.getElementById('env-a'),
            d: document.getElementById('env-d'),
            s: document.getElementById('env-s'),
            r: document.getElementById('env-r')
        };
        const gateBtn = document.getElementById('gate-btn');

        // ADSR Controls
        Object.keys(envControls).forEach(key => {
            envControls[key].addEventListener('input', (e) => {
                const val = parseFloat(e.target.value);
                const paramMap = { a: 'attack', d: 'decay', s: 'sustain', r: 'release' };
                const labelMap = { a: 's', d: 's', s: '', r: 's' };
                
                document.getElementById(`env-${key}-val`).textContent = `${val.toFixed(2)}${labelMap[key]}`;
                adsr.parameters.get(paramMap[key]).setTargetAtTime(val, this.ctx.currentTime, 0.01);
            });
        });

        // Master Volume Control
        masterVolInput.addEventListener('input', (e) => {
            const val = parseFloat(e.target.value);
            document.getElementById('master-val').textContent = val.toFixed(2);
            this.masterGain.parameters.get('gain').setTargetAtTime(val, this.ctx.currentTime, 0.02);
        });

        // Mixer Controls
        mix1Input.addEventListener('input', (e) => {
            const val = parseFloat(e.target.value);
            document.getElementById('mix-1-val').textContent = val.toFixed(2);
            osc1Gain.parameters.get('gain').setTargetAtTime(val, this.ctx.currentTime, 0.02);
        });

        mix2Input.addEventListener('input', (e) => {
            const val = parseFloat(e.target.value);
            document.getElementById('mix-2-val').textContent = val.toFixed(2);
            osc2Gain.parameters.get('gain').setTargetAtTime(val, this.ctx.currentTime, 0.02);
        });

        // Filter Controls
        filterFreqInput.addEventListener('input', (e) => {
            const val = parseFloat(e.target.value);
            document.getElementById('filter-freq-val').textContent = `${val}Hz`;
            filter.parameters.get('frequency').setTargetAtTime(val, this.ctx.currentTime, 0.02);
        });

        filterQInput.addEventListener('input', (e) => {
            const val = parseFloat(e.target.value);
            document.getElementById('filter-q-val').textContent = val.toFixed(2);
            filter.parameters.get('q').setTargetAtTime(val, this.ctx.currentTime, 0.02);
        });

        // Distortion Controls
        distTypeInput.addEventListener('change', (e) => {
            distortion.parameters.get('type').setValueAtTime(parseInt(e.target.value), this.ctx.currentTime);
        });

        distDriveInput.addEventListener('input', (e) => {
            const val = parseFloat(e.target.value);
            document.getElementById('dist-drive-val').textContent = `${val.toFixed(1)}x`;
            distortion.parameters.get('drive').setTargetAtTime(val, this.ctx.currentTime, 0.02);
        });

        distMixInput.addEventListener('input', (e) => {
            const val = parseFloat(e.target.value);
            document.getElementById('dist-mix-val').textContent = val.toFixed(2);
            distortion.parameters.get('mix').setTargetAtTime(val, this.ctx.currentTime, 0.02);
        });

        // LFO to Distortion Drive Modulation
        const lfoToDistInput = document.getElementById('lfo-to-dist');
        lfoToDistInput.addEventListener('change', (e) => {
            if (e.target.checked) {
                lfo.connect(distortion.parameters.get('drive'));
            } else {
                lfo.disconnect(distortion.parameters.get('drive'));
            }
        });

        // LFO Controls
        lfoRateInput.addEventListener('input', (e) => {
            const val = parseFloat(e.target.value);
            document.getElementById('lfo-rate-val').textContent = `${val.toFixed(1)}Hz`;
            lfo.parameters.get('rate').setTargetAtTime(val, this.ctx.currentTime, 0.02);
        });

        lfoDepthInput.addEventListener('input', (e) => {
            const val = parseFloat(e.target.value);
            document.getElementById('lfo-depth-val').textContent = val.toFixed(2);
            lfo.parameters.get('depth').setTargetAtTime(val, this.ctx.currentTime, 0.02);
        });

        lfoTypeInput.addEventListener('change', (e) => {
            const val = parseInt(e.target.value);
            lfo.parameters.get('type').setValueAtTime(val, this.ctx.currentTime);
        });

        // Auto-Gate Logic: Connect/Disconnect LFO to ADSR Gate input
        const autoGateInput = document.getElementById('lfo-auto-gate');
        autoGateInput.addEventListener('change', (e) => {
            if (e.target.checked) {
                lfo.connect(adsr);
            } else {
                lfo.disconnect(adsr);
            }
        });

        // Frequency Control
        freqInput.addEventListener('input', (e) => {
            const val = parseFloat(e.target.value);
            document.getElementById('freq-val').textContent = `${val}Hz`;
            // Use setTargetAtTime for glitch-free parameter smoothing
            osc.parameters.get('frequency').setTargetAtTime(val, this.ctx.currentTime, 0.03);
        });

        // Type Selection
        typeInput.addEventListener('change', (e) => {
            const val = parseInt(e.target.value);
            osc.parameters.get('type').setValueAtTime(val, this.ctx.currentTime);
            
            // Show PW slider only for Square wave (Type 1)
            pwControl.style.display = (val === 1) ? 'block' : 'none';
        });

        // Pulse Width Control
        pwInput.addEventListener('input', (e) => {
            const val = parseFloat(e.target.value);
            document.getElementById('pw-val').textContent = val.toFixed(2);
            osc.parameters.get('pulseWidth').setTargetAtTime(val, this.ctx.currentTime, 0.03);
        });

        // Oscillator B Frequency Control
        freqInput2.addEventListener('input', (e) => {
            const val = parseFloat(e.target.value);
            document.getElementById('freq-val-2').textContent = `${val}Hz`;
            osc2.parameters.get('frequency').setTargetAtTime(val, this.ctx.currentTime, 0.03);
        });

        // Oscillator B Type Selection
        typeInput2.addEventListener('change', (e) => {
            const val = parseInt(e.target.value);
            osc2.parameters.get('type').setValueAtTime(val, this.ctx.currentTime);
            pwControl2.style.display = (val === 1) ? 'block' : 'none';
        });

        // Oscillator B Pulse Width Control
        pwInput2.addEventListener('input', (e) => {
            const val = parseFloat(e.target.value);
            document.getElementById('pw-val-2').textContent = val.toFixed(2);
            osc2.parameters.get('pulseWidth').setTargetAtTime(val, this.ctx.currentTime, 0.03);
        });

        // Gate Logic
        const triggerGate = (active) => {
            const val = active ? 1 : 0;
            this.gateNode.offset.setTargetAtTime(val, this.ctx.currentTime, 0.002);
            gateBtn.style.background = active ? '#4CAF50' : '#444';
        };

        gateBtn.addEventListener('mousedown', () => triggerGate(true));
        gateBtn.addEventListener('mouseup', () => triggerGate(false));
        gateBtn.addEventListener('mouseleave', () => triggerGate(false));
    }

    startVisualizer() {
        const canvas = document.getElementById('viz-canvas');
        const canvasCtx = canvas.getContext('2d');
        
        const freqCanvas = document.getElementById('freq-canvas');
        const freqCtx = freqCanvas.getContext('2d');

        const bufferLength = this.analyser.frequencyBinCount;
        const timeData = new Uint8Array(bufferLength);
        const freqData = new Uint8Array(bufferLength);

        const draw = () => {
            requestAnimationFrame(draw);
            
            // 1. Draw Oscilloscope (Time Domain)
            this.analyser.getByteTimeDomainData(timeData);

            canvasCtx.fillStyle = '#000';
            canvasCtx.fillRect(0, 0, canvas.width, canvas.height);
            canvasCtx.lineWidth = 2;
            canvasCtx.strokeStyle = '#4CAF50';
            canvasCtx.beginPath();

            const sliceWidth = canvas.width / bufferLength;
            let x = 0;
            for (let i = 0; i < bufferLength; i++) {
                const v = timeData[i] / 128.0;
                const y = (v * canvas.height) / 2;
                if (i === 0) canvasCtx.moveTo(x, y);
                else canvasCtx.lineTo(x, y);
                x += sliceWidth;
            }
            canvasCtx.stroke();

            // 2. Draw Spectrum (Frequency Domain)
            this.analyser.getByteFrequencyData(freqData);
            
            freqCtx.fillStyle = '#000';
            freqCtx.fillRect(0, 0, freqCanvas.width, freqCanvas.height);
            
            const numBars = 100; // Define a set number of bars for a cleaner look
            const barWidth = freqCanvas.width / numBars;

            for (let i = 0; i < numBars; i++) {
                // Logarithmic mapping: base^((i/numBars))
                // This stretches the low-frequency bins across the canvas.
                const startBin = Math.floor(Math.pow(bufferLength, i / numBars));
                const endBin = Math.floor(Math.pow(bufferLength, (i + 1) / numBars));
                
                // Find the maximum magnitude within this frequency range
                let maxMagnitude = 0;
                for (let j = startBin; j <= endBin; j++) {
                    if (freqData[j] > maxMagnitude) maxMagnitude = freqData[j];
                }

                // Scale the bar height to the canvas (Uint8Array values are 0-255)
                const barHeight = (maxMagnitude / 255) * freqCanvas.height;
                freqCtx.fillStyle = `rgb(76, 175, 80)`; // Match synth green
                freqCtx.fillRect(i * barWidth, freqCanvas.height - barHeight, barWidth - 1, barHeight);
            }
        };
        draw();
    }

    resume() {
        if (this.ctx && this.ctx.state === 'suspended') {
            this.ctx.resume();
        }
    }
}

// Bootstrapper
const manager = new AudioManager();
const startBtn = document.getElementById('start-btn');
const uiRoot = document.getElementById('ui-root');

startBtn.addEventListener('click', async () => {
    if (!manager.ctx) {
        await manager.init();
        startBtn.classList.add('hidden');
        uiRoot.classList.remove('hidden');
    } else {
        manager.resume();
    }
});