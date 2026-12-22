(() => {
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
    toastTimer = window.setTimeout(() => toast.classList.remove('show'), 2300);
  }

  const passwordGate = document.getElementById('password-gate');
  const passwordCard = document.getElementById('password-card');
  const passwordForm = document.getElementById('password-form');
  const passwordInput = document.getElementById('password-input');
  const passwordSubmit = document.getElementById('password-submit');
  const passwordMessage = document.getElementById('password-message');
  const protectedRegions = [...document.querySelectorAll('.topbar, #story, .chapter-nav, .toast')];
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const PAGE_PASSWORD = '1122';
  let passwordUnlocked = false;

  if (passwordGate && passwordCard && passwordForm && passwordInput && passwordSubmit && passwordMessage) {
    const unlockPage = () => {
      if (passwordUnlocked) return;
      passwordUnlocked = true;
      passwordInput.value = '';
      passwordInput.disabled = true;
      passwordSubmit.disabled = true;
      passwordGate.classList.add('is-unlocking');

      window.setTimeout(() => {
        passwordGate.hidden = true;
        document.documentElement.classList.remove('is-locked');
        document.body.classList.remove('is-locked');
        protectedRegions.forEach((region) => {
          region.inert = false;
          region.removeAttribute('aria-hidden');
        });
        showToast('暗号对上了，欢迎来到只属于宝宝的小世界。');
        document.getElementById('open-envelope')?.focus({ preventScroll: true });
      }, reduceMotion ? 30 : 460);
    };

    const showPasswordError = () => {
      passwordInput.setAttribute('aria-invalid', 'true');
      passwordMessage.textContent = '暗号还没对上，再想想我们在一起的那一天。';
      passwordMessage.classList.add('is-error');
      passwordCard.classList.remove('is-shaking');
      void passwordCard.offsetWidth;
      passwordCard.classList.add('is-shaking');
      window.setTimeout(() => passwordCard.classList.remove('is-shaking'), 420);
      passwordInput.focus({ preventScroll: true });
      passwordInput.select();
    };

    passwordInput.addEventListener('input', () => {
      const digits = passwordInput.value.replace(/\D/g, '').slice(0, 4);
      if (passwordInput.value !== digits) passwordInput.value = digits;
      if (passwordInput.getAttribute('aria-invalid') === 'true') {
        passwordInput.removeAttribute('aria-invalid');
        passwordMessage.textContent = '';
        passwordMessage.classList.remove('is-error');
      }
    });

    passwordForm.addEventListener('submit', (event) => {
      event.preventDefault();
      if (passwordUnlocked) return;
      if (passwordInput.value === PAGE_PASSWORD) unlockPage();
      else showPasswordError();
    });

    if (window.matchMedia('(hover: hover) and (pointer: fine)').matches) {
      window.setTimeout(() => passwordInput.focus({ preventScroll: true }), 300);
    }
  } else {
    document.documentElement.classList.remove('is-locked');
    document.body.classList.remove('is-locked');
    protectedRegions.forEach((region) => {
      region.inert = false;
      region.removeAttribute('aria-hidden');
    });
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

  const musicToggle = document.getElementById('sound-toggle');
  let musicEngine = null;

  function updateMusicControl(state) {
    if (!musicToggle) return;

    const unavailable = !state.supported || state.reason === 'unavailable';
    musicToggle.disabled = unavailable;
    musicToggle.classList.toggle('is-playing', state.playing && !state.ducked);
    musicToggle.classList.toggle('is-ducked', state.enabled && state.ducked);
    musicToggle.classList.toggle('is-waiting', state.awaitingActivation);

    if (unavailable) {
      musicToggle.textContent = '×';
      musicToggle.setAttribute('aria-pressed', 'false');
      musicToggle.setAttribute('aria-label', '此设备无法播放背景音乐');
      musicToggle.title = '此设备无法播放背景音乐';
      return;
    }

    const active = state.enabled && !state.awaitingActivation;
    const showPlayingState = active && (state.playing || state.ducked);
    musicToggle.setAttribute('aria-pressed', String(showPlayingState));
    musicToggle.textContent = showPlayingState ? '♫' : '♪';

    if (state.awaitingActivation) {
      musicToggle.setAttribute('aria-label', '开启背景音乐');
      musicToggle.title = '开启背景音乐';
    } else if (state.enabled) {
      musicToggle.setAttribute('aria-label', '关闭背景音乐');
      musicToggle.title = '关闭背景音乐';
    } else {
      musicToggle.setAttribute('aria-label', '开启背景音乐');
      musicToggle.title = '开启背景音乐';
    }
  }

  if (musicToggle) {
    if (window.MoonMusicEngine) {
      musicEngine = new window.MoonMusicEngine(updateMusicControl);
      updateMusicControl(musicEngine.getState());
      musicEngine.attemptStart();

      musicToggle.addEventListener('click', async () => {
        const state = musicEngine.getState();
        if (!state.supported || state.reason === 'unavailable') return;

        if (state.awaitingActivation) {
          const started = await musicEngine.attemptStart();
          if (started) showToast('音乐已开启，愿这段旋律陪着你们。');
          return;
        }

        if (state.enabled) {
          musicEngine.disable();
          showToast('音乐已暂时关闭。');
          return;
        }

        const started = await musicEngine.enable();
        if (started) showToast('音乐已开启，愿这段旋律陪着你们。');
      });

      const beginMusicFromGesture = (event) => {
        if (!musicEngine.getState().awaitingActivation) return;
        if (event.target instanceof Element && event.target.closest('#sound-toggle, #voice-toggle')) return;
        musicEngine.attemptStart();
      };

      document.addEventListener('pointerdown', beginMusicFromGesture, { passive: true });
      document.addEventListener('wheel', beginMusicFromGesture, { passive: true });
      document.addEventListener('keydown', (event) => {
        if (event.repeat || event.ctrlKey || event.metaKey || event.altKey) return;
        if (event.key === 'Tab' || event.key === 'Escape') return;
        beginMusicFromGesture(event);
      }, { passive: true });
    } else {
      updateMusicControl({ supported: false, enabled: false, playing: false, ducked: false, awaitingActivation: false, reason: 'unsupported' });
    }
  }

  const voiceLetter = document.getElementById('voice-letter');
  const voicePlayer = document.getElementById('voice-player');
  const voiceCopy = document.getElementById('voice-letter-copy');
  const voiceMedia = document.getElementById('voice-media');
  const voiceToggle = document.getElementById('voice-toggle');
  const voiceProgress = document.getElementById('voice-progress');
  const voiceCurrent = document.getElementById('voice-current');
  const voiceDuration = document.getElementById('voice-duration');
  const voiceSource = '../shared/audio/love.m4a';
  let voiceReady = false;
  let voiceFailed = false;
  let voiceErrorCheck = 0;

  function formatVoiceTime(seconds) {
    if (!Number.isFinite(seconds) || seconds < 0) return '00:00';
    const wholeSeconds = Math.floor(seconds);
    const hours = Math.floor(wholeSeconds / 3600);
    const minutes = Math.floor((wholeSeconds % 3600) / 60);
    const remainder = wholeSeconds % 60;
    if (hours > 0) return `${hours}:${String(minutes).padStart(2, '0')}:${String(remainder).padStart(2, '0')}`;
    return `${String(minutes).padStart(2, '0')}:${String(remainder).padStart(2, '0')}`;
  }

  function getVoiceDuration() {
    return voiceMedia && Number.isFinite(voiceMedia.duration) && voiceMedia.duration > 0 ? voiceMedia.duration : 0;
  }

  function setVoicePlayingState(isPlaying) {
    voiceToggle?.classList.toggle('is-playing', isPlaying);
    if (voiceToggle) {
      voiceToggle.setAttribute('aria-label', isPlaying ? '暂停语音信' : '播放语音信');
      voiceToggle.setAttribute('aria-pressed', String(isPlaying));
    }
  }

  function showVoiceFailure() {
    if (!voiceLetter || voiceFailed) return;
    voiceFailed = true;
    setVoicePlayingState(false);
    musicEngine?.setDucked(false);
    voiceLetter.hidden = false;
    voiceLetter.classList.add('is-unavailable');
    if (voicePlayer) voicePlayer.hidden = true;
    if (voiceCopy) voiceCopy.textContent = '这段声音暂时没能加载出来，晚一点再回来听，好吗？';
  }

  function revealVoiceLetter() {
    if (voiceFailed || !voiceLetter) return;
    voiceReady = true;
    voiceLetter.classList.remove('is-unavailable');
    voiceLetter.hidden = false;
    if (voicePlayer) voicePlayer.hidden = false;
    if (voiceDuration) voiceDuration.textContent = formatVoiceTime(getVoiceDuration());
    updateVoiceProgress();
  }

  function updateVoiceProgress(overrideValue) {
    if (!voiceMedia || !voiceProgress) return;
    const duration = getVoiceDuration();
    const current = Math.max(0, Math.min(voiceMedia.currentTime || 0, duration || 0));
    const percentage = duration > 0 ? (current / duration) * 100 : 0;
    const shownPercentage = Number.isFinite(overrideValue) ? overrideValue : percentage;

    voiceProgress.style.setProperty('--progress', `${shownPercentage}%`);
    if (!Number.isFinite(overrideValue)) voiceProgress.value = String(percentage);
    if (voiceCurrent) voiceCurrent.textContent = formatVoiceTime(current);
    voiceProgress.setAttribute('aria-valuetext', duration > 0
      ? `已播放 ${formatVoiceTime(current)}，共 ${formatVoiceTime(duration)}`
      : '尚未播放');
  }

  async function handleVoiceError() {
    if (!voiceMedia) return;
    const check = ++voiceErrorCheck;
    if (voiceReady) {
      showVoiceFailure();
      return;
    }

    let missing = false;
    if (window.location.protocol === 'http:' || window.location.protocol === 'https:') {
      try {
        let response = await fetch(voiceSource, { method: 'HEAD', cache: 'no-store' });
        if (response.status === 405) {
          response = await fetch(voiceSource, { headers: { Range: 'bytes=0-0' }, cache: 'no-store' });
        }
        missing = response.status === 404 || response.status === 410;
      } catch {
        missing = false;
      }
    }

    if (check !== voiceErrorCheck) return;
    if (!missing && window.location.protocol !== 'file:') showVoiceFailure();
  }

  if (voiceLetter && voiceMedia && voiceToggle && voiceProgress) {
    voiceToggle.disabled = true;
    voiceMedia.addEventListener('loadedmetadata', revealVoiceLetter);
    voiceMedia.addEventListener('durationchange', () => {
      if (getVoiceDuration() > 0 && !voiceFailed) revealVoiceLetter();
    });
    voiceMedia.addEventListener('error', handleVoiceError);
    voiceMedia.addEventListener('timeupdate', () => updateVoiceProgress());
    voiceMedia.addEventListener('durationchange', () => {
      if (voiceDuration) voiceDuration.textContent = formatVoiceTime(getVoiceDuration());
    });
    voiceMedia.addEventListener('play', () => {
      musicEngine?.setDucked(true);
      setVoicePlayingState(true);
    });
    voiceMedia.addEventListener('pause', () => {
      setVoicePlayingState(false);
      updateVoiceProgress();
      if (!voiceMedia.ended) musicEngine?.setDucked(false);
    });
    voiceMedia.addEventListener('ended', () => {
      setVoicePlayingState(false);
      updateVoiceProgress();
      musicEngine?.setDucked(false);
    });
    voiceMedia.addEventListener('waiting', () => {
      if (!voiceMedia.paused) setVoicePlayingState(true);
    });
    voiceMedia.addEventListener('canplay', () => {
      if (getVoiceDuration() > 0 && !voiceFailed) revealVoiceLetter();
    });

    voiceToggle.addEventListener('click', async () => {
      if (!voiceReady || voiceFailed) return;

      if (voiceMedia.paused || voiceMedia.ended) {
        musicEngine?.setDucked(true);
        musicEngine?.attemptStart();
        try {
          await voiceMedia.play();
        } catch {
          musicEngine?.setDucked(false);
          if (voiceMedia.error) showVoiceFailure();
          else showToast('语音暂时无法播放，请稍后再试。');
        }
        return;
      }

      voiceMedia.pause();
    });

    voiceProgress.addEventListener('input', () => {
      const duration = getVoiceDuration();
      if (duration <= 0) return;
      const percentage = Math.max(0, Math.min(100, Number(voiceProgress.value)));
      const targetTime = (percentage / 100) * duration;
      if (Number.isFinite(targetTime)) {
        voiceMedia.currentTime = targetTime;
        updateVoiceProgress(percentage);
      }
    });

    voiceMedia.addEventListener('loadedmetadata', () => {
      voiceReady = true;
      voiceToggle.disabled = false;
    });
    voiceMedia.src = voiceSource;
    voiceMedia.load();
  }
})();
