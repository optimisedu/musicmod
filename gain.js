class GainProcessor extends AudioWorkletProcessor {
    static get parameterDescriptors() {
        return [
            {
                name: 'gain',
                defaultValue: 1,
                minValue: 0,
                maxValue: 1,
                automationRate: 'a-rate'
            }
        ];
    }

    process(inputs, outputs, parameters) {
        const input = inputs[0];
        const output = outputs[0];
        const gainValues = parameters.gain;

        // If no input is connected, we don't need to process anything
        if (!input || input.length === 0) return true;

        for (let channel = 0; channel < input.length; ++channel) {
            const inputChannel = input[channel];
            const outputChannel = output[channel];

            for (let i = 0; i < inputChannel.length; ++i) {
                const g = gainValues.length > 1 ? gainValues[i] : gainValues[0];
                outputChannel[i] = inputChannel[i] * g;
            }
        }

        return true;
    }
}

registerProcessor('gain-processor', GainProcessor);