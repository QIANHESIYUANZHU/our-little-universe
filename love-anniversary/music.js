(() => {
  const AudioContextClass = window.AudioContext || window.webkitAudioContext;
  const BPM = 84;
  const BEAT = 60 / BPM;
  const STEP = BEAT / 2;
  const STEPS_PER_BAR = 8;
  const BAR_COUNT = 32;
  const TOTAL_STEPS = BAR_COUNT * STEPS_PER_BAR;
  const MUSIC_LEVEL = 0.72;

  const chords = [
    [53, 60, 64, 69],
    [50, 57, 60, 65],
    [46, 53, 57, 62, 65],
    [48, 55, 60, 64, 69],
    [53, 60, 64, 69],
    [45, 52, 55, 60, 64],
    [46, 53, 57, 62, 65],
    [48, 55, 60, 64, 67],
    [50, 57, 60, 65],
    [46, 53, 57, 62, 65],
    [53, 60, 64, 69],
    [48, 55, 60, 64, 69],
    [50, 57, 60, 65],
    [46, 53, 57, 62, 65],
    [43, 50, 55, 58, 62],
    [48, 55, 58, 62, 65]
  ];

  const melodyA = [
    [72, null, 76, null, 77, null, 76, null],
    [74, null, 72, null, 69, null, null, null],
    [74, null, 77, null, 72, null, 70, null],
    [67, null, 72, null, 76, null, null, null],
    [72, null, 77, 76, 72, null, 69, null],
    [69, null, 72, null, 76, null, 72, null],
    [70, null, 74, null, 77, null, 74, null],
    [67, null, 72, null, 76, null, 79, null],
    [77, null, 74, null, 72, null, 69, null],
    [74, null, 70, null, 69, null, 72, null],
    [72, null, 69, null, 65, null, 69, null],
    [72, null, 76, null, 79, null, 76, null],
    [74, null, 77, null, 76, null, 72, null],
    [70, null, 74, null, 69, null, 72, null],
    [67, null, 70, null, 74, null, 70, null],
    [76, null, 72, null, 67, null, null, null]
  ];

  const melodyB = [
    [72, null, 76, null, 81, null, 79, null],
    [77, null, 74, 72, 69, null, 74, null],
    [74, null, 72, null, 70, null, 77, null],
    [79, null, 76, null, 72, null, 74, null],
    [77, null, 76, null, 72, null, 69, 72],
    [72, null, 76, null, 79, null, 76, 72],
    [74, null, 77, null, 74, 72, 70, null],
    [72, null, 76, 79, null, 76, 72, null],
    [74, 72, 69, null, 74, null, 77, null],
    [77, null, 74, null, 70, null, 74, 72],
    [69, null, 72, null, 77, null, 76, 72],
    [76, null, 79, null, 76, null, 72, null],
    [77, null, 76, null, 74, null, 72, null],
    [70, null, 69, null, 74, null, 77, null],
    [74, null, 70, null, 67, null, 70, 74],
    [72, null, 76, null, 79, 76, 72, null]
  ];

  const pluckPatterns = [
    [0, 1, 2, 3, null, 2, 1, 2],
    [0, 2, 1, 3, 2, null, 3, 1],
    [0, 1, 3, 2, 1, 2, null, 3],
    [0, 2, 3, 1, null, 3, 1, 2]
  ];

  function midiToFrequency(note) {
    return 440 * (2 ** ((note - 69) / 12));
  }

  function createReverb(context) {
    const duration = 2.6;
    const length = Math.floor(context.sampleRate * duration);
    const impulse = context.createBuffer(2, length, context.sampleRate);
    let seed = 1977;

    for (let channel = 0; channel < impulse.numberOfChannels; channel += 1) {
      const data = impulse.getChannelData(channel);
      for (let index = 0; index < length; index += 1) {
        seed = (seed * 16807) % 2147483647;
        const noise = (seed / 2147483647) * 2 - 1;
        const decay = (1 - index / length) ** 2.8;
        data[index] = noise * decay * (index < 180 ? index / 180 : 1);
      }
    }

    return impulse;
  }

  class MoonMusicEngine {
    constructor(onStateChange) {
      this.onStateChange = onStateChange;
      this.context = null;
      this.musicGain = null;
      this.compressor = null;
      this.timer = null;
      this.pauseTimer = null;
      this.step = 0;
      this.nextStepTime = 0;
      this.userEnabled = true;
      this.ducked = false;
      this.hidden = document.hidden;
      this.failureReason = '';

      document.addEventListener('visibilitychange', () => this.handleVisibility());
    }

    get supported() {
      return Boolean(AudioContextClass);
    }

    getState() {
      const running = Boolean(this.context && this.context.state === 'running');
      return {
        supported: this.supported,
        enabled: this.userEnabled,
        playing: running && this.timer !== null,
        ducked: this.ducked,
        awaitingActivation: this.supported && this.userEnabled && !running && !this.hidden,
        reason: this.failureReason
      };
    }

    notify() {
      this.onStateChange?.(this.getState());
    }

    ensureGraph() {
      if (this.context) return;

      let context;
      try {
        context = new AudioContextClass({ latencyHint: 'playback' });
      } catch {
        context = new AudioContextClass();
      }
      const musicGain = context.createGain();
      const dry = context.createGain();
      const reverb = context.createConvolver();
      const wet = context.createGain();
      const compressor = context.createDynamicsCompressor();

      musicGain.gain.value = 0;
      dry.gain.value = 0.9;
      wet.gain.value = 0.24;
      compressor.threshold.value = -18;
      compressor.knee.value = 18;
      compressor.ratio.value = 2.4;
      compressor.attack.value = 0.012;
      compressor.release.value = 0.3;

      reverb.buffer = createReverb(context);
      musicGain.connect(dry);
      dry.connect(compressor);
      musicGain.connect(reverb);
      reverb.connect(wet);
      wet.connect(compressor);
      compressor.connect(context.destination);

      this.context = context;
      this.musicGain = musicGain;
      this.compressor = compressor;
      context.onstatechange = () => {
        if (context.state === 'running' && this.userEnabled && !this.hidden && this.timer === null) {
          this.beginScheduler();
        }
        this.notify();
      };
    }

    fadeTo(level, seconds = 0.18) {
      if (!this.context || !this.musicGain) return;
      const now = this.context.currentTime;
      const gain = this.musicGain.gain;
      gain.cancelScheduledValues(now);
      gain.setTargetAtTime(level, now, seconds);
    }

    beginScheduler() {
      if (!this.context || this.context.state !== 'running' || this.hidden || this.timer !== null) return;

      const now = this.context.currentTime;
      if (this.nextStepTime < now) this.nextStepTime = now + 0.07;
      this.fadeTo(this.ducked ? 0.0001 : MUSIC_LEVEL);
      this.schedule();
      this.timer = window.setInterval(() => this.schedule(), 80);
      this.notify();
    }

    stopScheduler() {
      if (this.timer !== null) {
        window.clearInterval(this.timer);
        this.timer = null;
      }
    }

    schedule() {
      if (!this.context || this.context.state !== 'running') return;
      const horizon = this.context.currentTime + 0.24;

      while (this.nextStepTime < horizon) {
        this.scheduleStep(this.step, this.nextStepTime);
        this.step = (this.step + 1) % TOTAL_STEPS;
        this.nextStepTime += STEP;
      }
    }

    async attemptStart() {
      if (!this.supported) {
        this.failureReason = 'unsupported';
        this.notify();
        return false;
      }
      if (!this.userEnabled || this.hidden) {
        this.notify();
        return false;
      }

      try {
        this.ensureGraph();
      } catch {
        this.failureReason = 'unavailable';
        this.notify();
        return false;
      }

      if (this.pauseTimer !== null) {
        window.clearTimeout(this.pauseTimer);
        this.pauseTimer = null;
      }
      this.failureReason = '';

      if (this.context.state === 'running') {
        this.beginScheduler();
        return true;
      }

      try {
        const resumeResult = this.context.resume();
        await resumeResult;
      } catch {
        this.failureReason = 'blocked';
        this.notify();
        return false;
      }

      if (this.context.state !== 'running') {
        this.failureReason = 'blocked';
        this.notify();
        return false;
      }

      this.beginScheduler();
      return true;
    }

    enable() {
      this.userEnabled = true;
      this.ducked = false;
      return this.attemptStart();
    }

    disable() {
      this.userEnabled = false;
      this.ducked = false;
      this.fadeTo(0.0001, 0.08);
      this.notify();

      if (this.pauseTimer !== null) window.clearTimeout(this.pauseTimer);
      this.pauseTimer = window.setTimeout(async () => {
        this.pauseTimer = null;
        if (this.userEnabled || this.hidden || !this.context || this.context.state !== 'running') return;
        this.stopScheduler();
        try {
          await this.context.suspend();
        } catch {
          this.failureReason = 'unavailable';
        }
        this.notify();
      }, 320);
    }

    setDucked(shouldDuck) {
      if (this.ducked === shouldDuck) return;
      this.ducked = shouldDuck;

      if (!this.userEnabled || this.hidden || !this.context) {
        this.notify();
        return;
      }

      this.fadeTo(shouldDuck ? 0.0001 : MUSIC_LEVEL, shouldDuck ? 0.07 : 0.16);
      if (!shouldDuck && this.context.state !== 'running') {
        this.attemptStart();
        return;
      }
      this.notify();
    }

    handleVisibility() {
      this.hidden = document.hidden;
      if (this.hidden) {
        this.stopScheduler();
        if (this.context?.state === 'running') this.context.suspend().catch(() => {});
        this.notify();
        return;
      }

      if (this.userEnabled && !this.ducked) this.attemptStart();
      else this.notify();
    }

    scheduleStep(index, time) {
      const stepInBar = index % STEPS_PER_BAR;
      const bar = Math.floor(index / STEPS_PER_BAR);
      const chordIndex = bar % 16;
      const chord = chords[chordIndex];
      const cycle = Math.floor(bar / 16) % 2;
      const melody = cycle === 0 ? melodyA : melodyB;

      if (stepInBar === 0) {
        this.schedulePad(chord, time, BEAT * 4);
      }
      if (stepInBar === 0 || stepInBar === 4) {
        this.scheduleBass(chord[0], time, stepInBar === 0 ? 1 : 0.72);
      }

      const pluckPattern = pluckPatterns[(bar + cycle) % pluckPatterns.length];
      const pluckIndex = pluckPattern[stepInBar];
      if (pluckIndex !== null) {
        const note = chord[pluckIndex % chord.length] + 12;
        const emphasis = stepInBar === 0 ? 1 : 0.78;
        this.schedulePluck(note, time, emphasis, stepInBar % 2 === 0 ? -0.16 : 0.16);
      }

      const melodyNote = melody[chordIndex][stepInBar];
      if (melodyNote !== null) {
        const pan = ((melodyNote - 69) / 12) * 0.14;
        this.scheduleBell(melodyNote, time, stepInBar === 0 ? 1 : 0.82, Math.max(-0.28, Math.min(0.28, pan)));
      }
    }

    schedulePad(notes, time, beatDuration) {
      const context = this.context;
      const output = this.musicGain;
      const filter = context.createBiquadFilter();
      const attackEnd = time + 0.62;
      const releaseStart = time + beatDuration - 0.35;
      const end = time + beatDuration + 0.5;

      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(760, time);
      filter.Q.value = 0.35;
      filter.connect(output);

      notes.forEach((note, noteIndex) => {
        const frequency = midiToFrequency(note);
        const voiceGain = context.createGain();
        const triangle = context.createOscillator();
        const sine = context.createOscillator();
        const triangleGain = context.createGain();
        const sineGain = context.createGain();

        triangle.type = 'triangle';
        triangle.frequency.value = frequency;
        triangle.detune.value = noteIndex % 2 === 0 ? -3 : 3;
        sine.type = 'sine';
        sine.frequency.value = frequency;
        triangleGain.gain.value = 0.0085;
        sineGain.gain.value = 0.0045;
        voiceGain.gain.setValueAtTime(0.0001, time);
        voiceGain.gain.linearRampToValueAtTime(1, attackEnd);
        voiceGain.gain.setValueAtTime(1, releaseStart);
        voiceGain.gain.exponentialRampToValueAtTime(0.0001, end);

        triangle.connect(triangleGain);
        sine.connect(sineGain);
        triangleGain.connect(voiceGain);
        sineGain.connect(voiceGain);
        voiceGain.connect(filter);

        triangle.start(time);
        sine.start(time);
        triangle.stop(end + 0.05);
        sine.stop(end + 0.05);
        if (noteIndex === notes.length - 1) {
          sine.addEventListener('ended', () => filter.disconnect(), { once: true });
        }
      });
    }

    scheduleBass(note, time, emphasis) {
      const context = this.context;
      const frequency = midiToFrequency(note >= 50 ? note - 12 : note);
      const oscillator = context.createOscillator();
      const filter = context.createBiquadFilter();
      const gain = context.createGain();
      const end = time + BEAT * 1.55;

      oscillator.type = 'sine';
      oscillator.frequency.setValueAtTime(frequency, time);
      filter.type = 'lowpass';
      filter.frequency.value = 430;
      gain.gain.setValueAtTime(0.0001, time);
      gain.gain.linearRampToValueAtTime(0.05 * emphasis, time + 0.035);
      gain.gain.exponentialRampToValueAtTime(0.0001, end);

      oscillator.connect(filter);
      filter.connect(gain);
      gain.connect(this.musicGain);
      oscillator.start(time);
      oscillator.stop(end + 0.05);
      oscillator.addEventListener('ended', () => {
        filter.disconnect();
        gain.disconnect();
      }, { once: true });
    }

    schedulePluck(note, time, emphasis, panValue) {
      const context = this.context;
      const frequency = midiToFrequency(note);
      const output = context.createGain();
      const filter = context.createBiquadFilter();
      const panner = typeof context.createStereoPanner === 'function' ? context.createStereoPanner() : null;
      const partials = [
        { type: 'triangle', ratio: 1, level: 0.025, decay: 0.56 },
        { type: 'sine', ratio: 1, level: 0.009, decay: 0.42 },
        { type: 'sine', ratio: 2, level: 0.0045, decay: 0.26 }
      ];

      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(1800, time);
      filter.frequency.exponentialRampToValueAtTime(900, time + 0.5);
      filter.Q.value = 0.3;
      if (panner) {
        panner.pan.value = panValue;
        filter.connect(panner);
        panner.connect(output);
      } else {
        filter.connect(output);
      }
      output.connect(this.musicGain);

      partials.forEach((partial, partialIndex) => {
        const oscillator = context.createOscillator();
        const gain = context.createGain();
        const end = time + partial.decay;

        oscillator.type = partial.type;
        oscillator.frequency.setValueAtTime(frequency * partial.ratio, time);
        gain.gain.setValueAtTime(0.0001, time);
        gain.gain.linearRampToValueAtTime(partial.level * emphasis, time + 0.012);
        gain.gain.exponentialRampToValueAtTime(0.0001, end);
        oscillator.connect(gain);
        gain.connect(filter);
        oscillator.start(time);
        oscillator.stop(end + 0.04);
        if (partialIndex === partials.length - 1) {
          oscillator.addEventListener('ended', () => {
            filter.disconnect();
            panner?.disconnect();
            output.disconnect();
          }, { once: true });
        }
      });
    }

    scheduleBell(note, time, emphasis, panValue) {
      const context = this.context;
      const frequency = midiToFrequency(note);
      const output = context.createGain();
      const panner = typeof context.createStereoPanner === 'function' ? context.createStereoPanner() : null;
      const partials = [
        { type: 'sine', ratio: 1, level: 0.026, decay: 1.55 },
        { type: 'sine', ratio: 2.01, level: 0.006, decay: 0.82 },
        { type: 'triangle', ratio: 3.02, level: 0.0024, decay: 0.48 }
      ];

      if (panner) {
        panner.pan.value = panValue;
        output.connect(panner);
        panner.connect(this.musicGain);
      } else {
        output.connect(this.musicGain);
      }

      partials.forEach((partial, partialIndex) => {
        const oscillator = context.createOscillator();
        const gain = context.createGain();
        const end = time + partial.decay;

        oscillator.type = partial.type;
        oscillator.frequency.setValueAtTime(frequency * partial.ratio, time);
        gain.gain.setValueAtTime(0.0001, time);
        gain.gain.linearRampToValueAtTime(partial.level * emphasis, time + 0.008);
        gain.gain.exponentialRampToValueAtTime(0.0001, end);
        oscillator.connect(gain);
        gain.connect(output);
        oscillator.start(time);
        oscillator.stop(end + 0.05);
        if (partialIndex === partials.length - 1) {
          oscillator.addEventListener('ended', () => {
            output.disconnect();
            panner?.disconnect();
          }, { once: true });
        }
      });
    }
  }

  window.MoonMusicEngine = MoonMusicEngine;
})();
