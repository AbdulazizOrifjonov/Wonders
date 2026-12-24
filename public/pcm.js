// Hands the sound of the microphone to the page, about 25 times a second.
registerProcessor("wonders-pcm", class extends AudioWorkletProcessor {
  constructor() { super(); this.size = Math.round(sampleRate / 25); this.box = new Float32Array(this.size); this.at = 0; }
  process(inputs) {
    const x = inputs[0]?.[0]; if (!x) return true;
    for (let i = 0; i < x.length; i++) { this.box[this.at++] = x[i]; if (this.at === this.size) { this.port.postMessage(this.box, [this.box.buffer]); this.box = new Float32Array(this.size); this.at = 0; } }
    return true;
  }
});
