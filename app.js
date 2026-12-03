/* ============================================================
   MIDNIGHT CONFETTI — APPLICATION ENGINE
   Plain vanilla JS, pointer-first, accessible, zero-dependency.
   ============================================================ */
(() => {
  "use strict";

  const CFG = window.BIRTHDAY_CONFIG;
  const REDUCED_MOTION = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const COLORS = ["#ED93B1", "#FFD66B", "#5DB8F0", "#AFA9EC", "#FF9F4A"];

  const state = {
    currentStage: 0,
    unlockedStage: 0,
    muted: false,
    audioUnlocked: false,
    audioCtx: null,
    wishIndex: 0,
    toastTimer: null,
    micStream: null,
    micRaf: null
  };

  /* ------------------------------------------------------------
     1. WEB AUDIO SYNTHESIZER (unlocks only on first user tap)
     ------------------------------------------------------------ */
  const Sound = {
    unlock() {
      if (state.audioUnlocked) return;
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return;
      if (!state.audioCtx) state.audioCtx = new AudioCtx();
      if (state.audioCtx.state === "suspended") {
        state.audioCtx.resume().catch(() => {});
      }
      state.audioUnlocked = true;
      Music.start();
    },

    tone(freq, dur = 0.14, type = "sine", gainVal = 0.12, slideTo = null) {
      if (state.muted || !state.audioCtx) return;
      const ctx = state.audioCtx;
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, now);
      if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, now + dur);
      gain.gain.setValueAtTime(gainVal, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + dur);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + dur);
    },

    pop() { this.tone(440, 0.1, "triangle", 0.16, 140); },
    chime() {
      this.tone(587, 0.14, "sine", 0.1);
      setTimeout(() => this.tone(880, 0.18, "sine", 0.1), 70);
    },
    catch() { this.tone(523, 0.09, "triangle", 0.12, 784); },
    miss() { this.tone(240, 0.18, "sawtooth", 0.07, 130); },
    light() { this.tone(660, 0.14, "sine", 0.09, 880); },
    blow() { this.tone(320, 0.35, "triangle", 0.1, 110); },
    fanfare() {
      [523, 659, 784, 1046].forEach((n, idx) => {
        setTimeout(() => this.tone(n, 0.22, "triangle", 0.12), idx * 95);
      });
    }
  };

  /* ------------------------------------------------------------
     1B. INSTRUMENTAL BACKGROUND SONG (Music-Box Happy Birthday)
     Starts only after first user tap; respects mute & mic listening.
     ------------------------------------------------------------ */
  const Music = {
    playing: false,
    pausedForMic: false,
    step: 0,
    timer: null,
    // Cheerful music-box arrangement of Happy Birthday in F major (freq Hz, beats)
    melody: [
      [261.63, 0.75], [261.63, 0.25], [293.66, 1], [261.63, 1], [349.23, 1], [329.63, 2],
      [261.63, 0.75], [261.63, 0.25], [293.66, 1], [261.63, 1], [392.00, 1], [349.23, 2],
      [261.63, 0.75], [261.63, 0.25], [523.25, 1], [440.00, 1], [349.23, 1], [329.63, 1], [293.66, 2],
      [466.16, 0.75], [466.16, 0.25], [440.00, 1], [349.23, 1], [392.00, 1], [349.23, 2.5]
    ],
    // Warm bass accompaniment on phrase starts
    bassMap: { 0: 174.61, 6: 130.81, 12: 174.61, 19: 116.54, 24: 174.61 },

    start() {
      if (this.playing) return;
      this.playing = true;
      this.scheduleNext();
    },

    scheduleNext() {
      if (!this.playing) return;
      const [freq, beats] = this.melody[this.step];
      const beatMs = 430;

      if (!state.muted && !this.pausedForMic && state.audioCtx) {
        this.playNote(freq, beats * 0.42, "sine", 0.045);
        this.playNote(freq * 2, beats * 0.28, "triangle", 0.015);
        if (this.bassMap[this.step]) {
          this.playNote(this.bassMap[this.step], 1.1, "sine", 0.032);
        }
      }

      this.step = (this.step + 1) % this.melody.length;
      this.timer = setTimeout(() => this.scheduleNext(), beats * beatMs);
    },

    playNote(freq, dur, type, gainVal) {
      const ctx = state.audioCtx;
      if (!ctx || ctx.state !== "running") return;
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, now);
      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(gainVal, now + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0008, now + dur);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + dur + 0.02);
    }
  };

  /* ------------------------------------------------------------
     2. CANVAS FX (Confetti Sprinkles, Sparkle Trail, Fireworks)
     ------------------------------------------------------------ */
  const FX = {
    canvas: document.getElementById("fx-canvas"),
    ctx: null,
    w: 0,
    h: 0,
    sprinkles: [],
    bursts: [],
    sparkles: [],
    rockets: [],

    init() {
      this.ctx = this.canvas.getContext("2d");
      this.resize();
      window.addEventListener("resize", () => this.resize());

      if (!REDUCED_MOTION) {
        const isMobile = window.innerWidth < 768;
        const isLowEnd =
          isMobile ||
          (navigator.hardwareConcurrency && navigator.hardwareConcurrency <= 4) ||
          (navigator.deviceMemory && navigator.deviceMemory <= 4);
        const count = isMobile ? 18 : isLowEnd ? 24 : 52;
        for (let i = 0; i < count; i++) {
          this.sprinkles.push(this.makeSprinkle(true));
        }
        requestAnimationFrame(() => this.loop());
      }
    },

    resize() {
      const isMobile = window.innerWidth < 768;
      const dpr = isMobile ? 1 : Math.min(window.devicePixelRatio || 1, 2);
      this.w = window.innerWidth;
      this.h = window.innerHeight;
      this.canvas.width = this.w * dpr;
      this.canvas.height = this.h * dpr;
      this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    },

    makeSprinkle(randomY = false) {
      return {
        x: Math.random() * this.w,
        y: randomY ? Math.random() * this.h : -20,
        len: 8 + Math.random() * 10,
        wid: 3.2 + Math.random() * 2.4,
        vy: 0.7 + Math.random() * 1.15,
        vx: (Math.random() - 0.5) * 0.65,
        rot: Math.random() * Math.PI * 2,
        vrot: (Math.random() - 0.5) * 0.04,
        color: COLORS[Math.floor(Math.random() * COLORS.length)],
        alpha: 0.55 + Math.random() * 0.35
      };
    },

    addBurst(x, y, count = 24) {
      if (REDUCED_MOTION) return;
      for (let i = 0; i < count; i++) {
        const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.4;
        const speed = 2.2 + Math.random() * 4.8;
        this.bursts.push({
          x, y,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed - 1.4,
          size: 4 + Math.random() * 4,
          color: COLORS[Math.floor(Math.random() * COLORS.length)],
          life: 1
        });
      }
    },

    addSparkle(x, y) {
      const cap = window.innerWidth < 768 ? 20 : 50;
      if (REDUCED_MOTION || this.sparkles.length > cap) return;
      this.sparkles.push({
        x: x + (Math.random() - 0.5) * 8,
        y: y + (Math.random() - 0.5) * 8,
        r: 1.8 + Math.random() * 2.5,
        color: Math.random() > 0.4 ? "#FFD66B" : "#FFF3C4",
        life: 1
      });
    },

    launchFireworks(waves = 5) {
      if (REDUCED_MOTION) return;
      for (let i = 0; i < waves; i++) {
        setTimeout(() => {
          const x = this.w * (0.2 + Math.random() * 0.6);
          const y = this.h * (0.18 + Math.random() * 0.34);
          this.addBurst(x, y, 36);
        }, i * 380);
      }
    },

    loop() {
      const ctx = this.ctx;
      ctx.clearRect(0, 0, this.w, this.h);

      // Falling sprinkles (elongated rounded ovals)
      for (const s of this.sprinkles) {
        s.x += s.vx + Math.sin(s.y * 0.015) * 0.35;
        s.y += s.vy;
        s.rot += s.vrot;
        if (s.y > this.h + 24) {
          Object.assign(s, this.makeSprinkle(false));
        }
        ctx.save();
        ctx.globalAlpha = s.alpha;
        ctx.translate(s.x, s.y);
        ctx.rotate(s.rot);
        ctx.fillStyle = s.color;
        ctx.beginPath();
        ctx.roundRect(-s.len / 2, -s.wid / 2, s.len, s.wid, s.wid / 2);
        ctx.fill();
        ctx.restore();
      }

      // Pointer sparkle trail
      for (let i = this.sparkles.length - 1; i >= 0; i--) {
        const sp = this.sparkles[i];
        sp.life -= 0.045;
        if (sp.life <= 0) {
          this.sparkles.splice(i, 1);
          continue;
        }
        ctx.save();
        ctx.globalAlpha = sp.life;
        ctx.fillStyle = sp.color;
        ctx.beginPath();
        ctx.arc(sp.x, sp.y, sp.r * sp.life, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      // Confetti & firework bursts
      for (let i = this.bursts.length - 1; i >= 0; i--) {
        const b = this.bursts[i];
        b.x += b.vx;
        b.y += b.vy;
        b.vy += 0.14;
        b.life -= 0.02;
        if (b.life <= 0) {
          this.bursts.splice(i, 1);
          continue;
        }
        ctx.save();
        ctx.globalAlpha = b.life;
        ctx.fillStyle = b.color;
        ctx.beginPath();
        ctx.arc(b.x, b.y, b.size * 0.65, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      requestAnimationFrame(() => this.loop());
    }
  };

  /* ------------------------------------------------------------
     3. CONTINUOUS ELEMENTS (Stars, Polaroids, Doodles, Eggs, Jar)
     ------------------------------------------------------------ */
  function buildStarfield() {
    const container = document.getElementById("starfield");
    const count = window.innerWidth < 768 ? 24 : 42;
    for (let i = 0; i < count; i++) {
      const star = document.createElement("span");
      star.className = "twinkle-star";
      const size = 2 + Math.random() * 3.5;
      star.style.width = `${size}px`;
      star.style.height = `${size}px`;
      star.style.left = `${Math.random() * 100}%`;
      star.style.top = `${Math.random() * 100}%`;
      star.style.setProperty("--dur", `${2.2 + Math.random() * 3}s`);
      star.style.setProperty("--delay", `${Math.random() * 3}s`);
      container.appendChild(star);
    }
  }

  function buildPolaroids() {
    const layer = document.getElementById("photo-layer");
    const photos = CFG.photos || [];
    const isMobile = window.innerWidth < 768;

    // Desktop slots (unchanged) vs balanced mobile slots (never clipped off-screen)
    const slots = isMobile
      ? [
          { left: "4%", top: "14%", rot: -6 },
          { left: "60%", top: "16%", rot: 6 },
          { left: "5%", top: "48%", rot: 5 },
          { left: "58%", top: "50%", rot: -6 },
          { left: "6%", top: "76%", rot: -5 },
          { left: "58%", top: "76%", rot: 6 }
        ]
      : [
          { left: "3%", top: "14%", rot: -8 },
          { left: "82%", top: "16%", rot: 7 },
          { left: "5%", top: "56%", rot: 6 },
          { left: "84%", top: "58%", rot: -7 },
          { left: "14%", top: "78%", rot: -5 },
          { left: "74%", top: "76%", rot: 8 },
          { left: "10%", top: "34%", rot: 5 },
          { left: "80%", top: "36%", rot: -6 },
          { left: "44%", top: "82%", rot: 4 },
          { left: "42%", top: "10%", rot: -4 }
        ];

    const list = isMobile ? photos.slice(0, 6) : photos.slice(0, 10);
    list.forEach((photo, idx) => {
      const slot = slots[idx % slots.length];
      const frame = document.createElement("div");
      frame.className = "polaroid";
      frame.style.left = slot.left;
      frame.style.top = slot.top;
      frame.style.setProperty("--p-rot", `${slot.rot}deg`);
      frame.style.setProperty("--p-dur", `${isMobile ? 10 + (idx % 3) * 2 : 16 + (idx % 4) * 3}s`);
      frame.style.setProperty("--p-delay", `${isMobile ? -idx * 2.2 : idx * 2.1}s`);
      frame.style.setProperty("--p-dx", `${(idx % 2 === 0 ? 1 : -1) * (isMobile ? 8 : 14)}px`);

      const img = document.createElement("img");
      img.src = photo.src;
      img.alt = photo.alt || "";
      img.loading = isMobile ? "eager" : "lazy";
      img.decoding = "async";

      const cap = document.createElement("div");
      cap.className = "polaroid-cap";
      cap.textContent = photo.caption || "";

      frame.append(img, cap);
      layer.appendChild(frame);
    });
  }

  function buildDoodles() {
    const layer = document.getElementById("doodles-layer");
    const svgs = [
      // Heart
      `<svg viewBox="0 0 36 36" width="28" height="28"><path d="M18 31 C8 23 4 17 4 11 A7 7 0 0 1 18 9 A7 7 0 0 1 32 11 C32 17 28 23 18 31 Z" fill="#ED93B1"/></svg>`,
      // Star
      `<svg viewBox="0 0 36 36" width="28" height="28"><path d="M18 3 L22 13 L33 14 L24 21 L27 32 L18 26 L9 32 L12 21 L3 14 L14 13 Z" fill="#FFD66B"/></svg>`,
      // Party Hat
      `<svg viewBox="0 0 36 36" width="30" height="30"><polygon points="18,4 30,32 6,32" fill="#5DB8F0"/><circle cx="18" cy="4" r="3.5" fill="#FFD66B"/></svg>`,
      // Ribbon
      `<svg viewBox="0 0 36 36" width="28" height="28"><path d="M6 22 Q12 10 18 18 T30 12" fill="none" stroke="#AFA9EC" stroke-width="4" stroke-linecap="round"/></svg>`,
      // Cupcake
      `<svg viewBox="0 0 36 36" width="28" height="28"><path d="M10 20 L13 31 H23 L26 20 Z" fill="#FF9F4A"/><path d="M8 20 Q18 8 28 20 Z" fill="#ED93B1"/><circle cx="18" cy="11" r="2.5" fill="#FFD66B"/></svg>`
    ];
    const positions = [
      { left: "8%", top: "24%" },
      { left: "90%", top: "28%" },
      { left: "12%", top: "68%" },
      { left: "88%", top: "70%" },
      { left: "26%", top: "14%" },
      { left: "72%", top: "15%" }
    ];

    positions.forEach((pos, idx) => {
      const el = document.createElement("div");
      el.className = "doodle-item";
      el.innerHTML = svgs[idx % svgs.length];
      el.style.left = pos.left;
      el.style.top = pos.top;
      el.style.setProperty("--d-dur", `${5.5 + idx * 0.8}s`);
      el.style.setProperty("--d-delay", `${idx * 0.6}s`);
      layer.appendChild(el);
    });
  }

  function showToast(message) {
    const toast = document.getElementById("wish-toast");
    const text = document.getElementById("wish-toast-text");
    text.textContent = message;
    toast.classList.remove("hidden");
    clearTimeout(state.toastTimer);
    state.toastTimer = setTimeout(() => {
      toast.classList.add("hidden");
    }, 4200);
  }

  function nextWish() {
    const list = CFG.wishes;
    const wish = list[state.wishIndex % list.length];
    state.wishIndex += 1;
    return wish;
  }

  /* ------------------------------------------------------------
     4. STAGE NAVIGATION & PROGRESS
     ------------------------------------------------------------ */
  function goToStage(idx) {
    if (idx > state.unlockedStage) return;
    state.currentStage = idx;

    document.querySelectorAll(".stage").forEach((sec, i) => {
      const active = i === idx;
      sec.hidden = !active;
      sec.classList.toggle("active", active);
    });

    document.querySelectorAll(".progress-dot").forEach((dot, i) => {
      const locked = i > state.unlockedStage;
      dot.disabled = locked;
      dot.classList.toggle("locked", locked);
      dot.classList.toggle("active", i === idx);
      dot.classList.toggle("done", i < state.unlockedStage && i !== idx);
      if (i === idx) {
        dot.setAttribute("aria-current", "step");
      } else {
        dot.removeAttribute("aria-current");
      }
    });

    // Resize catcher canvas when entering Stage 3
    if (idx === 2) CatcherGame.resize();
  }

  function unlockStage(idx) {
    if (idx > state.unlockedStage) {
      state.unlockedStage = idx;
    }
    goToStage(idx);
  }

  /* ------------------------------------------------------------
     5. STAGE 1 — WELCOME & BALLOONS
     ------------------------------------------------------------ */
  function initWelcomeStage() {
    const s = CFG.stages.welcome;
    document.getElementById("welcome-date").textContent = `${CFG.birthdayDate} · Turning ${CFG.age}`;
    document.getElementById("welcome-heading").textContent = s.heading;
    document.getElementById("welcome-subtitle").textContent = s.subtitle;
    document.getElementById("begin-btn-text").textContent = s.cta;
    document.getElementById("balloon-hint").textContent = s.balloonHint;

    const playground = document.getElementById("balloon-playground");
    const renderBalloons = () => {
      playground.innerHTML = "";
      COLORS.forEach((color, idx) => {
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "balloon-btn";
        btn.setAttribute("aria-label", `Pop birthday balloon ${idx + 1}`);
        btn.style.setProperty("--b-dur", `${2.8 + idx * 0.35}s`);
        btn.style.setProperty("--b-delay", `${idx * 0.25}s`);
        btn.innerHTML = `
          <svg viewBox="0 0 60 88" width="56" height="82" aria-hidden="true">
            <path d="M30 56 Q26 70 32 86" stroke="#FFF3C4" stroke-width="2" fill="none"/>
            <ellipse cx="30" cy="30" rx="22" ry="27" fill="${color}"/>
            <ellipse cx="22" cy="20" rx="5" ry="9" fill="#FFF3C4" opacity="0.4" transform="rotate(-18 22 20)"/>
            <polygon points="26,56 34,56 30,61" fill="${color}"/>
          </svg>
        `;
        btn.addEventListener("pointerdown", (e) => {
          Sound.unlock();
          Sound.pop();
          const rect = btn.getBoundingClientRect();
          FX.addBurst(rect.left + rect.width / 2, rect.top + rect.height / 2, 20);
          btn.classList.add("popped");
          showToast(nextWish());
          setTimeout(() => {
            btn.classList.remove("popped");
          }, 2600);
          e.stopPropagation();
        });
        playground.appendChild(btn);
      });
    };
    renderBalloons();

    document.getElementById("begin-btn").addEventListener("pointerdown", () => {
      Sound.unlock();
      Sound.chime();
      unlockStage(1);
    });
  }

  /* ------------------------------------------------------------
     6. STAGE 2 — 3x3 SLIDING PHOTO PUZZLE
     ------------------------------------------------------------ */
  const PuzzleGame = {
    tiles: [0, 1, 2, 3, 4, 5, 6, 7, 8], // 8 is empty
    moves: 0,
    solved: false,
    peeking: false,

    init() {
      const s = CFG.stages.puzzle;
      document.getElementById("puzzle-heading").textContent = s.title;
      document.getElementById("puzzle-subtitle").textContent = s.subtitle;
      document.getElementById("puzzle-next-btn").textContent = s.nextCta;

      this.shuffle();

      document.getElementById("puzzle-shuffle-btn").addEventListener("click", () => {
        Sound.unlock();
        this.shuffle();
      });

      const peekBtn = document.getElementById("puzzle-peek-btn");
      peekBtn.addEventListener("pointerdown", () => {
        this.peeking = true;
        this.render();
      });
      window.addEventListener("pointerup", () => {
        if (this.peeking) {
          this.peeking = false;
          this.render();
        }
      });

      document.getElementById("puzzle-next-btn").addEventListener("click", () => {
        Sound.unlock();
        Sound.chime();
        unlockStage(2);
      });

      document.getElementById("puzzle-solve-btn").addEventListener("click", () => {
        if (this.solved) return;
        Sound.unlock();
        this.tiles = [0, 1, 2, 3, 4, 5, 6, 7, 8];
        this.checkWin();
        this.render();
      });
    },

    shuffle() {
      this.tiles = [0, 1, 2, 3, 4, 5, 6, 7, 8];
      this.moves = 0;
      this.solved = false;
      document.getElementById("puzzle-reward").classList.add("hidden");

      // Perform 3 valid random moves from solved state -> super easy 3-tap warm-up
      let emptyIdx = 8;
      let prevIdx = -1;
      for (let i = 0; i < 3; i++) {
        const neighbors = this.getNeighbors(emptyIdx).filter((n) => n !== prevIdx);
        const pick = neighbors[Math.floor(Math.random() * neighbors.length)];
        [this.tiles[emptyIdx], this.tiles[pick]] = [this.tiles[pick], this.tiles[emptyIdx]];
        prevIdx = emptyIdx;
        emptyIdx = pick;
      }
      this.render();
    },

    getNeighbors(idx) {
      const r = Math.floor(idx / 3);
      const c = idx % 3;
      const list = [];
      if (r > 0) list.push(idx - 3);
      if (r < 2) list.push(idx + 3);
      if (c > 0) list.push(idx - 1);
      if (c < 2) list.push(idx + 1);
      return list;
    },

    moveTile(idx) {
      if (this.solved) return;
      const emptyIdx = this.tiles.indexOf(8);
      if (!this.getNeighbors(emptyIdx).includes(idx)) return;

      Sound.unlock();
      Sound.pop();
      [this.tiles[emptyIdx], this.tiles[idx]] = [this.tiles[idx], this.tiles[emptyIdx]];
      this.moves += 1;
      this.checkWin();
      this.render();
    },

    checkWin() {
      const won = this.tiles.every((val, i) => val === i);
      if (!won) return;
      this.solved = true;
      Sound.fanfare();
      FX.launchFireworks(3);
      const wish = CFG.wishes[CFG.stages.puzzle.unlockedWishIndex || 0];
      document.getElementById("puzzle-wish-text").textContent = `"${wish}"`;
      document.getElementById("puzzle-reward").classList.remove("hidden");
    },

    render() {
      const grid = document.getElementById("puzzle-grid");
      grid.innerHTML = "";
      document.getElementById("puzzle-moves").textContent = `Moves: ${this.moves}`;
      const imgUrl = CFG.stages.puzzle.image;
      const displayTiles = this.peeking ? [0, 1, 2, 3, 4, 5, 6, 7, 8] : this.tiles;

      displayTiles.forEach((tileVal, posIdx) => {
        const btn = document.createElement("button");
        btn.type = "button";
        const isEmpty = tileVal === 8 && !this.solved && !this.peeking;
        btn.className = `puzzle-tile${isEmpty ? " empty" : ""}`;

        if (!isEmpty) {
          const origRow = Math.floor(tileVal / 3);
          const origCol = tileVal % 3;
          btn.style.backgroundImage = `url("${imgUrl}")`;
          btn.style.backgroundPosition = `${origCol * 50}% ${origRow * 50}%`;
          btn.setAttribute("aria-label", `Puzzle tile ${tileVal + 1}`);
          if (!this.solved && !this.peeking) {
            const num = document.createElement("span");
            num.className = "puzzle-tile-num";
            num.textContent = tileVal + 1;
            btn.appendChild(num);
          }
        } else {
          btn.setAttribute("aria-label", "Empty puzzle slot");
          btn.disabled = true;
        }

        btn.addEventListener("pointerdown", () => this.moveTile(posIdx));
        grid.appendChild(btn);
      });
    }
  };

  /* ------------------------------------------------------------
     7. STAGE 3 — CATCH THE TREATS
     ------------------------------------------------------------ */
  const CatcherGame = {
    arena: document.getElementById("catcher-arena"),
    canvas: document.getElementById("catcher-canvas"),
    ctx: null,
    w: 320,
    h: 320,
    running: false,
    score: 0,
    misses: 0,
    target: 10,
    maxMisses: 4,
    basketX: 160,
    basketW: 76,
    items: [],
    spawnTimer: 0,
    keys: { left: false, right: false },
    retryCount: 0,

    init() {
      const s = CFG.stages.catcher;
      this.target = s.targetScore || 10;
      this.maxMisses = s.maxMisses || 4;
      this.ctx = this.canvas.getContext("2d");

      document.getElementById("catcher-heading").textContent = s.title;
      document.getElementById("catcher-subtitle").textContent = s.subtitle;
      document.getElementById("catcher-win-msg").textContent = s.winMessage;
      document.getElementById("catcher-next-btn").textContent = s.nextCta;
      this.updateHud();

      document.getElementById("catcher-start-btn").addEventListener("click", () => {
        Sound.unlock();
        this.start();
      });

      document.getElementById("catcher-next-btn").addEventListener("click", () => {
        Sound.unlock();
        Sound.chime();
        unlockStage(3);
      });

      const moveBasket = (clientX) => {
        if (!this.running) return;
        const rect = this.arena.getBoundingClientRect();
        const x = clientX - rect.left;
        this.basketX = Math.max(this.basketW / 2, Math.min(this.w - this.basketW / 2, x));
      };

      this.arena.addEventListener("pointerdown", (e) => moveBasket(e.clientX));
      this.arena.addEventListener("pointermove", (e) => moveBasket(e.clientX));

      window.addEventListener("keydown", (e) => {
        if (state.currentStage !== 2) return;
        if (e.key === "ArrowLeft" || e.key === "a" || e.key === "A") this.keys.left = true;
        if (e.key === "ArrowRight" || e.key === "d" || e.key === "D") this.keys.right = true;
      });
      window.addEventListener("keyup", (e) => {
        if (e.key === "ArrowLeft" || e.key === "a" || e.key === "A") this.keys.left = false;
        if (e.key === "ArrowRight" || e.key === "d" || e.key === "D") this.keys.right = false;
      });
    },

    resize() {
      const rect = this.arena.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      this.w = rect.width;
      this.h = rect.height;
      this.canvas.width = this.w * dpr;
      this.canvas.height = this.h * dpr;
      this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      this.basketX = this.w / 2;
    },

    updateHud() {
      document.getElementById("catcher-score").textContent = `Score: ${this.score} / ${this.target}`;
      document.getElementById("catcher-lives").textContent = `Chances: ${Math.max(0, this.maxMisses - this.misses)}`;
    },

    start() {
      this.resize();
      this.score = 0;
      this.misses = 0;
      this.items = [];
      this.spawnTimer = 0;
      this.running = true;
      this.updateHud();
      document.getElementById("catcher-overlay").classList.add("hidden");
      document.getElementById("catcher-win-banner").classList.add("hidden");
      requestAnimationFrame(() => this.loop());
    },

    spawnItem() {
      const kinds = ["cupcake", "star", "gift"];
      const kind = kinds[Math.floor(Math.random() * kinds.length)];
      this.items.push({
        kind,
        x: 28 + Math.random() * (this.w - 56),
        y: -24,
        vy: 2.4 + Math.random() * 1.8,
        r: 18
      });
    },

    drawTreat(ctx, item) {
      ctx.save();
      ctx.translate(item.x, item.y);
      if (item.kind === "cupcake") {
        ctx.fillStyle = "#FF9F4A";
        ctx.beginPath();
        ctx.moveTo(-12, 2);
        ctx.lineTo(-8, 16);
        ctx.lineTo(8, 16);
        ctx.lineTo(12, 2);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = "#ED93B1";
        ctx.beginPath();
        ctx.arc(0, 0, 13, Math.PI, 0);
        ctx.fill();
        ctx.fillStyle = "#FFD66B";
        ctx.beginPath();
        ctx.arc(0, -13, 3.5, 0, Math.PI * 2);
        ctx.fill();
      } else if (item.kind === "star") {
        ctx.fillStyle = "#FFD66B";
        ctx.beginPath();
        for (let i = 0; i < 5; i++) {
          const a1 = (i * 2 * Math.PI) / 5 - Math.PI / 2;
          const a2 = a1 + Math.PI / 5;
          ctx.lineTo(Math.cos(a1) * 16, Math.sin(a1) * 16);
          ctx.lineTo(Math.cos(a2) * 7, Math.sin(a2) * 7);
        }
        ctx.closePath();
        ctx.fill();
      } else {
        ctx.fillStyle = "#5DB8F0";
        ctx.beginPath();
        ctx.roundRect(-13, -11, 26, 24, 5);
        ctx.fill();
        ctx.fillStyle = "#FFD66B";
        ctx.fillRect(-3, -11, 6, 24);
        ctx.fillRect(-13, -2, 26, 5);
      }
      ctx.restore();
    },

    loop() {
      if (!this.running) return;
      const ctx = this.ctx;
      ctx.clearRect(0, 0, this.w, this.h);

      if (this.keys.left) this.basketX = Math.max(this.basketW / 2, this.basketX - 7);
      if (this.keys.right) this.basketX = Math.min(this.w - this.basketW / 2, this.basketX + 7);

      this.spawnTimer += 1;
      if (this.spawnTimer >= 42) {
        this.spawnTimer = 0;
        this.spawnItem();
      }

      const basketY = this.h - 30;
      for (let i = this.items.length - 1; i >= 0; i--) {
        const it = this.items[i];
        it.y += it.vy;
        this.drawTreat(ctx, it);

        const caught =
          it.y + it.r >= basketY - 10 &&
          it.y - it.r <= basketY + 14 &&
          Math.abs(it.x - this.basketX) <= this.basketW / 2 + 10;

        if (caught) {
          this.items.splice(i, 1);
          this.score += 1;
          Sound.catch();
          this.updateHud();
          if (this.score >= this.target) {
            this.win();
            return;
          }
        } else if (it.y > this.h + 24) {
          this.items.splice(i, 1);
          this.misses += 1;
          Sound.miss();
          this.updateHud();
          if (this.misses >= this.maxMisses) {
            this.lose();
            return;
          }
        }
      }

      // Draw catcher plate/basket
      ctx.save();
      ctx.fillStyle = "#FFD66B";
      ctx.beginPath();
      ctx.roundRect(this.basketX - this.basketW / 2, basketY - 8, this.basketW, 18, 9);
      ctx.fill();
      ctx.fillStyle = "#1E1B4B";
      ctx.font = "bold 11px Nunito, sans-serif";
      ctx.textAlign = "center";
      ctx.fillText("RAADHA", this.basketX, basketY + 4);
      ctx.restore();

      requestAnimationFrame(() => this.loop());
    },

    win() {
      this.running = false;
      Sound.fanfare();
      FX.launchFireworks(4);
      document.getElementById("catcher-win-banner").classList.remove("hidden");
    },

    lose() {
      this.running = false;
      const msgs = CFG.stages.catcher.retryMessages;
      const msg = msgs[this.retryCount % msgs.length];
      this.retryCount += 1;
      document.getElementById("catcher-overlay-msg").textContent = msg;
      document.getElementById("catcher-start-btn").textContent = "try again";
      document.getElementById("catcher-overlay").classList.remove("hidden");
    },

    reset() {
      this.running = false;
      this.score = 0;
      this.misses = 0;
      this.items = [];
      this.spawnTimer = 0;
      this.retryCount = 0;
      this.updateHud();
      if (this.ctx) this.ctx.clearRect(0, 0, this.w, this.h);
      document.getElementById("catcher-win-banner").classList.add("hidden");
      document.getElementById("catcher-overlay-msg").textContent = "Ready to catch some birthday treats, Raadha?";
      document.getElementById("catcher-start-btn").textContent = "start catching";
      document.getElementById("catcher-overlay").classList.remove("hidden");
    }
  };

  /* ------------------------------------------------------------
     8. STAGE 4 — INTERACTIVE CAKE + MIC BLOW + FIREWORKS
     ------------------------------------------------------------ */
  const CakeStage = {
    candleCount: 6,
    lit: [],
    blownOut: false,

    init() {
      const s = CFG.stages.cake;
      document.getElementById("cake-heading").textContent = s.title;
      document.getElementById("cake-subtitle").textContent = s.subtitle;
      document.getElementById("cake-blow-prompt").textContent = s.blowPrompt;
      document.getElementById("mic-blow-btn").textContent = s.micButton;
      document.getElementById("tap-blow-btn").textContent = s.blowButton;
      document.getElementById("cake-finale-title").textContent = s.finaleTitle;
      document.getElementById("cake-finale-subtitle").textContent = s.finaleSubtitle;
      document.getElementById("cake-next-btn").textContent = s.nextCta;

      this.buildCandles();

      document.getElementById("tap-blow-btn").addEventListener("click", () => {
        Sound.unlock();
        this.blowOutAll();
      });

      document.getElementById("mic-blow-btn").addEventListener("click", () => {
        Sound.unlock();
        this.enableMicBlow();
      });

      document.getElementById("cake-next-btn").addEventListener("click", () => {
        Sound.unlock();
        Sound.chime();
        unlockStage(4);
      });
    },

    buildCandles() {
      const row = document.getElementById("candles-row");
      row.innerHTML = "";
      this.lit = new Array(this.candleCount).fill(false);
      this.blownOut = false;

      for (let i = 0; i < this.candleCount; i++) {
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "candle-btn";
        btn.setAttribute("aria-label", `Light candle ${i + 1}`);
        btn.setAttribute("aria-pressed", "false");
        btn.innerHTML = `
          <span class="candle-smoke" aria-hidden="true"></span>
          <span class="candle-flame" aria-hidden="true"></span>
          <span class="candle-wick" aria-hidden="true"></span>
          <span class="candle-stick" aria-hidden="true"></span>
        `;
        btn.addEventListener("pointerdown", () => {
          if (this.blownOut || this.lit[i]) return;
          Sound.unlock();
          Sound.light();
          this.lit[i] = true;
          btn.classList.add("lit");
          btn.setAttribute("aria-pressed", "true");
          if (this.lit.every(Boolean)) {
            document.getElementById("cake-blow-controls").classList.remove("hidden");
          }
        });
        row.appendChild(btn);
      }
    },

    async enableMicBlow() {
      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
        showToast("Mic not available here — tap 'blow out candles' instead!");
        return;
      }
      try {
        const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
        state.micStream = stream;
        Music.pausedForMic = true;
        const ctx = state.audioCtx || new (window.AudioContext || window.webkitAudioContext)();
        state.audioCtx = ctx;
        const src = ctx.createMediaStreamSource(stream);
        const analyser = ctx.createAnalyser();
        analyser.fftSize = 256;
        src.connect(analyser);

        const data = new Uint8Array(analyser.frequencyBinCount);
        const meterWrap = document.getElementById("mic-meter-wrap");
        const meterBar = document.getElementById("mic-meter-bar");
        meterWrap.classList.remove("hidden");
        showToast("Blow gently into your microphone!");

        const listen = () => {
          if (this.blownOut) return;
          analyser.getByteFrequencyData(data);
          const avg = data.reduce((sum, v) => sum + v, 0) / data.length;
          meterBar.style.width = `${Math.min(100, avg * 1.8)}%`;
          if (avg > 42) {
            this.blowOutAll();
            return;
          }
          state.micRaf = requestAnimationFrame(listen);
        };
        listen();
      } catch {
        showToast("Mic permission skipped — tap 'blow out candles'!");
      }
    },

    stopMic() {
      Music.pausedForMic = false;
      if (state.micRaf) cancelAnimationFrame(state.micRaf);
      if (state.micStream) {
        state.micStream.getTracks().forEach((t) => t.stop());
        state.micStream = null;
      }
    },

    blowOutAll() {
      if (this.blownOut) return;
      this.blownOut = true;
      this.stopMic();
      Sound.blow();
      document.getElementById("cake-blow-controls").classList.add("hidden");

      const candles = document.querySelectorAll(".candle-btn");
      candles.forEach((b, idx) => {
        setTimeout(() => {
          b.classList.add("blowing-out");
          setTimeout(() => {
            b.classList.remove("lit", "blowing-out");
            b.classList.add("blown");
          }, 420);
        }, idx * 80);
      });

      const totalDelay = candles.length * 80 + 480;
      setTimeout(() => {
        document.getElementById("cake-finale-banner").classList.remove("hidden");
        Sound.fanfare();
        FX.launchFireworks(6);
      }, totalDelay);
    },

    reset() {
      this.stopMic();
      document.getElementById("cake-blow-controls").classList.add("hidden");
      document.getElementById("cake-finale-banner").classList.add("hidden");
      document.getElementById("mic-meter-wrap").classList.add("hidden");
      this.buildCandles();
    }
  };

  /* ------------------------------------------------------------
     9. STAGE 5 — ENVELOPE & FINAL LETTER
     ------------------------------------------------------------ */
  function initLetterStage() {
    const s = CFG.stages.letter;
    document.getElementById("letter-heading").textContent = s.title;
    document.getElementById("letter-subtitle").textContent = s.subtitle;
    document.getElementById("envelope-label").textContent = s.envelopeLabel;
    document.getElementById("letter-signature").textContent = s.signature;
    document.getElementById("replay-btn").textContent = s.replayCta;
    document.getElementById("share-btn").textContent = s.shareCta;

    const bodyEl = document.getElementById("letter-body");
    bodyEl.innerHTML = "";
    s.body.forEach((para) => {
      const p = document.createElement("p");
      p.textContent = para;
      bodyEl.appendChild(p);
    });

    const envBtn = document.getElementById("envelope-btn");
    const envWrap = document.getElementById("envelope-wrap");
    const paper = document.getElementById("letter-paper");

    envBtn.addEventListener("click", () => {
      Sound.unlock();
      Sound.fanfare();
      envBtn.classList.add("opening");
      envBtn.setAttribute("aria-expanded", "true");
      FX.launchFireworks(4);
      setTimeout(() => {
        envWrap.classList.add("hidden");
        paper.classList.remove("hidden");
      }, 380);
    });

    document.getElementById("replay-btn").addEventListener("click", () => {
      Sound.unlock();
      Sound.chime();
      envBtn.classList.remove("opening");
      envBtn.setAttribute("aria-expanded", "false");
      paper.classList.add("hidden");
      envWrap.classList.remove("hidden");
      state.unlockedStage = 0;
      PuzzleGame.shuffle();
      CatcherGame.reset();
      CakeStage.reset();
      goToStage(0);
    });

    document.getElementById("share-btn").addEventListener("click", async () => {
      Sound.unlock();
      const shareData = {
        title: CFG.siteTitle,
        text: s.shareText,
        url: window.location.href
      };
      if (navigator.share) {
        try {
          await navigator.share(shareData);
          return;
        } catch {
          // Fallback to clipboard
        }
      }
      if (navigator.clipboard) {
        await navigator.clipboard.writeText(window.location.href).catch(() => {});
      }
      showToast("Link copied! Ready to share the birthday cheer.");
    });
  }

  /* ------------------------------------------------------------
     10. PASSWORD GATE, WISH JAR, EASTER EGGS & MUTE
     ------------------------------------------------------------ */
  function initPasswordGate() {
    const gate = CFG.passwordGate;
    if (!gate || !gate.enabled) return;

    const modal = document.getElementById("password-gate");
    document.getElementById("gate-prompt").textContent = gate.prompt;
    document.getElementById("gate-hint").textContent = gate.hint;
    modal.classList.remove("hidden");

    document.getElementById("gate-form").addEventListener("submit", (e) => {
      e.preventDefault();
      Sound.unlock();
      const val = document.getElementById("gate-input").value.trim().toLowerCase();
      if (val === String(gate.passcode).trim().toLowerCase()) {
        Sound.fanfare();
        modal.classList.add("hidden");
      } else {
        Sound.miss();
        document.getElementById("gate-error").textContent = gate.wrongMessage;
      }
    });
  }

  function initExtras() {
    // Mute button
    const muteBtn = document.getElementById("mute-btn");
    muteBtn.addEventListener("click", () => {
      state.muted = !state.muted;
      muteBtn.classList.toggle("is-muted", state.muted);
      muteBtn.setAttribute("aria-pressed", String(state.muted));
      muteBtn.setAttribute("aria-label", state.muted ? "Unmute sound effects" : "Mute sound effects");
    });

    // Progress dots navigation
    document.querySelectorAll(".progress-dot").forEach((dot) => {
      dot.addEventListener("click", () => {
        const target = Number(dot.dataset.stage);
        if (target <= state.unlockedStage) {
          Sound.unlock();
          goToStage(target);
        }
      });
    });

    // Easter Eggs: Moon & Hidden Star
    document.getElementById("easter-moon").addEventListener("click", (e) => {
      Sound.unlock();
      Sound.chime();
      FX.addBurst(e.clientX || window.innerWidth - 50, e.clientY || 90, 20);
      showToast(CFG.easterEggs.moonMessage);
    });

    document.getElementById("easter-star").addEventListener("click", (e) => {
      Sound.unlock();
      Sound.chime();
      FX.addBurst(e.clientX || 40, e.clientY || window.innerHeight - 40, 20);
      showToast(CFG.easterEggs.starMessage);
    });

    // Wish Jar Modal
    const jarModal = document.getElementById("wish-jar-modal");
    const jarStars = document.getElementById("wish-jar-stars");
    const jarResult = document.getElementById("wish-jar-result");
    const jarText = document.getElementById("wish-jar-text");

    document.getElementById("wish-jar-title").textContent = CFG.wishJar.title;
    document.getElementById("wish-jar-subtitle").textContent = CFG.wishJar.subtitle;

    for (let i = 0; i < 8; i++) {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "jar-star-btn";
      btn.setAttribute("aria-label", `Pick wish icon ${i + 1}`);
      const iconNum = String(i + 1).padStart(2, "0");
      btn.innerHTML = `<img src="photos/photo-${iconNum}.svg" alt="Wish charm ${i + 1}" loading="lazy" decoding="async" />`;
      btn.addEventListener("click", () => {
        Sound.unlock();
        Sound.chime();
        const randomWish = CFG.wishes[Math.floor(Math.random() * CFG.wishes.length)];
        jarText.textContent = `"${randomWish}"`;
        jarResult.classList.remove("hidden");
      });
      jarStars.appendChild(btn);
    }

    document.getElementById("wish-jar-btn").addEventListener("click", () => {
      Sound.unlock();
      jarModal.classList.remove("hidden");
    });

    document.getElementById("wish-jar-close").addEventListener("click", () => {
      jarModal.classList.add("hidden");
    });

    jarModal.addEventListener("click", (e) => {
      if (e.target === jarModal) jarModal.classList.add("hidden");
    });

    // Pointer sparkle trail
    window.addEventListener("pointermove", (e) => {
      FX.addSparkle(e.clientX, e.clientY);
    }, { passive: true });
  }

  /* ------------------------------------------------------------
     11. BOOTSTRAP
     ------------------------------------------------------------ */
  document.addEventListener("DOMContentLoaded", () => {
    document.title = CFG.siteTitle;
    FX.init();
    buildStarfield();
    buildPolaroids();
    buildDoodles();
    initPasswordGate();
    initExtras();
    initWelcomeStage();
    PuzzleGame.init();
    CatcherGame.init();
    CakeStage.init();
    initLetterStage();
    goToStage(0);
  });
})();
