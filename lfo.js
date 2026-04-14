class LFOProcessor extends AudioWorkletProcessor {
    static get parameterDescriptors() {
        return [
            { name: 'rate', defaultValue: 5, minValue: 0.1, maxValue: 50, automationRate: 'k-rate' },
            { name: 'depth', defaultValue: 1, minValue: 0, maxValue: 20, automationRate: 'k-rate' },
            { name: 'type', defaultValue: 0, minValue: 0, maxValue: 3, automationRate: 'k-rate' }
        ];
    }

    constructor() {
        super();
        this.phase = 0;
    }

    process(inputs, outputs, parameters) {
        const output = outputs[0][0];
        const rate = parameters.rate[0];
        const depth = parameters.depth[0];
        const type = Math.round(parameters.type[0]);

        for (let i = 0; i < output.length; i++) {
            let sample = 0;
            
            switch (type) {
                case 0: // Sine
                    sample = Math.sin(this.phase);
                    break;
                case 1: // Square
                    sample = this.phase < Math.PI ? 1 : -1;
                    break;
                case 2: // Sawtooth
                    sample = 1 - (this.phase / Math.PI);
                    break;
                case 3: // Triangle
                    sample = this.phase < Math.PI 
                        ? -1 + (2 / Math.PI) * this.phase 
                        : 3 - (2 / Math.PI) * this.phase;
                    break;
                default:
                    sample = Math.sin(this.phase);
            }

            output[i] = sample * depth;

            // Update phase
            this.phase += (2 * Math.PI * rate) / sampleRate;
            if (this.phase >= 2 * Math.PI) {
                this.phase -= 2 * Math.PI;
            }
        }

        return true;
    }
}

registerProcessor('lfo-processor', LFOProcessor);