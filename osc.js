class Osc extends AudioWorkletProcessor {
    constructor() {
        super();
        // Initialize phase for sine wave generation.
        // This value will be updated in the process method.
        this.phase = 0;
    }

    // Define custom AudioParams for frequency and amplitude.
    // These can be controlled from the main thread.
    static get parameterDescriptors() {
        return [
            {
                name: 'frequency',
                defaultValue: 440, // Mid A
                minValue: 0,
                maxValue: 20000, 
                automationRate: 'a-rate' 
            },
            {
                name: 'amplitude',
                defaultValue: 0.5, // Default amplitude to avoid clipping
                minValue: 0,
                maxValue: 1, // Max amplitude
                automationRate: 'a-rate' // Can be automated per-sample
            },
            {
                name: 'type',
                defaultValue: 0, // 0: Sine, 1: Square, 2: Sawtooth, 3: Triangle
                minValue: 0,
                maxValue: 3,
                automationRate: 'k-rate'
            },
            {
                name: 'pulseWidth',
                defaultValue: 0.5,
                minValue: 0,
                maxValue: 1,
                automationRate: 'a-rate'
            }
        ];
    }

    // The core audio processing method.
    process(inputs, outputs, parameters) {
        const output = outputs[0]; // Get the first output channel group
        if (!output.length) return true;

        const freqValues = parameters.frequency;
        const ampValues = parameters.amplitude;
        const typeValues = parameters.type;
        const pwValues = parameters.pulseWidth;

        const numFrames = output[0].length;
        const numChannels = output.length;

        for (let i = 0; i < numFrames; ++i) {
            const f = freqValues.length > 1 ? freqValues[i] : freqValues[0];
            const a = ampValues.length > 1 ? ampValues[i] : ampValues[0];
            const type = typeValues.length > 1 ? typeValues[i] : typeValues[0];
            const pw = pwValues.length > 1 ? pwValues[i] : pwValues[0];

            let sample = 0;

            // Waveform Generation
            switch (Math.round(type)) {
                case 0: // Sine
                    sample = Math.sin(this.phase);
                    break;
                case 1: // Square
                    sample = this.phase < (pw * 2 * Math.PI) ? 1 : -1;
                    break;
                case 2: // Sawtooth (Descending)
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

            const finalSample = sample * a;

            // Apply the same sample to all output channels
            for (let channel = 0; channel < numChannels; ++channel) {
                output[channel][i] = finalSample;
            }

            // Update phase
            this.phase += (2 * Math.PI * f) / sampleRate;
            if (this.phase >= 2 * Math.PI) {
                this.phase -= 2 * Math.PI;
            }
        }
        return true;
    }
}

registerProcessor('osc-processor', Osc); 