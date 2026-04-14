class ADSRProcessor extends AudioWorkletProcessor {
    static get parameterDescriptors() {
        return [
            { name: 'attack', defaultValue: 0.1, minValue: 0.001, maxValue: 10 },
            { name: 'decay', defaultValue: 1, minValue: 0.001, maxValue: 10 },
            { name: 'sustain', defaultValue: 1, minValue: 0, maxValue: 1 },
            { name: 'release', defaultValue: 0.5, minValue: 0.001, maxValue: 10 },
            { name: 'curve', defaultValue: 1.0, minValue: 0.1, maxValue: 4.0 }
        ];
    }

    constructor() {
        super();
        this.value = 0;
        this.state = 'IDLE'; // IDLE, ATTACK, DECAY, SUSTAIN, RELEASE
        this.prevGate = 0;
    }

    process(inputs, outputs, parameters) {
        const output = outputs[0][0];
        const gateInput = inputs[0] && inputs[0][0] ? inputs[0][0] : null;
        
        const attack = parameters.attack;
        const decay = parameters.decay;
        const sustain = parameters.sustain;
        const release = parameters.release;
        const curveParam = parameters.curve;

        for (let i = 0; i < output.length; i++) {
            const gate = gateInput ? gateInput[i] : 0;

            // Trigger Logic
            if (gate > 0 && this.prevGate <= 0) {
                this.state = 'ATTACK';
            } else if (gate <= 0 && this.prevGate > 0) {
                this.state = 'RELEASE';
            }
            this.prevGate = gate;

            // Envelope State Machine
            const a = attack.length > 1 ? attack[i] : attack[0];
            const d = decay.length > 1 ? decay[i] : decay[0];
            const s = sustain.length > 1 ? sustain[i] : sustain[0];
            const r = release.length > 1 ? release[i] : release[0];
            const curve = curveParam.length > 1 ? curveParam[i] : curveParam[0];

            switch (this.state) {
                case 'ATTACK':
                    this.value += 1 / (a * sampleRate);
                    if (this.value >= 1) {
                        this.value = 1;
                        this.state = 'DECAY';
                    }
                    break;

                case 'DECAY':
                    this.value -= (1 - s) / (d * sampleRate);
                    if (this.value <= s) {
                        this.value = s;
                        this.state = 'SUSTAIN';
                    }
                    break;

                case 'SUSTAIN':
                    this.value = s;
                    break;

                case 'RELEASE':
                    this.value -= s / (r * sampleRate);
                    if (this.value <= 0) {
                        this.value = 0;
                        this.state = 'IDLE';
                    }
                    break;
                
                default:
                    this.value = 0;
            }

            // Apply curvature for a more "musical" or "analog" feel
            output[i] = Math.pow(Math.max(0, this.value), curve);
        }

        return true;
    }
}

registerProcessor('adsr-processor', ADSRProcessor);