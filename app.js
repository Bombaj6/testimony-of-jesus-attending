(() => {
  const CANVAS_W = 1080;
  const CANVAS_H = 1350;

  // Photo frame bounds inside the blank template (1080x1350)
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
  const copyCaptionBtn = document.getElementById("copy-caption-btn");
  const statusLive = document.getElementById("status-live");
  const calendarDialog = document.getElementById("calendar-dialog");
  const googleCalLink = document.getElementById("google-cal-link");
  const appleCalLink = document.getElementById("apple-cal-link");

  const SHARE_TEXT =
    "I am attending Testimony Of Jesus, you can create your flyer also https://tinyurl.com/TOJ26";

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

  const templateImg = new Image();
  let templateReady = false;
  templateImg.onload = () => {
    templateReady = true;
    render();
  };
  templateImg.src = "assets/flyer-template.jpg";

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

  function drawTemplate() {
    if (templateReady) {
      ctx.drawImage(templateImg, 0, 0, CANVAS_W, CANVAS_H);
    } else {
      ctx.fillStyle = "#09143d";
      ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);
    }
  }

  function drawPhotoFrame() {
    const { x, y, w, h, r } = PHOTO_FRAME;

    ctx.save();
    roundRectPath(ctx, x, y, w, h, r);
    ctx.clip();

    if (state.image) {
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
      const phGrad = ctx.createLinearGradient(x, y, x, y + h);
      phGrad.addColorStop(0, "#1c2b63");
      phGrad.addColorStop(1, "#10193d");
      ctx.fillStyle = phGrad;
      ctx.fillRect(x, y, w, h);

      ctx.strokeStyle = "rgba(244, 197, 66, 0.55)";
      ctx.lineWidth = 3;
      ctx.setLineDash([12, 10]);
      roundRectPath(ctx, x + 20, y + 20, w - 40, h - 40, 16);
      ctx.stroke();
      ctx.setLineDash([]);

      ctx.fillStyle = "rgba(255, 255, 255, 0.22)";
      ctx.beginPath();
      ctx.arc(x + w / 2, y + h / 2 - 54, 48, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(x + w / 2, y + h / 2 + 86, 86, Math.PI, 0, false);
      ctx.fill();

      ctx.fillStyle = "#fce28b";
      ctx.font = "800 25px 'Open Sauce One', sans-serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText("TAP TO ADD YOUR PHOTO", x + w / 2, y + h / 2 + 145);

      ctx.fillStyle = "rgba(255, 255, 255, 0.72)";
      ctx.font = "500 18px 'Open Sauce One', sans-serif";
      ctx.fillText("or drag and drop image here", x + w / 2, y + h / 2 + 182);
    }

    ctx.restore();
  }

  function render() {
    ctx.clearRect(0, 0, CANVAS_W, CANVAS_H);
    drawTemplate();
    drawPhotoFrame();
    if (titleReady) {
      ctx.save();
      ctx.shadowColor = "rgba(0, 0, 0, 0.55)";
      ctx.shadowBlur = 16;
      ctx.shadowOffsetX = 4;
      ctx.shadowOffsetY = 6;
      ctx.drawImage(titleImg, 209, 301, 609, 413, 132, 198, 283.5, 190);
      ctx.restore();
    }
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

  // Web Share API (sends both flyer PNG + caption text to WhatsApp/socials)
  shareBtn.addEventListener("click", async () => {
    try {
      const blob = await new Promise((resolve) => canvas.toBlob(resolve, "image/png"));
      if (!blob) return;
      const file = new File([blob], "testimony-of-jesus-attending.png", { type: "image/png" });
      if (navigator.canShare({ files: [file] })) {
        // Also copy caption as backup in case a target app ignores text when a file is attached
        navigator.clipboard?.writeText(SHARE_TEXT).catch(() => {});
        await navigator.share({
          title: "Testimony of Jesus — I Will Be Attending",
          text: SHARE_TEXT,
          files: [file],
        });
        trackEvent("share");
      }
    } catch (err) {
      if (err?.name !== "AbortError") {
        announce("Sharing is unavailable on this browser. Use Download Flyer instead.");
      }
    }
  });

  if (copyCaptionBtn) {
    copyCaptionBtn.addEventListener("click", async () => {
      try {
        await navigator.clipboard.writeText(SHARE_TEXT);
        copyCaptionBtn.textContent = "Copied!";
        announce("Caption copied! Paste it with your flyer on WhatsApp or social media.");
        setTimeout(() => {
          copyCaptionBtn.textContent = "Copy Caption";
        }, 2000);
      } catch {
        announce("Could not copy automatically. Please select and copy the caption text.");
      }
    });
  }

  // Initial render after fonts load
  syncControlsState();
  render();
  if (document.fonts && document.fonts.ready) {
    document.fonts.ready.then(render);
  }
})();
