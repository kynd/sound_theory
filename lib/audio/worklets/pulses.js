// Two trains of short clicks, `counts[0]` and `counts[1]` to a cycle, at `rate` cycles a second
// (see PulsePair). Each click rings a small resonator, so it sounds like a tap on wood when it
// comes alone; when the clicks come fast enough, each train is heard as a tone.
registerProcessor('pulses', class extends AudioWorkletProcessor {
    constructor() {
        super();
        this.rate = this.goal = 0.5;
        this.counts = [3, 2];
        this.on = false;
        this.level = 0;
        this.cycle = 0;
        this.tick = 0;
        this.taps = [[1500, 0.009], [760, 0.014]].map(([f, seconds]) => {
            const r = Math.exp(-1 / (seconds * sampleRate));
            return { b: 2 * r * Math.cos(2 * Math.PI * f / sampleRate), c: -r * r, seconds, gain: Math.sin(2 * Math.PI * f / sampleRate), y1: 0, y2: 0, next: 0 };
        });
        this.port.onmessage = ({ data }) => {
            if (data.on && !this.on) { this.cycle = 0; this.taps.forEach(t => { t.next = 0; }); this.level = 1; }
            if (data.rate !== undefined) { this.goal = data.rate; if (!this.on) this.rate = this.goal; }
            for (const key of ['counts', 'on']) if (key in data) this[key] = data[key];
        };
    }

    process(inputs, [[out]]) {
        this.rate *= (this.goal / this.rate) ** 0.12;
        const step = this.rate / sampleRate;
        for (let i = 0; i < out.length; i++) {
            const before = this.cycle;
            this.cycle += step;
            this.level += ((this.on ? 1 : 0) - this.level) * 0.0015;
            let y = 0;
            this.taps.forEach((tap, k) => {
                const n = this.counts[k];
                // A click falls between two samples, and is shared between them.
                const at = Math.ceil(before * n - 1e-9) / n;
                let x = tap.next;
                tap.next = 0;
                if (at < this.cycle && this.on) { const late = (at - before) / step; x += 1 - late; tap.next = late; }
                const now = x * tap.gain + tap.b * tap.y1 + tap.c * tap.y2;
                tap.y2 = tap.y1;
                tap.y1 = now;
                // Clicks that overlap add up, so they are turned down as they crowd.
                y += now / Math.sqrt(1 + 6 * this.rate * n * tap.seconds);
            });
            out[i] = 0.55 * y * this.level;
        }
        if (this.cycle >= 1e4) this.cycle -= 1e4;
        if (this.tick++ % 6 === 0) this.port.postMessage({ cycle: this.cycle, rate: this.rate });
        return true;
    }
});
