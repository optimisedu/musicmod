class DistortionProcessor extends AudioWorkletProcessor {
    static get parameterDescriptors() {
        return [
            { name: 'drive', defaultValue: 1, minValue: 1, maxValue: 50, automationRate: 'a-rate' },
            { name: 'type', defaultValue: 1, minValue: 0, maxValue: 2, automationRate: 'k-rate' },
            { name: 'mix', defaultValue: 0.5, minValue: 0, maxValue: 1, automationRate: 'a-rate' }
        ];
    }

    process(inputs, outputs, parameters) {
        const input = inputs[0];
        const output = outputs[0];
        if (!input || !input[0]) return true;

        const drive = parameters.drive;
        const type = Math.round(parameters.type[0]);
        const mix = parameters.mix;

        const numChannels = input.length;
        const numFrames = input[0].length;

        for (let ch = 0; ch < numChannels; ch++) {
            for (let i = 0; i < numFrames; i++) {
                const x = input[ch][i];
                const d = drive.length > 1 ? drive[i] : drive[0];
                const m = mix.length > 1 ? mix[i] : mix[0];
                
                let wet = x * d;

                switch (type) {
                    case 0: // Hard Clip
                        wet = Math.max(-1, Math.min(1, wet));
                        break;
                    case 1: // Soft Clip (Tanh)
                        wet = Math.tanh(wet);
                        break;
                    case 2: // Wavefold
                        wet = Math.sin(wet);
                        break;
                    default:
                        wet = Math.tanh(wet);
                }

                // Linear mix between dry and wet
                output[ch][i] = (x * (1 - m)) + (wet * m);
            }
        }
        return true;
    }
}

registerProcessor('distortion-processor', DistortionProcessor);