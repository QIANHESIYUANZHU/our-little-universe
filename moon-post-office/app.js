(() => {
  const root = document.documentElement;
  const giftWorld = document.getElementById('gift-world');
  const gate = document.getElementById('gate');
  const gateForm = document.getElementById('gate-form');
  const gateInput = document.getElementById('gate-input');
  const gateCode = document.getElementById('gate-code');
  const gateSubmit = document.getElementById('gate-submit');
  const gateMessage = document.getElementById('gate-message');
  const gateDigits = [...document.querySelectorAll('#gate-digits i')];
  const chapters = [...document.querySelectorAll('.chapter')];
  const navDots = [...document.querySelectorAll('.nav-dot')];
  const progressFill = document.getElementById('progress-fill');
  const navLabel = document.getElementById('nav-label');
  const toast = document.getElementById('toast');
  const labels = ['邮局', '故事', '心动', '星球', '给你的信', '以后'];
  let toastTimer;

  function showToast(message) {
    if (!toast) return;
    toast.textContent = message;
    toast.classList.add('show');
    window.clearTimeout(toastTimer);
    toastTimer = window.setTimeout(() => toast.classList.remove('show'), 3400);
  }

  function goToChapter(id) {
    const target = document.getElementById(id);
    if (target) target.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  document.querySelectorAll('[data-next]').forEach((button) => {
    button.addEventListener('click', () => goToChapter(button.dataset.next));
  });
  navDots.forEach((button) => {
    button.addEventListener('click', () => goToChapter(button.dataset.target));
  });

  const openEnvelope = document.getElementById('open-envelope');
  const welcomeNote = document.getElementById('welcome-note');
  openEnvelope?.addEventListener('click', () => {
    const isOpen = openEnvelope.getAttribute('aria-expanded') === 'true';
    openEnvelope.setAttribute('aria-expanded', String(!isOpen));
    welcomeNote.hidden = isOpen;
    openEnvelope.querySelector('.envelope-label').textContent = isOpen ? '拆开这封信' : '信已经打开啦';
    openEnvelope.querySelector('.envelope-hint').textContent = isOpen ? '轻轻点一下，有惊喜' : '这封信只写给你';
    if (!isOpen) showToast('有一份小小的心意，已经送达宝宝 ♡');
  });

  const starButtons = [...document.querySelectorAll('.wish-star')];
  const wishMessage = document.getElementById('wish-message');
  starButtons.forEach((button) => {
    button.addEventListener('click', () => {
      button.classList.add('found');
      button.setAttribute('aria-pressed', 'true');
      wishMessage.textContent = button.dataset.message;
      const found = starButtons.filter((item) => item.classList.contains('found')).length;
      if (found === starButtons.length) showToast('五颗星星都被宝宝点亮啦！');
    });
  });

  const hugButton = document.getElementById('hug-button');
  const hugResult = document.getElementById('hug-result');
  hugButton?.addEventListener('click', () => {
    hugResult.hidden = false;
    showToast('星星小王子的抱抱已经抵达 ♡');
  });

  const finalButton = document.getElementById('final-button');
  const finalReveal = document.getElementById('final-reveal');
  finalButton?.addEventListener('click', () => {
    finalReveal.hidden = false;
    finalButton.textContent = '这颗星星属于我们 ♡';
    finalButton.disabled = true;
    showToast('愿我们的故事，一直有下一页。');
  });

  const observer = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (!entry.isIntersecting) return;
      const index = Number(entry.target.dataset.chapter || 0);
      navDots.forEach((dot, i) => {
        dot.classList.toggle('active', i === index);
        if (i === index) dot.setAttribute('aria-current', 'step');
        else dot.removeAttribute('aria-current');
      });
      navLabel.textContent = labels[index] || '故事';
      progressFill.style.width = `${(index / Math.max(1, chapters.length - 1)) * 100}%`;
    });
  }, { threshold: 0.45 });
  chapters.forEach((chapter) => observer.observe(chapter));

  // Access gate. The PIN is a front-end invitation, not encryption or server authentication.
  const PASSCODE = '1122';
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  let unlocking = false;

  function renderGate() {
    const digits = gateInput.value;
    gateDigits.forEach((slot, i) => {
      slot.classList.toggle('is-filled', i < digits.length);
      if (i < digits.length) slot.dataset.digit = digits[i];
      else delete slot.dataset.digit;
    });
    gateSubmit.disabled = unlocking || digits.length !== 4;
  }

  function clearGateError() {
    gateCode.classList.remove('is-error', 'is-revealed');
    gateMessage.classList.remove('is-error');
    gateInput.removeAttribute('aria-invalid');
    if (!unlocking) gateMessage.textContent = '请输入四位数字';
  }

  function rejectGate() {
    unlocking = false;
    gateCode.classList.remove('is-revealed');
    gateCode.classList.remove('is-error');
    void gateCode.offsetWidth;
    gateInput.value = '';
    gateInput.setAttribute('aria-invalid', 'true');
    gateCode.classList.add('is-error');
    gateMessage.textContent = '日期不对，再想一想我们在一起的那一天。';
    gateMessage.classList.add('is-error');
    gateInput.disabled = false;
    renderGate();
    gateInput.focus({ preventScroll: true });
  }

  gateInput.addEventListener('input', () => {
    if (unlocking) return;
    const digits = gateInput.value.replace(/\D/g, '').slice(0, 4);
    if (gateInput.value !== digits) gateInput.value = digits;
    clearGateError();
    if (digits.length === 4) {
      gateCode.classList.add('is-revealed');
      unlocking = true;
      if (digits === PASSCODE) unlockGift();
      else rejectGate();
      return;
    }
    renderGate();
  });

  gateForm.addEventListener('submit', (event) => {
    event.preventDefault();
    if (unlocking) return;
    const digits = gateInput.value;
    if (digits.length !== 4) {
      gateInput.focus({ preventScroll: true });
      gateMessage.textContent = '还差一点，要输入四位数字哦。';
      return;
    }
    unlocking = true;
    if (digits === PASSCODE) unlockGift();
    else rejectGate();
  });

  gateCode.addEventListener('mouseup', (event) => {
    if (event.target === gateInput) return;
    event.preventDefault();
    gateInput.focus({ preventScroll: true });
  });

  function unlockGift() {
    unlocking = true;
    gateInput.disabled = true;
    gateSubmit.disabled = true;
    gateInput.removeAttribute('aria-invalid');
    gateMessage.classList.remove('is-error');
    gateMessage.classList.add('is-success');
    gateMessage.textContent = '就是这一天。正在为你拆开这封信…';
    renderGate();

    window.scrollTo(0, 0);
    root.classList.remove('is-locked');
    giftWorld.inert = false;
    giftWorld.removeAttribute('aria-hidden');
    giftWorld.removeAttribute('inert');
    gate.classList.add('is-leaving');
    musicDesired = true;
    if (musicFailed) musicToggle.hidden = false;
    startMusic();
    loadVoice();

    const finish = () => {
      gate.hidden = true;
      gate.classList.remove('is-leaving');
      gateInput.disabled = false;
      document.getElementById('open-envelope')?.focus({ preventScroll: true });
    };
    if (reducedMotion.matches) finish();
    else window.setTimeout(finish, 520);
  }

  window.scrollTo(0, 0);
  renderGate();
  window.setTimeout(() => {
    if (!gate.hidden) gateInput.focus({ preventScroll: true });
  }, 250);

  // Original music box loop, synthesized by tools/compose.py. The WAV keeps its sparkle in every browser.
  const musicToggle = document.getElementById('sound-toggle');
  const MUSIC_SRC = 'assets/audio/moon-post.wav';
  const MUSIC_VOLUME = 0.36;
  let music;
  let musicDesired = false;
  let musicFade;
  let musicFailed = false;

  function fadeMusicTo(target) {
    window.cancelAnimationFrame(musicFade);
    if (!music) return;
    const start = music.volume;
    const begin = performance.now();
    const duration = 850;
    const step = (now) => {
      const progress = Math.min(1, (now - begin) / duration);
      music.volume = Math.min(1, Math.max(0, start + (target - start) * (1 - (1 - progress) ** 2)));
      if (progress < 1) musicFade = window.requestAnimationFrame(step);
    };
    musicFade = window.requestAnimationFrame(step);
  }

  function syncMusicButton() {
    const playing = Boolean(music) && !music.paused && !music.ended;
    musicToggle.setAttribute('aria-pressed', String(playing));
    musicToggle.setAttribute('aria-label', playing ? '暂停背景音乐' : '播放背景音乐');
    musicToggle.title = playing ? '轻点一下，让音乐歇一歇' : '播放背景音乐';
    musicToggle.textContent = playing ? '♫' : '♪';
  }

  function startMusic() {
    if (!music || !musicDesired || !music.paused || voiceIsPlaying() || music.readyState < 3) return;
    musicToggle.hidden = false;
    music.volume = 0;
    try {
      const attempt = music.play();
      if (attempt) {
        attempt.then(() => {
          if (musicDesired) fadeMusicTo(MUSIC_VOLUME);
        }).catch((error) => {
          if (error?.name === 'AbortError') return;
          musicDesired = false;
          musicToggle.hidden = false;
          syncMusicButton();
          showToast('轻点右上角的 ♫，让这段小旋律陪着你。');
        });
      }
    } catch {
      musicDesired = false;
      musicFailed = true;
      musicToggle.hidden = false;
      syncMusicButton();
    }
  }

  function resumeMusicAfterVoice() {
    if (musicDesired && music && music.paused && !voiceIsPlaying()) startMusic();
  }

  async function initMusic() {
    if (music || !window.Audio) return;
    music = new Audio(MUSIC_SRC);
    music.loop = true;
    music.preload = 'auto';
    music.volume = 0;
    const canStart = () => {
      if (musicDesired && music.paused && !voiceIsPlaying() && music.readyState >= 3) startMusic();
    };
    music.addEventListener('canplay', canStart);
    music.addEventListener('playing', () => {
      syncMusicButton();
      if (musicDesired) fadeMusicTo(MUSIC_VOLUME);
    });
    music.addEventListener('pause', () => {
      window.cancelAnimationFrame(musicFade);
      syncMusicButton();
    });
    music.addEventListener('error', () => {
      musicDesired = false;
      musicToggle.hidden = true;
      window.cancelAnimationFrame(musicFade);
    });
    syncMusicButton();
    musicToggle.addEventListener('click', async () => {
      if (!music || music.error) return;
      if (!musicDesired) {
        musicFailed = false;
        musicDesired = true;
        musicToggle.hidden = false;
        syncMusicButton();
        if (voiceIsPlaying()) showToast('等语音信说完，这段旋律就回来陪你。');
        else {
          startMusic();
          if (musicFailed) showToast('这段小旋律暂时没能奏响，刷新页面再试试。');
        }
        return;
      }
      musicDesired = false;
      music.pause();
      syncMusicButton();
    });
  }

  // Both moon pages reuse the single recording kept in the repository-wide shared folder.
  const VOICE_SRC = '../shared/audio/love.m4a';
  const voiceLetter = document.getElementById('voice-letter');
  const voicePlayer = voiceLetter.querySelector('.voice-player');
  const voicePlay = document.getElementById('voice-play');
  const voiceSeek = document.getElementById('voice-seek');
  const voiceCurrent = document.getElementById('voice-current');
  const voiceDuration = document.getElementById('voice-duration');
  const voiceState = document.getElementById('voice-state');
  const voiceUnavailable = document.getElementById('voice-unavailable');
  let voice;
  let voiceAvailable = false;
  let voiceChecked = false;
  let voiceLoading = false;
  let voiceObjectUrl;

  function voiceIsPlaying() {
    return Boolean(voice) && !voice.paused && !voice.ended;
  }

  function formatTime(seconds) {
    if (!Number.isFinite(seconds) || seconds < 0) return '--:--';
    const whole = Math.floor(seconds);
    const hours = Math.floor(whole / 3600);
    const minutes = Math.floor((whole % 3600) / 60);
    const remainder = String(whole % 60).padStart(2, '0');
    return hours > 0 ? `${hours}:${String(minutes).padStart(2, '0')}:${remainder}` : `${String(minutes).padStart(2, '0')}:${remainder}`;
  }

  function renderVoice() {
    if (!voiceAvailable) return;
    const duration = voice.duration;
    const active = voiceIsPlaying();
    const current = Math.min(Number.isFinite(voice.currentTime) ? voice.currentTime : 0, Number.isFinite(duration) ? duration : Infinity);
    const progress = Number.isFinite(duration) && duration > 0 ? Math.min(1000, Math.round((current / duration) * 1000)) : 0;
    voiceSeek.value = String(progress);
    voiceSeek.style.setProperty('--voice-progress', `${progress / 10}%`);
    voiceCurrent.textContent = formatTime(current);
    voiceDuration.textContent = formatTime(duration);
    voiceSeek.setAttribute('aria-valuetext', `${formatTime(current)}，共 ${formatTime(duration)}`);
    voicePlay.setAttribute('aria-pressed', String(active));
    if (active) {
      voicePlay.setAttribute('aria-label', '暂停语音');
      voiceState.textContent = '正在聆听';
    } else if (voice.ended) {
      voicePlay.setAttribute('aria-label', '再听一遍语音');
      voiceState.textContent = '听完了，再听一遍好不好';
    } else if (current > 0.05) {
      voicePlay.setAttribute('aria-label', '继续播放语音');
      voiceState.textContent = '已暂停';
    } else {
      voicePlay.setAttribute('aria-label', '播放语音');
      voiceState.textContent = '等待聆听';
    }
  }

  function showVoiceUnavailable(message) {
    voiceAvailable = false;
    voiceLetter.hidden = false;
    voiceLetter.classList.add('is-unavailable');
    voicePlayer.hidden = true;
    voiceUnavailable.textContent = message;
    voiceUnavailable.hidden = false;
  }

  function voiceLoadFailed() {
    if (voiceChecked) return;
    voiceChecked = true;
    window.cancelAnimationFrame(musicFade);
    if (voice.error?.code === 3) {
      showVoiceUnavailable('这段语音暂时没能打开，可能是文件没有录完整。可以稍后再试一次，或者换用手机里的 Safari、Chrome 播放。');
    } else {
      showVoiceUnavailable('这段语音暂时没能打开，可能是格式暂时不被这个浏览器支持。可以换用 Safari 或 Chrome，或者重新导出一份 AAC 格式的 M4A 音频。');
    }
  }

  async function loadVoice() {
    if (voice || voiceLoading || !window.Audio) return;
    voiceLoading = true;
    let response;
    try {
      // Hand a complete local Blob to the decoder; partial media range requests can stall on static hosts.
      response = await fetch(VOICE_SRC, { cache: 'no-store' });
    } catch {
      return;
    }
    if (!response.ok) {
      if (response.status !== 404) voiceLoadFailed();
      return;
    }
    let recording;
    try {
      recording = await response.blob();
    } catch {
      return;
    }
    if (!recording.size) return;
    voice = new Audio();
    voice.preload = 'auto';
    voiceObjectUrl = URL.createObjectURL(recording);
    voice.src = voiceObjectUrl;
    voice.addEventListener('loadedmetadata', () => {
      if (voiceChecked || !Number.isFinite(voice.duration) || voice.duration <= 0) return;
      voiceChecked = true;
      voiceAvailable = true;
      voiceLetter.hidden = false;
      voicePlay.disabled = false;
      voiceSeek.disabled = false;
      renderVoice();
    });
    voice.addEventListener('durationchange', renderVoice);
    voice.addEventListener('timeupdate', renderVoice);
    voice.addEventListener('play', () => {
      window.cancelAnimationFrame(musicFade);
      if (music && !music.paused) music.pause();
      renderVoice();
    });
    voice.addEventListener('pause', renderVoice);
    voice.addEventListener('ended', () => {
      renderVoice();
      resumeMusicAfterVoice();
    });
    voice.addEventListener('error', voiceLoadFailed);
    voice.addEventListener('waiting', () => {
      if (voiceAvailable) voiceState.textContent = '正在准备声音…';
    });
    voicePlay.addEventListener('click', async () => {
      if (!voiceAvailable || !voice) return;
      if (voiceIsPlaying()) {
        voice.pause();
        return;
      }
      if (voice.ended || voice.currentTime >= voice.duration) voice.currentTime = 0;
      try {
        await voice.play();
      } catch (error) {
        if (error?.name === 'NotAllowedError') showToast('轻点一下圆形播放键，就可以听到语音信了。');
        else if (error?.name !== 'AbortError') {
          renderVoice();
          showToast('语音暂时没有播放出来，可以再轻轻点一次。');
        }
      }
    });
    voiceSeek.addEventListener('input', () => {
      if (!voiceAvailable || !Number.isFinite(voice.duration)) return;
      voice.currentTime = (Number(voiceSeek.value) / 1000) * voice.duration;
      renderVoice();
    });
    voice.load();
  }

  window.addEventListener('pagehide', () => {
    if (voiceObjectUrl) URL.revokeObjectURL(voiceObjectUrl);
  });

  initMusic();
})();
