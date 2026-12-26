(() => {
  const sorryWords = [
    "I'm sorry", "Lo siento", "Désolé", "ごめんなさい", "미안해요",
    "Es tut mir leid", "Scusa", "Desculpa", "对不起", "Прости",
    "क्षमा करें", "மன்னிக்கவும்", "క్షమించండి", "क्षमा", "ආසියාව",
    "آسف", "Üzgünüm", "Przepraszam", "Συγγνώμη", "Sajnálom",
    "Pardon", "Maaf", "Xin lỗi", "ขอโทษ", "Undskyld",
    "Förlåt", "Anteeksi", "Oprostite", "Извините", "Прабач",
    "Het spijt me", "Të kërkoj falje", "Vabandust", "Atvaino", "Atsiprašau",
    "Promiň", "Prepáč", "İzrē", "Mi dispiace", "Perdón",
    "Na vakatutu", "Kuv thov txim", "Miala tsiny", "Ndinokumbira ruregerero"
  ];

  const callouts = [
    { label: "JAPANESE - ごめんなさい", x: "56%", y: "44%" },
    { label: "SPANISH - Lo siento", x: "38%", y: "41%" },
    { label: "TAMIL - மன்னிக்கவும்", x: "60%", y: "53%" },
    { label: "SINHALA - සමාවෙන්න", x: "45%", y: "56%" },
    { label: "FRENCH - Désolé", x: "52%", y: "37%" },
    { label: "HINDI - माफ़ कर दो", x: "48%", y: "60%" }
  ];

  const stage = document.getElementById("stage");
  const sourcePhoto = document.getElementById("sourcePhoto");
  const photoLayer = document.getElementById("photoLayer");
  const mosaicCanvas = document.getElementById("mosaicCanvas");
  const ctx = mosaicCanvas.getContext("2d", { willReadFrequently: true });
  const wordWall = document.getElementById("wordWall");
  const heroSorry = document.getElementById("heroSorry");
  const spotlight = document.getElementById("spotlight");
  const callout = document.getElementById("callout");
  const calloutText = document.getElementById("calloutText");
  const topCaption = document.getElementById("topCaption");
  const forgiveWrap = document.getElementById("forgiveWrap");
  const glitchBand = document.getElementById("glitchBand");
  const replayBtn = document.getElementById("replayBtn");

  // 1. Build multilingual word wall
  function buildWordWall() {
    const frag = document.createDocumentFragment();
    const total = 90;
    for (let i = 0; i < total; i++) {
      const span = document.createElement("span");
      span.className = "wall-word" + (i % 7 === 0 ? " accent" : "");
      span.textContent = sorryWords[i % sorryWords.length];
      span.style.opacity = (0.38 + Math.random() * 0.6).toFixed(2);
      frag.appendChild(span);
    }
    wordWall.innerHTML = "";
    wordWall.appendChild(frag);
  }

  // 2. Render typographic mosaic portrait from assets/myphoto.jpg
  function renderMosaic() {
    const rect = stage.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const width = Math.max(300, Math.floor(rect.width));
    const height = Math.max(500, Math.floor(rect.height));

    mosaicCanvas.width = width * dpr;
    mosaicCanvas.height = height * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    ctx.fillStyle = "#050203";
    ctx.fillRect(0, 0, width, height);

    const hasPhoto = sourcePhoto.complete && sourcePhoto.naturalWidth > 0;
    const cols = 46;
    const cellW = width / cols;
    const cellH = cellW * 1.15;
    const rows = Math.ceil(height / cellH);

    // Offscreen sampling canvas
    const sampleCanvas = document.createElement("canvas");
    sampleCanvas.width = cols;
    sampleCanvas.height = rows;
    const sCtx = sampleCanvas.getContext("2d");

    if (hasPhoto) {
      // Object-fit: cover math
      const imgRatio = sourcePhoto.naturalWidth / sourcePhoto.naturalHeight;
      const boxRatio = width / height;
      let sx = 0, sy = 0, sw = sourcePhoto.naturalWidth, sh = sourcePhoto.naturalHeight;
      if (imgRatio > boxRatio) {
        sw = sourcePhoto.naturalHeight * boxRatio;
        sx = (sourcePhoto.naturalWidth - sw) / 2;
      } else {
        sh = sourcePhoto.naturalWidth / boxRatio;
        sy = (sourcePhoto.naturalHeight - sh) * 0.28;
      }
      sCtx.drawImage(sourcePhoto, sx, sy, sw, sh, 0, 0, cols, rows);
    } else {
      // Subtle radial glow fallback if assets/myphoto.jpg is not uploaded yet
      const grad = sCtx.createRadialGradient(cols / 2, rows * 0.44, 2, cols / 2, rows * 0.44, cols * 0.52);
      grad.addColorStop(0, "#ffffff");
      grad.addColorStop(0.45, "#666666");
      grad.addColorStop(1, "#0a0a0a");
      sCtx.fillStyle = grad;
      sCtx.fillRect(0, 0, cols, rows);
    }

    const pixels = sCtx.getImageData(0, 0, cols, rows).data;
    const wordStream = sorryWords.join(" · ");
    let charIdx = 0;

    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    const fontSize = Math.max(7, cellW * 1.08);
    ctx.font = `400 ${fontSize}px "IBM Plex Mono", monospace`;

    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const idx = (r * cols + c) * 4;
        const lum = (0.299 * pixels[idx] + 0.587 * pixels[idx + 1] + 0.114 * pixels[idx + 2]) / 255;
        const ch = wordStream[charIdx % wordStream.length];
        charIdx++;

        if (lum < 0.08) continue;

        const x = c * cellW + cellW / 2;
        const y = r * cellH + cellH / 2;

        // Soft pink/red tint on mid-high tones, crisp white on highlights
        const rCol = Math.min(255, Math.floor(190 + lum * 65));
        const gCol = Math.min(255, Math.floor(95 + lum * 145));
        const bCol = Math.min(255, Math.floor(125 + lum * 125));
        const alpha = Math.min(1, lum * 1.15);

        ctx.fillStyle = `rgba(${rCol}, ${gCol}, ${bCol}, ${alpha.toFixed(2)})`;
        ctx.fillText(ch, x, y);
      }
    }
  }

  // 3. Occasional VHS glitch band sweep
  function triggerGlitch() {
    gsap.fromTo(
      glitchBand,
      { top: "-10%", opacity: 0.9, height: gsap.utils.random(8, 28) },
      {
        top: "110%",
        opacity: 0,
        duration: gsap.utils.random(0.22, 0.48),
        ease: "none"
      }
    );
    gsap.fromTo(
      stage,
      { x: gsap.utils.random(-3, 3) },
      { x: 0, duration: 0.12, ease: "steps(2)" }
    );
  }

  // 4. Main cinematic GSAP timeline
  let masterTL = null;

  function buildTimeline() {
    if (masterTL) masterTL.kill();

    masterTL = gsap.timeline({ repeat: -1, repeatDelay: 0.6 });

    // Initial state
    masterTL
      .set([photoLayer, mosaicCanvas, spotlight, callout, forgiveWrap], { opacity: 0 })
      .set(wordWall, { opacity: 1, scale: 1.05 })
      .set(heroSorry, { opacity: 1, scale: 1 })
      .set(topCaption, { opacity: 1, textContent: "every word, a different language..." });

    // Phase 1: Intro "I'm sorry" zoom-out into word wall
    masterTL
      .to(heroSorry, { scale: 0.58, opacity: 0.85, duration: 1.8, ease: "power2.inOut" })
      .to(wordWall, { scale: 1.4, opacity: 0.15, duration: 2.2, ease: "power2.inOut" }, "<0.2")
      .to(heroSorry, { opacity: 0, scale: 0.3, duration: 0.7, ease: "power2.in" }, "-=0.7")
      .call(triggerGlitch)

      // Phase 2: Reveal typographic portrait mosaic
      .to(mosaicCanvas, { opacity: 1, duration: 1.2, ease: "power2.out" })
      .fromTo(mosaicCanvas, { scale: 1.12 }, { scale: 1.0, duration: 4.5, ease: "power1.out" }, "<")
      .set(topCaption, { textContent: "...and every word says sorry." }, "<0.4")
      .to(spotlight, { opacity: 0.95, duration: 0.9 }, "-=3.2");

    // Phase 3: Spotlight & multilingual callouts across the face
    callouts.forEach((item) => {
      masterTL
        .to(spotlight, { left: item.x, top: item.y, duration: 1.15, ease: "sine.inOut" })
        .set(calloutText, { textContent: item.label }, "<0.15")
        .to(callout, { opacity: 1, left: item.x, top: `calc(${item.y} + 6%)`, duration: 0.35 }, "<")
        .to(callout, { opacity: 0, duration: 0.35 }, "+=0.65");
    });

    // Phase 4: Reveal real B&W photo + "please forgive me"
    masterTL
      .call(triggerGlitch)
      .to(mosaicCanvas, { opacity: 0.22, duration: 1.2, ease: "power2.inOut" })
      .to(photoLayer, { opacity: 1, scale: 1.03, duration: 2.2, ease: "power2.out" }, "<")
      .to(forgiveWrap, { opacity: 1, y: 0, duration: 1.1, ease: "power2.out" }, "-=1.0")
      .to(spotlight, { left: "50%", top: "46%", opacity: 0.55, duration: 2.0, ease: "sine.inOut" }, "<")
      .to(photoLayer, { scale: 1.0, duration: 2.6, ease: "sine.inOut" })

      // Phase 5: Glitch back to multilingual loop
      .call(triggerGlitch)
      .to([photoLayer, mosaicCanvas, forgiveWrap, spotlight], { opacity: 0, duration: 1.1, ease: "power2.inOut" })
      .to(wordWall, { opacity: 1, scale: 1, duration: 1.0, ease: "power2.out" }, "<0.2")
      .to(heroSorry, { opacity: 1, scale: 1, duration: 0.9, ease: "power2.out" }, "<0.2");
  }

  // Interactive touch/pointer spotlight on Android & Desktop
  stage.addEventListener("pointermove", (e) => {
    const rect = stage.getBoundingClientRect();
    const x = ((e.clientX - rect.left) / rect.width) * 100;
    const y = ((e.clientY - rect.top) / rect.height) * 100;
    gsap.to(spotlight, {
      left: `${x}%`,
      top: `${y}%`,
      duration: 0.28,
      overwrite: "auto"
    });
  });

  replayBtn.addEventListener("click", () => {
    buildTimeline();
  });

  // Periodic subtle VHS glitch pulse
  setInterval(() => {
    if (Math.random() > 0.55) triggerGlitch();
  }, 3400);

  function init() {
    buildWordWall();
    renderMosaic();
    buildTimeline();
  }

  if (sourcePhoto.complete) {
    init();
  } else {
    sourcePhoto.addEventListener("load", init, { once: true });
    sourcePhoto.addEventListener("error", init, { once: true });
  }

  window.addEventListener("resize", renderMosaic);
})();
