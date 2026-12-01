(() => {
  const CANVAS_W = 1080;
  const CANVAS_H = 1350;

  // Photo frame bounds inside the front cream card
  const PHOTO_FRAME = {
    x: 310,
    y: 312,
    w: 460,
    h: 556,
    r: 22,
  };

  const canvas = document.getElementById("flyer-canvas");
  const ctx = canvas.getContext("2d");

  const dropZone = document.getElementById("drop-zone");
  const dragHint = document.getElementById("drag-hint");
  const photoInput = document.getElementById("photo-input");
  const uploadBtn = document.getElementById("upload-btn");
  const uploadBtnLabel = document.getElementById("upload-btn-label");
  const clearBtn = document.getElementById("clear-btn");

  const zoomSlider = document.getElementById("zoom-slider");
  const zoomOutput = document.getElementById("zoom-output");
  const rotateSlider = document.getElementById("rotate-slider");
  const rotateOutput = document.getElementById("rotate-output");
  const brightnessSlider = document.getElementById("brightness-slider");
  const brightnessOutput = document.getElementById("brightness-output");
  const resetBtn = document.getElementById("reset-btn");

  const downloadBtn = document.getElementById("download-btn");
  const shareBtn = document.getElementById("share-btn");
  const statusLive = document.getElementById("status-live");
  const calendarDialog = document.getElementById("calendar-dialog");
  const googleCalLink = document.getElementById("google-cal-link");
  const appleCalLink = document.getElementById("apple-cal-link");

  function trackEvent(eventName) {
    try {
      fetch("/api/track", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ event: eventName }),
        keepalive: true,
      }).catch(() => {});
    } catch {
      // Ignore tracking errors when running offline or on static local server
    }
  }

  const logoImg = new Image();
  let logoReady = false;
  logoImg.onload = () => {
    logoReady = true;
    render();
  };
  logoImg.src = "assets/micc-logo.png";

  const titleImg = new Image();
  let titleReady = false;
  titleImg.onload = () => {
    titleReady = true;
    render();
  };
  titleImg.src = "assets/testimony-of-jesus.png";

  const state = {
    image: null,
    zoom: 1,
    rotate: 0,
    brightness: 100,
    offsetX: 0,
    offsetY: 0,
    isDragging: false,
    dragStartX: 0,
    dragStartY: 0,
    startOffsetX: 0,
    startOffsetY: 0,
  };

  if (navigator.share && navigator.canShare) {
    shareBtn.hidden = false;
  }

  function announce(message) {
    statusLive.textContent = message;
  }

  function roundRectPath(c, x, y, w, h, r) {
    c.beginPath();
    c.roundRect(x, y, w, h, r);
    c.closePath();
  }

  function drawBackground() {
    // Base deep royal blue gradient
    const bgGrad = ctx.createLinearGradient(0, 0, CANVAS_W, CANVAS_H);
    bgGrad.addColorStop(0, "#09143d");
    bgGrad.addColorStop(0.5, "#0d1f5e");
    bgGrad.addColorStop(1, "#071033");
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);

    // Subtle radial light from top-center
    const topLight = ctx.createRadialGradient(540, 120, 20, 540, 240, 620);
    topLight.addColorStop(0, "rgba(70, 120, 255, 0.28)");
    topLight.addColorStop(1, "rgba(10, 20, 60, 0)");
    ctx.fillStyle = topLight;
    ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);

    // Warm orange/crimson glow on top-right
    const trGlow = ctx.createRadialGradient(960, 180, 10, 920, 220, 440);
    trGlow.addColorStop(0, "rgba(222, 82, 26, 0.48)");
    trGlow.addColorStop(1, "rgba(222, 82, 26, 0)");
    ctx.fillStyle = trGlow;
    ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);

    // Warm orange glow on bottom-right
    const brGlow = ctx.createRadialGradient(980, 1240, 20, 940, 1220, 460);
    brGlow.addColorStop(0, "rgba(218, 78, 24, 0.45)");
    brGlow.addColorStop(1, "rgba(218, 78, 24, 0)");
    ctx.fillStyle = brGlow;
    ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);

    // Royal blue glow on bottom-left
    const blGlow = ctx.createRadialGradient(120, 1240, 20, 160, 1200, 460);
    blGlow.addColorStop(0, "rgba(38, 96, 235, 0.42)");
    blGlow.addColorStop(1, "rgba(38, 96, 235, 0)");
    ctx.fillStyle = blGlow;
    ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);

    // Subtle sunburst rays from top-center
    ctx.save();
    ctx.translate(540, 110);
    for (let i = 0; i < 18; i++) {
      const angle = (i * Math.PI) / 18;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.arc(0, 0, 1400, angle, angle + 0.065);
      ctx.closePath();
      ctx.fillStyle = "rgba(255, 255, 255, 0.022)";
      ctx.fill();
    }
    ctx.restore();

    // Diagonal background ribbons
    drawRibbon(-90, 395, 560, 74, 0.14, "rgba(34, 82, 198, 0.46)", "TES", "rgba(255,255,255,0.13)");
    drawRibbon(-90, 515, 560, 74, 0.14, "rgba(34, 82, 198, 0.42)", "TEST", "rgba(255,255,255,0.13)");
    drawRibbon(-110, 995, 520, 68, 0.03, "rgba(34, 82, 198, 0.36)", "TES", "rgba(255,255,255,0.10)");

    drawRibbon(640, 290, 540, 64, 0.14, "rgba(229, 107, 48, 0.72)", "SUS", "rgba(255,255,255,0.18)");
    drawRibbon(640, 775, 540, 64, 0.14, "rgba(229, 107, 48, 0.72)", "SUS", "rgba(255,255,255,0.18)");
    drawRibbon(640, 880, 540, 64, 0.14, "rgba(229, 107, 48, 0.68)", "ESUS", "rgba(255,255,255,0.16)");
  }

  function drawRibbon(x, y, w, h, angleRad, bgColor, text, textColor) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(angleRad);
    ctx.fillStyle = bgColor;
    ctx.fillRect(0, 0, w, h);

    ctx.fillStyle = textColor;
    ctx.font = "900 44px 'Open Sauce One', sans-serif";
    ctx.textBaseline = "middle";
    ctx.textAlign = "center";
    ctx.fillText(text, w * 0.5, h * 0.52);
    ctx.restore();
  }

  function drawChurchHeader() {
    const title = "MASTERPIECE IN CHRIST CHURCH";
    ctx.save();
    ctx.font = "500 25px 'Open Sauce One', sans-serif";
    const textWidth = ctx.measureText(title).width;
    const logoRadius = 31;
    const gap = 16;
    const totalWidth = logoRadius * 2 + gap + textWidth;
    const startX = (CANVAS_W - totalWidth) / 2;
    const centerY = 86;

    // Original church circular emblem
    const logoX = startX + logoRadius;
    if (logoReady) {
      ctx.save();
      ctx.beginPath();
      ctx.arc(logoX, centerY, logoRadius, 0, Math.PI * 2);
      ctx.clip();
      ctx.drawImage(
        logoImg,
        logoX - logoRadius,
        centerY - logoRadius,
        logoRadius * 2,
        logoRadius * 2
      );
      ctx.restore();
    } else {
      ctx.beginPath();
      ctx.arc(logoX, centerY, logoRadius, 0, Math.PI * 2);
      ctx.fillStyle = "#3b1063";
      ctx.fill();
    }

    // Church name
    ctx.fillStyle = "#ffffff";
    ctx.font = "500 25px 'Open Sauce One', sans-serif";
    ctx.textAlign = "left";
    ctx.textBaseline = "middle";
    ctx.fillText(title, startX + logoRadius * 2 + gap, centerY + 1);
    ctx.restore();
  }

  function drawCardStack() {
    const card = { x: 216, y: 266, w: 648, h: 824, r: 42 };
    const cx = card.x + card.w / 2;
    const cy = card.y + card.h / 2;

    // Back-left tilted card
    ctx.save();
    ctx.translate(cx - 10, cy + 8);
    ctx.rotate((-4.5 * Math.PI) / 180);
    ctx.shadowColor = "rgba(0, 0, 0, 0.35)";
    ctx.shadowBlur = 24;
    ctx.shadowOffsetY = 12;
    ctx.fillStyle = "#e6ddd1";
    roundRectPath(ctx, -card.w / 2, -card.h / 2, card.w, card.h, card.r);
    ctx.fill();
    ctx.restore();

    // Back-right tilted card
    ctx.save();
    ctx.translate(cx + 10, cy + 4);
    ctx.rotate((4.2 * Math.PI) / 180);
    ctx.shadowColor = "rgba(0, 0, 0, 0.35)";
    ctx.shadowBlur = 24;
    ctx.shadowOffsetY = 12;
    ctx.fillStyle = "#efe7db";
    roundRectPath(ctx, -card.w / 2, -card.h / 2, card.w, card.h, card.r);
    ctx.fill();
    ctx.restore();

    // Front upright cream card
    ctx.save();
    ctx.shadowColor = "rgba(0, 0, 0, 0.45)";
    ctx.shadowBlur = 34;
    ctx.shadowOffsetY = 16;
    ctx.fillStyle = "#f7f0e6";
    roundRectPath(ctx, card.x, card.y, card.w, card.h, card.r);
    ctx.fill();
    ctx.restore();
  }

  function drawCross(x, y, scale = 1) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(scale, scale);
    ctx.fillStyle = "#132356";

    // Vertical beam (tapered subtly)
    ctx.beginPath();
    ctx.moveTo(-2.5, -24);
    ctx.lineTo(2.5, -24);
    ctx.lineTo(3.5, 28);
    ctx.lineTo(-3.5, 28);
    ctx.closePath();
    ctx.fill();

    // Horizontal beam
    ctx.beginPath();
    ctx.moveTo(-14, -10);
    ctx.lineTo(14, -10);
    ctx.lineTo(13, -4);
    ctx.lineTo(-13, -4);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  function drawPhotoFrame() {
    const { x, y, w, h, r } = PHOTO_FRAME;

    ctx.save();
    roundRectPath(ctx, x, y, w, h, r);
    ctx.clip();

    if (state.image) {
      // Dark backdrop behind photo in case user zooms/rotates near edges
      ctx.fillStyle = "#131c3d";
      ctx.fillRect(x, y, w, h);

      const coverScale = Math.max(w / state.image.width, h / state.image.height);
      const scale = coverScale * state.zoom;

      ctx.save();
      ctx.translate(x + w / 2 + state.offsetX, y + h / 2 + state.offsetY);
      ctx.rotate((state.rotate * Math.PI) / 180);
      ctx.filter = `brightness(${state.brightness}%)`;
      ctx.drawImage(
        state.image,
        (-state.image.width * scale) / 2,
        (-state.image.height * scale) / 2,
        state.image.width * scale,
        state.image.height * scale
      );
      ctx.restore();
    } else {
      // Clean placeholder inviting the user to add their photo
      const phGrad = ctx.createLinearGradient(x, y, x, y + h);
      phGrad.addColorStop(0, "#1c2b63");
      phGrad.addColorStop(1, "#10193d");
      ctx.fillStyle = phGrad;
      ctx.fillRect(x, y, w, h);

      // Subtle dashed inner border
      ctx.strokeStyle = "rgba(244, 197, 66, 0.45)";
      ctx.lineWidth = 3;
      ctx.setLineDash([12, 10]);
      roundRectPath(ctx, x + 20, y + 20, w - 40, h - 40, 16);
      ctx.stroke();
      ctx.setLineDash([]);

      // Person silhouette icon
      ctx.fillStyle = "rgba(255, 255, 255, 0.22)";
      ctx.beginPath();
      ctx.arc(x + w / 2, y + h / 2 - 54, 48, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(x + w / 2, y + h / 2 + 86, 86, Math.PI, 0, false);
      ctx.fill();

      // Prompt text
      ctx.fillStyle = "#fce28b";
      ctx.font = "800 25px 'Open Sauce One', sans-serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText("TAP TO ADD YOUR PHOTO", x + w / 2, y + h / 2 + 145);

      ctx.fillStyle = "rgba(255, 255, 255, 0.7)";
      ctx.font = "500 18px 'Open Sauce One', sans-serif";
      ctx.fillText("or drag and drop image here", x + w / 2, y + h / 2 + 182);
    }

    ctx.restore();

    // Decorative navy crosses on cream card margins
    drawCross(817, 360, 1.05);
    drawCross(263, 825, 1.05);
  }

  function drawCardCaption() {
    ctx.save();
    ctx.fillStyle = "#132356";
    ctx.textAlign = "center";
    ctx.textBaseline = "alphabetic";

    ctx.font = "800 40px 'Open Sauce One', sans-serif";
    ctx.fillText("I WILL BE", 540, 926);

    ctx.font = "900 94px 'Open Sauce One', sans-serif";
    ctx.fillText("ATTENDING", 540, 1028);
    ctx.restore();
  }

  function drawEventTitle() {
    ctx.save();
    ctx.shadowColor = "rgba(0, 0, 0, 0.55)";
    ctx.shadowBlur = 18;
    ctx.shadowOffsetX = 4;
    ctx.shadowOffsetY = 7;

    if (titleReady) {
      ctx.drawImage(titleImg, 28, 50, 490, 490);
    } else {
      ctx.textAlign = "left";
      ctx.textBaseline = "alphabetic";
      ctx.fillStyle = "#f4c542";
      ctx.font = "400 54px Anton, sans-serif";
      ctx.fillText("TESTIMONY OF", 128, 252);
      ctx.font = "400 144px Anton, sans-serif";
      ctx.fillText("JESUS", 126, 384);
    }
    ctx.restore();
  }

  function drawFooter() {
    ctx.save();

    // Left: 5PM WAT badge + date
    const badgeX = 216;
    const badgeY = 1152;
    const badgeW = 192;
    const badgeH = 34;

    ctx.fillStyle = "#d92323";
    roundRectPath(ctx, badgeX, badgeY, badgeW, badgeH, 6);
    ctx.fill();

    ctx.fillStyle = "#ffffff";
    ctx.font = "800 21px 'Open Sauce One', sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText("5PM WAT", badgeX + badgeW / 2, badgeY + badgeH / 2 + 1);

    ctx.textAlign = "left";
    ctx.textBaseline = "alphabetic";
    ctx.font = "900 35px 'Open Sauce One', sans-serif";
    ctx.fillText("FRI 11TH", badgeX, 1226);
    ctx.fillText("DEC. '26", badgeX, 1266);

    // Right: Red map pin + venue
    const pinX = 542;
    const pinY = 1170;
    ctx.save();
    ctx.fillStyle = "#d92323";
    ctx.beginPath();
    ctx.arc(pinX, pinY - 6, 15, Math.PI, 0, false);
    ctx.bezierCurveTo(pinX + 15, pinY + 6, pinX, pinY + 20, pinX, pinY + 24);
    ctx.bezierCurveTo(pinX, pinY + 20, pinX - 15, pinY + 6, pinX - 15, pinY - 6);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = "#08123a";
    ctx.beginPath();
    ctx.arc(pinX, pinY - 6, 5.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    ctx.fillStyle = "#ffffff";
    ctx.font = "400 50px Anton, sans-serif";
    ctx.fillText("THE JESUS PLACE", 568, 1192);

    ctx.font = "700 19px 'Open Sauce One', sans-serif";
    ctx.fillText("BEHIND TOTAL FILLING STATION,", 524, 1226);
    ctx.fillText("TANKE OKE-ODO, ILORIN.", 524, 1254);

    ctx.restore();
  }

  function render() {
    ctx.clearRect(0, 0, CANVAS_W, CANVAS_H);
    drawBackground();
    drawChurchHeader();
    drawCardStack();
    drawPhotoFrame();
    drawCardCaption();
    drawEventTitle();
    drawFooter();
  }

  function syncControlsState() {
    const hasPhoto = Boolean(state.image);
    zoomSlider.disabled = !hasPhoto;
    rotateSlider.disabled = !hasPhoto;
    brightnessSlider.disabled = !hasPhoto;
    resetBtn.disabled = !hasPhoto;
    clearBtn.hidden = !hasPhoto;
    dragHint.hidden = !hasPhoto;
    canvas.classList.toggle("has-photo", hasPhoto);
    uploadBtnLabel.textContent = hasPhoto ? "Change Photo" : "Choose Photo";

    zoomSlider.value = String(state.zoom);
    zoomOutput.textContent = `${Math.round(state.zoom * 100)}%`;

    rotateSlider.value = String(state.rotate);
    rotateOutput.textContent = `${state.rotate}°`;

    brightnessSlider.value = String(state.brightness);
    brightnessOutput.textContent = `${state.brightness}%`;
  }

  function resetTransform() {
    state.zoom = 1;
    state.rotate = 0;
    state.brightness = 100;
    state.offsetX = 0;
    state.offsetY = 0;
    syncControlsState();
    render();
  }

  function loadImageFile(file) {
    if (!file || !file.type.startsWith("image/")) {
      announce("Please choose a valid image file (JPG, PNG, or WebP).");
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        state.image = img;
        resetTransform();
        announce("Photo loaded. Drag to reposition or use the sliders to adjust.");
      };
      img.onerror = () => {
        announce("Could not read that image. Please try another file.");
      };
      img.src = reader.result;
    };
    reader.readAsDataURL(file);
  }

  // Upload & Clear actions
  uploadBtn.addEventListener("click", () => photoInput.click());

  photoInput.addEventListener("change", (e) => {
    const file = e.target.files?.[0];
    if (file) loadImageFile(file);
    photoInput.value = "";
  });

  clearBtn.addEventListener("click", () => {
    state.image = null;
    resetTransform();
    announce("Photo removed.");
  });

  // Sliders
  zoomSlider.addEventListener("input", (e) => {
    state.zoom = parseFloat(e.target.value);
    zoomOutput.textContent = `${Math.round(state.zoom * 100)}%`;
    render();
  });

  rotateSlider.addEventListener("input", (e) => {
    state.rotate = parseInt(e.target.value, 10);
    rotateOutput.textContent = `${state.rotate}°`;
    render();
  });

  brightnessSlider.addEventListener("input", (e) => {
    state.brightness = parseInt(e.target.value, 10);
    brightnessOutput.textContent = `${state.brightness}%`;
    render();
  });

  resetBtn.addEventListener("click", () => {
    resetTransform();
    announce("Framing reset.");
  });

  // Canvas pointer interactions (click to upload when empty, drag to pan when loaded)
  function getCanvasCoords(clientX, clientY) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((clientX - rect.left) / rect.width) * CANVAS_W,
      y: ((clientY - rect.top) / rect.height) * CANVAS_H,
    };
  }

  canvas.addEventListener("pointerdown", (e) => {
    if (!state.image) {
      photoInput.click();
      return;
    }
    state.isDragging = true;
    const pt = getCanvasCoords(e.clientX, e.clientY);
    state.dragStartX = pt.x;
    state.dragStartY = pt.y;
    state.startOffsetX = state.offsetX;
    state.startOffsetY = state.offsetY;
    canvas.setPointerCapture(e.pointerId);
  });

  canvas.addEventListener("pointermove", (e) => {
    if (!state.isDragging || !state.image) return;
    const pt = getCanvasCoords(e.clientX, e.clientY);
    state.offsetX = state.startOffsetX + (pt.x - state.dragStartX);
    state.offsetY = state.startOffsetY + (pt.y - state.dragStartY);
    render();
  });

  canvas.addEventListener("pointerup", () => {
    state.isDragging = false;
  });

  canvas.addEventListener("pointercancel", () => {
    state.isDragging = false;
  });

  // Wheel zoom on canvas when photo is loaded
  canvas.addEventListener(
    "wheel",
    (e) => {
      if (!state.image) return;
      e.preventDefault();
      const delta = e.deltaY < 0 ? 0.08 : -0.08;
      state.zoom = Math.min(3, Math.max(1, Number((state.zoom + delta).toFixed(2))));
      zoomSlider.value = String(state.zoom);
      zoomOutput.textContent = `${Math.round(state.zoom * 100)}%`;
      render();
    },
    { passive: false }
  );

  // Drag & Drop support
  dropZone.addEventListener("dragover", (e) => {
    e.preventDefault();
    dropZone.classList.add("is-dragover");
  });

  dropZone.addEventListener("dragleave", () => {
    dropZone.classList.remove("is-dragover");
  });

  dropZone.addEventListener("drop", (e) => {
    e.preventDefault();
    dropZone.classList.remove("is-dragover");
    const file = e.dataTransfer?.files?.[0];
    if (file) loadImageFile(file);
  });

  // Export PNG and prompt to save event to calendar
  downloadBtn.addEventListener("click", () => {
    const link = document.createElement("a");
    link.download = "testimony-of-jesus-attending.png";
    link.href = canvas.toDataURL("image/png");
    link.click();
    trackEvent("download");
    announce("Flyer downloaded as PNG.");

    if (calendarDialog && typeof calendarDialog.showModal === "function") {
      calendarDialog.showModal();
    }
  });

  if (googleCalLink) {
    googleCalLink.addEventListener("click", () => trackEvent("calendar_google"));
  }

  if (appleCalLink) {
    appleCalLink.addEventListener("click", () => trackEvent("calendar_apple"));
  }

  // Web Share API
  shareBtn.addEventListener("click", async () => {
    try {
      const blob = await new Promise((resolve) => canvas.toBlob(resolve, "image/png"));
      if (!blob) return;
      const file = new File([blob], "testimony-of-jesus-attending.png", { type: "image/png" });
      if (navigator.canShare({ files: [file] })) {
        await navigator.share({
          title: "Testimony of Jesus — I Will Be Attending",
          text: "I will be attending Testimony of Jesus at Masterpiece in Christ Church!",
          files: [file],
        });
      }
    } catch (err) {
      if (err?.name !== "AbortError") {
        announce("Sharing is unavailable on this browser. Use Download Flyer instead.");
      }
    }
  });

  // Initial render after fonts load
  syncControlsState();
  render();
  if (document.fonts && document.fonts.ready) {
    document.fonts.ready.then(render);
  }
})();
