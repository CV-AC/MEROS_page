// Depth Pro 2 video-depth player: click a clip card to switch the video and its per-frame numbers.
// Timings are the per-frame averages shown inside each video (NVIDIA H200 / B300, BF16, 4096x2304 input).
(function () {
  "use strict";

  const DIR = "assets/videos/depth_pro_2/";
  const VER = "?v=20261211t11";      // bump when the clips are re-rendered (same file names)
  const CLIPS = [
    { id: "plaza", name: "Plaza", gpu: "H200", meros: "706 ms", fa2: "4.60 s", speed: "6.5" },
    { id: "subway", name: "Subway", gpu: "B300", meros: "554 ms", fa2: "4.07 s", speed: "7.3" },
    { id: "ballet", name: "Ballet", gpu: "B300", meros: "555 ms", fa2: "4.08 s", speed: "7.3" },
    { id: "rancher", name: "Rancher", gpu: "H200", meros: "698 ms", fa2: "4.58 s", speed: "6.6" },
    { id: "skiers", name: "Skiers", gpu: "H200", meros: "703 ms", fa2: "4.63 s", speed: "6.6" },
    { id: "market", name: "Market", gpu: "B300", meros: "554 ms", fa2: "4.07 s", speed: "7.4" },
    { id: "hiphop", name: "Hip-hop", gpu: "B300", meros: "556 ms", fa2: "4.07 s", speed: "7.3" },
    { id: "breakdance", name: "Breakdance", gpu: "H200", meros: "703 ms", fa2: "4.58 s", speed: "6.5" },
  ];

  const root = document.getElementById("vdepthTheater");
  const video = document.getElementById("vdepthVideo");
  const thumbs = document.getElementById("vdepthThumbs");
  if (!root || !video || !thumbs) return;

  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  // phones and narrow windows get the 1920-wide 30 fps copy; wider screens the native-resolution 60 fps one
  const light = window.matchMedia("(max-width: 900px)").matches;
  const src = (c) => DIR + "depth_pro_2_" + c.id + (light ? "_sd" : "") + ".mp4" + VER;
  const mul = '<span class="mul">&times;</span>';
  const set = (id, html) => { const el = document.getElementById(id); if (el) el.innerHTML = html; };

  thumbs.innerHTML = CLIPS.map((c, i) => `
    <button class="case-thumb-card${i === 0 ? " active" : ""}" type="button" role="tab" data-clip="${i}"
            aria-selected="${i === 0}" aria-controls="vdepthVideo" title="${c.name}: ${c.speed}x faster on NVIDIA ${c.gpu}">
      <span class="ctc-media">
        <img src="${DIR}depth_pro_2_${c.id}_thumb.jpg" alt="" loading="lazy" decoding="async" />
        <span class="ctc-chip">${c.speed}&times;</span>
      </span>
      <span class="ctc-body">
        <span class="ctc-title">${c.name}</span>
        <span class="ctc-meta">${c.gpu} &middot; ${c.meros}</span>
      </span>
    </button>`).join("");

  let current = -1;
  let visible = false;
  let userPaused = false;     // set only by the viewer (click, Pause button, native full-screen controls)

  function tryPlay() {
    if (reducedMotion || userPaused) return;
    const p = video.play();
    if (p && p.catch) p.catch(() => {});
  }

  function pauseQuietly() {
    if (!video.paused) video.pause();
  }

  function select(i, fromClick) {
    if (i === current) return;
    current = i;
    const c = CLIPS[i];
    thumbs.querySelectorAll(".case-thumb-card").forEach((b, j) => {
      b.classList.toggle("active", j === i);
      b.setAttribute("aria-selected", String(j === i));
    });
    pauseQuietly();
    video.poster = DIR + "depth_pro_2_" + c.id + ".jpg" + VER;
    video.src = src(c);
    video.setAttribute("aria-label", `${c.name}: input video and MEROS vs. official Depth Pro 2 depth, ${c.speed}x faster per frame on NVIDIA ${c.gpu}`);
    set("vdepthClip", `${c.name} &middot; <span class="nowrap">Depth Pro 2-H+</span> (BF16)`);
    set("vdepthMeros", `${c.meros} <span class="vdepth-unit">/ frame</span>`);
    set("vdepthMerosSub", `Clip average on one NVIDIA ${c.gpu}`);
    set("vdepthFa2", `${c.fa2} <span class="vdepth-unit">/ frame</span>`);
    set("vdepthFa2Sub", `Same frames on the same ${c.gpu}`);
    set("vdepthSpeed", `${c.speed}${mul} faster`);
    if (fromClick) userPaused = false;
    if (fromClick || visible) tryPlay();
  }

  // playback row: seek bar, clock, pause / play, full screen
  const seek = document.getElementById("vdepthSeek");
  const clock = document.getElementById("vdepthClock");
  const pauseBtn = document.getElementById("vdepthPauseBtn");
  const fullBtn = document.getElementById("vdepthFullBtn");
  const fmt = (t) => { t = Math.max(0, Math.floor(t || 0)); return Math.floor(t / 60) + ":" + String(t % 60).padStart(2, "0"); };
  let seeking = false;

  function syncState() {
    root.classList.toggle("is-paused", video.paused);
    if (pauseBtn) pauseBtn.textContent = video.paused ? "Play" : "Pause";
  }
  function syncTime() {
    const d = video.duration || 0;
    if (clock) clock.textContent = fmt(video.currentTime) + " / " + fmt(d);
    if (seek && !seeking) seek.value = d ? String(Math.round(1000 * video.currentTime / d)) : "0";
  }
  ["timeupdate", "loadedmetadata", "durationchange", "emptied"].forEach((ev) => video.addEventListener(ev, syncTime));
  ["play", "pause", "emptied"].forEach((ev) => video.addEventListener(ev, syncState));

  function toggle() {
    userPaused = !video.paused;
    if (userPaused) video.pause();
    else { const p = video.play(); if (p && p.catch) p.catch(() => {}); }
  }
  video.addEventListener("click", toggle);
  if (pauseBtn) pauseBtn.addEventListener("click", toggle);
  if (seek) {
    seek.addEventListener("input", () => {
      seeking = true;
      if (video.duration) video.currentTime = video.duration * Number(seek.value) / 1000;
    });
    ["change", "pointerup", "blur"].forEach((ev) => seek.addEventListener(ev, () => { seeking = false; }));
  }
  if (fullBtn) fullBtn.addEventListener("click", () => {
    if (video.requestFullscreen) video.requestFullscreen().catch(() => {});
    else if (video.webkitEnterFullscreen) video.webkitEnterFullscreen();
  });

  thumbs.addEventListener("click", (e) => {
    const b = e.target.closest(".case-thumb-card");
    if (b) select(Number(b.dataset.clip), true);
  });

  // in full screen the browser's own controls are shown; respect a pause / play made there
  const inFullscreen = () => (document.fullscreenElement || document.webkitFullscreenElement) === video;
  video.addEventListener("pause", () => { if (inFullscreen()) userPaused = true; });
  video.addEventListener("play", () => { if (inFullscreen()) userPaused = false; });

  select(0, false);

  if ("IntersectionObserver" in window) {
    new IntersectionObserver((entries) => {
      entries.forEach((en) => {
        visible = en.isIntersecting;
        if (visible) tryPlay(); else pauseQuietly();
      });
    }, { threshold: 0.35 }).observe(video);
  }
})();
