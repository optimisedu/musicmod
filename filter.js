class FilterProcessor extends AudioWorkletProcessor {
    static get parameterDescriptors() {
        return [
            { name: 'frequency', defaultValue: 2000, minValue: 20, maxValue: 20000, automationRate: 'a-rate' },
            { name: 'q', defaultValue: 0.707, minValue: 0.1, maxValue: 20, automationRate: 'a-rate' }
        ];
    }

    constructor() {
        super();
        // Filter state registers per channel (stereo support)
        this.states = [{ x1: 1, x2: -1, y1: 1, y2: -1 }, { x1: 0, x2: 0, y1: 0, y2: 0 }];
    }

    process(inputs, outputs, parameters) {
        const input = inputs[0];
        const output = outputs[0];
        if (!input || !input[0]) return true;

        const freqs = parameters.frequency;
        const qs = parameters.q;
        const numFrames = input[0].length;
        const numChannels = input.length;

        for (let i = 0; i < numFrames; i++) {
            const f0 = freqs.length > 1 ? freqs[i] : freqs[0];
            const q = qs.length > 1 ? qs[i] : qs[0];

            // Calculate Biquad coefficients (LPF)
            const w0 = 2 * Math.PI * f0 / sampleRate;
            const alpha = Math.sin(w0) / (2 * q);
            const cosW0 = Math.cos(w0);

            const b0 = (1 - cosW0) / 2;
            const b1 = 1 - cosW0;
            const b2 = (1 - cosW0) / 2;
            const a0 = 1 + alpha;
            const a1 = -2 * cosW0;
            const a2 = 1 - alpha;

            for (let ch = 0; ch < numChannels; ch++) {
                const s = this.states[ch];
                const x = input[ch][i];
                
                // Difference equation
                const y = (b0 / a0) * x + (b1 / a0) * s.x1 + (b2 / a0) * s.x2 
                         - (a1 / a0) * s.y1 - (a2 / a0) * s.y2;
                
                output[ch][i] = y;

                // Update state
                s.x2 = s.x1;
                s.x1 = x;
                s.y2 = s.y1;
                s.y1 = y;
            }
        }

        return true;
    }
}

registerProcessor('filter-processor', FilterProcessor);