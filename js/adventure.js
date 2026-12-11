(() => {
  "use strict";

  const canvas = document.querySelector("#game");
  const ctx = canvas.getContext("2d");
  const W = canvas.width;
  const H = canvas.height;
  const keys = new Set();
  const player = { x: 82, y: 0, vy: 0, facing: 1, grounded: false, inBoat: false };
  const collectedParts = [false, false, false];
  const coins = [
    { x: 137, y: 401 }, { x: 230, y: 397 }, { x: 326, y: 405 },
    { x: 421, y: 401 }, { x: 516, y: 398 }, { x: 612, y: 405 },
    { x: 708, y: 401 }, { x: 785, y: 397 }
  ];
  const stars = Array.from({ length: 60 }, (_, i) => ({
    x: (i * 197 + 31) % W,
    y: (i * 97 + 17) % 260,
    size: 0.6 + (i % 5) * 0.3,
    phase: i * 0.71
  }));
  const forestPlatforms = [
    { x: 180, y: 374, w: 190, h: 16 },
    { x: 340, y: 302, w: 190, h: 16 },
    { x: 500, y: 230, w: 310, h: 16 }
  ];
  const state = {
    stage: 0,
    started: false,
    paused: false,
    coins: 0,
    boatStarted: false,
    diving: false,
    cottageOpen: false,
    toastTimer: 0,
    messageTimer: 0,
    endingTimer: 0,
    endingActive: false,
    diveTimer: 0,
    lastTime: 0,
    frame: 0,
    interaction: null,
    audio: null,
    sound: false
  };
  const el = {
    world: document.querySelector("#world-label"),
    mission: document.querySelector("#mission-name"),
    hint: document.querySelector("#mission-hint"),
    coins: document.querySelector("#coin-count"),
    partCount: document.querySelector("#part-count"),
    sceneIndex: document.querySelector("#scene-index"),
    sceneName: document.querySelector("#scene-name"),
    prompt: document.querySelector("#interaction-prompt"),
    toast: document.querySelector("#toast"),
    intro: document.querySelector("#intro-screen"),
    portfolio: document.querySelector("#portfolio-screen"),
    ending: document.querySelector("#ending-screen"),
    portfolioTitle: document.querySelector("#portfolio-title"),
    portfolioKicker: document.querySelector("#portfolio-kicker"),
    portfolioContent: document.querySelector("#portfolio-content")
  };

  const sceneData = [
    { world: "FOREST // EARTH", mission: "Climb the memory tree", hint: "Land on each leafy branch, then jump for the glowing part", index: "MISSION 01", name: "THE TREE OF MEMORIES" },
    { world: "SUNNYVALE // EARTH", mission: "Gather the village's stardust", hint: "Collect every coin, then visit the cottage", index: "MISSION 02", name: "THE COIN COLLECTOR" },
    { world: "BLUE // EARTH", mission: "Sail the ocean of creativity", hint: "Board the little boat and enjoy the ride to the glowing signal", index: "MISSION 03", name: "THE OCEAN OF CREATIVITY" }
  ];

  function showToast(message, duration = 2200) {
    el.toast.textContent = message;
    el.toast.classList.add("is-visible");
    state.toastTimer = duration;
  }

  function updateHud() {
    const scene = sceneData[state.stage];
    if (!scene) return;
    el.world.textContent = scene.world;
    el.mission.textContent = state.stage === 1 && state.coins < coins.length
      ? `Gather stardust · ${state.coins}/${coins.length}`
      : state.stage === 2 && state.boatStarted ? "A peaceful sail across the blue"
        : scene.mission;
    el.hint.textContent = state.stage === 1 && state.coins === coins.length
      ? "The cottage door is open—go talk to the villager"
      : state.stage === 2 && state.boatStarted ? "The glowing component is waiting beneath the waves"
        : scene.hint;
    el.coins.textContent = String(state.coins).padStart(2, "0");
    el.partCount.textContent = `${collectedParts.filter(Boolean).length} / 3`;
    collectedParts.forEach((collected, i) => {
      document.querySelector(`#part-${i}`).classList.toggle("is-collected", collected);
    });
    el.sceneIndex.textContent = scene.index;
    el.sceneName.textContent = scene.name;
  }

  function closeScreen(screen) {
    screen.classList.remove("is-visible");
    screen.setAttribute("aria-hidden", "true");
  }

  function openScreen(screen) {
    screen.classList.add("is-visible");
    screen.setAttribute("aria-hidden", "false");
    const focusTarget = screen.querySelector("button");
    if (focusTarget) focusTarget.focus({ preventScroll: true });
  }

  function startGame() {
    closeScreen(el.intro);
    state.started = true;
    player.x = 82;
    player.y = 420;
    updateHud();
    showToast("A gentle crash... Nova needs three ship parts!", 3000);
    window.setTimeout(() => {
      if (state.started && state.stage === 0) showToast("The first signal is high in the tree. Jump up!", 2600);
    }, 3100);
    canvas.focus({ preventScroll: true });
  }

  function setStage(stage) {
    state.stage = stage;
    state.paused = false;
    state.interaction = null;
    player.x = 58;
    player.vy = 0;
    player.inBoat = false;
    state.diving = false;
    state.diveTimer = 0;
    state.endingActive = false;
    player.y = stage === 2 ? 365 : 420;
    state.boatStarted = false;
    state.cottageOpen = false;
    coins.forEach((coin) => { coin.taken = false; });
    updateHud();
    if (stage === 1) showToast("The villager needs 8 stardust coins to open the cottage.", 2800);
    if (stage === 2) showToast("The little boat is waiting by the shore.", 2400);
  }

  function showPortfolio(partIndex) {
    state.paused = true;
    const title = ["The Galaxy of Memories", "The Solar System of Me", "The Creative Universe"][partIndex];
    const template = document.querySelector(`#${["home", "about", "projects"][partIndex]}-template`);
    el.portfolioTitle.textContent = partIndex === 2 ? "THREE COMPONENTS COLLECTED!" : title;
    el.portfolioKicker.textContent = partIndex === 2 ? "MISSION 03 COMPLETE · THE SHIP CAN GO HOME" : `SHIP PART ${partIndex + 1} RECOVERED`;
    el.portfolioContent.replaceChildren(template.content.cloneNode(true));
    openScreen(el.portfolio);
    showToast(["FIRST COMPONENT FOUND!", "SECOND COMPONENT FOUND!", "THREE COMPONENTS COLLECTED!"][partIndex], 3200);
  }

  function continueAdventure() {
    closeScreen(el.portfolio);
    if (state.stage < 2) {
      setStage(state.stage + 1);
      canvas.focus({ preventScroll: true });
    } else {
      state.paused = true;
      state.endingTimer = 0;
      state.endingActive = true;
      showToast("RETURNING TO THE CRASH SITE...", 3200);
    }
  }

  function completePart(index) {
    if (collectedParts[index]) return;
    collectedParts[index] = true;
    updateHud();
    playTone(680, 0.16);
    showPortfolio(index);
  }

  function interact() {
    if (!state.started || state.paused) return;
    if (state.stage === 0 && state.interaction === "forest-part") {
      completePart(0);
      return;
    }
    if (state.stage === 1 && state.interaction === "village") {
      if (state.coins < coins.length) {
        showToast(`The villager needs ${coins.length - state.coins} more coins.`);
        return;
      }
      state.cottageOpen = true;
      showToast("The cottage door swings open...");
      window.setTimeout(() => {
        if (state.stage === 1 && !collectedParts[1]) {
          showToast("A gift from the village!", 1800);
          window.setTimeout(() => completePart(1), 900);
        }
      }, 900);
      return;
    }
    if (state.stage === 2 && state.interaction === "boat") {
      player.inBoat = true;
      state.boatStarted = true;
      player.x = 155;
      player.y = 365;
      updateHud();
      showToast("All aboard. Let the ocean carry Nova to the signal.", 2600);
    }
  }

  function playTone(frequency, duration) {
    if (!state.sound) return;
    try {
      if (!state.audio) state.audio = new window.AudioContext();
      const oscillator = state.audio.createOscillator();
      const gain = state.audio.createGain();
      oscillator.type = "sine";
      oscillator.frequency.value = frequency;
      gain.gain.setValueAtTime(0.055, state.audio.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, state.audio.currentTime + duration);
      oscillator.connect(gain);
      gain.connect(state.audio.destination);
      oscillator.start();
      oscillator.stop(state.audio.currentTime + duration);
    } catch (error) {
      console.warn("Sound playback is unavailable.", error);
    }
  }

  function roundRect(x, y, w, h, r, color) {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, r);
    ctx.fill();
  }

  function drawBackground() {
    const gradient = ctx.createLinearGradient(0, 0, 0, H);
    if (state.stage === 0) {
      gradient.addColorStop(0, "#413267");
      gradient.addColorStop(0.55, "#8b6991");
      gradient.addColorStop(1, "#e29c97");
    } else if (state.stage === 1) {
      gradient.addColorStop(0, "#5e8cc2");
      gradient.addColorStop(0.6, "#aed3ca");
      gradient.addColorStop(1, "#f5d6a0");
    } else {
      gradient.addColorStop(0, "#4e80ae");
      gradient.addColorStop(0.54, "#80c9d4");
      gradient.addColorStop(1, "#37a3b6");
    }
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, W, H);

    if (state.stage === 0) {
      ctx.fillStyle = "#ffdfad";
      ctx.beginPath();
      ctx.arc(772, 104, 49, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#ffedc5";
      ctx.globalAlpha = 0.22;
      ctx.beginPath();
      ctx.arc(772, 104, 69, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = 1;
      drawHill(0, 380, 240, 80, "#7b927f");
      drawHill(240, 364, 275, 97, "#618776");
      drawHill(580, 381, 215, 72, "#567965");
    } else if (state.stage === 1) {
      ctx.fillStyle = "#fff1bd";
      ctx.beginPath();
      ctx.arc(770, 98, 43, 0, Math.PI * 2);
      ctx.fill();
      drawHill(-20, 302, 300, 75, "#91b58d");
      drawHill(350, 297, 340, 92, "#79a787");
      drawHill(700, 305, 290, 76, "#87ad84");
      drawCloud(140, 92, 0.85);
      drawCloud(500, 140, 0.68);
    } else {
      ctx.fillStyle = "#ffeab2";
      ctx.beginPath();
      ctx.arc(750, 94, 40, 0, Math.PI * 2);
      ctx.fill();
      drawCloud((124 + state.frame * .18) % (W + 100) - 40, 99, 0.85);
      drawCloud((420 + state.frame * .11) % (W + 120) - 50, 73, 0.65);
      drawHill(-35, 327, 260, 74, "#628c8b");
      drawHill(680, 319, 360, 77, "#5c8986");
      drawHill(95, 335, 170, 45, "#729f92");
    }

    stars.forEach((star) => {
      const flicker = 0.35 + (Math.sin(state.frame * 0.04 + star.phase) + 1) * 0.24;
      ctx.globalAlpha = state.stage === 0 ? flicker : flicker * 0.35;
      ctx.fillStyle = "#fff9dc";
      ctx.beginPath();
      ctx.arc(star.x, star.y, star.size, 0, Math.PI * 2);
      ctx.fill();
    });
    ctx.globalAlpha = 1;
  }

  function drawHill(x, y, width, height, color) {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.ellipse(x + width / 2, y + height / 2, width / 2, height / 2, 0, Math.PI, 0);
    ctx.lineTo(x + width, H);
    ctx.lineTo(x, H);
    ctx.closePath();
    ctx.fill();
  }

  function drawCloud(x, y, scale) {
    ctx.fillStyle = "#ffffff9a";
    ctx.beginPath();
    ctx.ellipse(x, y + 8 * scale, 38 * scale, 12 * scale, 0, 0, Math.PI * 2);
    ctx.ellipse(x - 16 * scale, y + 2 * scale, 17 * scale, 15 * scale, 0, 0, Math.PI * 2);
    ctx.ellipse(x + 4 * scale, y - 5 * scale, 22 * scale, 21 * scale, 0, 0, Math.PI * 2);
    ctx.ellipse(x + 23 * scale, y + 3 * scale, 17 * scale, 14 * scale, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  function drawGround() {
    if (state.stage === 0) {
      const ground = ctx.createLinearGradient(0, 418, 0, H);
      ground.addColorStop(0, "#659172");
      ground.addColorStop(1, "#365d58");
      ctx.fillStyle = ground;
      ctx.fillRect(0, 430, W, 70);
      ctx.fillStyle = "#9bc58a";
      ctx.fillRect(0, 430, W, 7);
      drawTree();
      forestPlatforms.forEach((platform) => {
        roundRect(platform.x, platform.y, platform.w, platform.h, 8, "#785a54");
        roundRect(platform.x, platform.y, platform.w, 6, 4, "#a8c277");
        for (let i = 0; i < 5; i++) {
          ctx.fillStyle = i % 2 ? "#527c60" : "#79a76d";
          ctx.beginPath();
          ctx.arc(platform.x + 10 + i * (platform.w - 20) / 4, platform.y - 5, 9, Math.PI, 0);
          ctx.fill();
        }
      });
      drawFlower(93, 425, "#f2a4c8");
      drawFlower(362, 425, "#ffdc8a");
      drawMushroom(570, 426);
      drawMushroom(890, 426);
    } else if (state.stage === 1) {
      ctx.fillStyle = "#b9a277";
      ctx.fillRect(0, 424, W, 76);
      ctx.fillStyle = "#80a77b";
      ctx.fillRect(0, 424, W, 10);
      ctx.fillStyle = "#ddc392";
      ctx.beginPath();
      ctx.moveTo(0, 468);
      ctx.quadraticCurveTo(470, 450, W, 470);
      ctx.lineTo(W, 500);
      ctx.lineTo(0, 500);
      ctx.fill();
      drawCottage();
      drawVillager();
      drawFlower(75, 424, "#ef9bb5");
      drawFlower(856, 422, "#ffe08a");
      drawFlower(900, 425, "#c8a4ed");
    } else {
      drawOcean();
      drawIsland();
      drawIsland(222, 348, 58, 13);
      drawBoat();
      drawFish();
    }
  }

  function drawTree() {
    ctx.fillStyle = "#684e4b";
    ctx.beginPath();
    ctx.moveTo(540, 433);
    ctx.lineTo(569, 142);
    ctx.lineTo(614, 132);
    ctx.lineTo(635, 433);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = "#785755";
    ctx.lineWidth = 18;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(583, 258);
    ctx.quadraticCurveTo(507, 209, 458, 153);
    ctx.moveTo(595, 212);
    ctx.quadraticCurveTo(691, 168, 751, 126);
    ctx.moveTo(563, 313);
    ctx.quadraticCurveTo(454, 289, 381, 245);
    ctx.stroke();
    const leaves = [[520,142,76],[599,126,87],[465,176,58],[697,139,71],[757,112,58],[383,227,48],[475,228,53],[665,201,57],[554,94,58],[637,84,53]];
    leaves.forEach(([x,y,r], i) => {
      ctx.fillStyle = ["#6e9a73","#7ea978","#89b27d","#628e73"][i % 4];
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#c0db8a2c";
      ctx.beginPath();
      ctx.arc(x - r * .28, y - r * .25, r * .45, 0, Math.PI * 2);
      ctx.fill();
    });
  }

  function drawFlower(x, y, color) {
    ctx.strokeStyle = "#55835e";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x, y - 17);
    ctx.stroke();
    ctx.fillStyle = color;
    for (let i = 0; i < 5; i++) {
      const angle = (i / 5) * Math.PI * 2;
      ctx.beginPath();
      ctx.arc(x + Math.cos(angle) * 5, y - 20 + Math.sin(angle) * 5, 4, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = "#ffe795";
    ctx.beginPath();
    ctx.arc(x, y - 20, 3, 0, Math.PI * 2);
    ctx.fill();
  }

  function drawMushroom(x, y) {
    ctx.fillStyle = "#fff0d6";
    roundRect(x - 5, y - 18, 10, 18, 4, "#fff0d6");
    ctx.fillStyle = "#dd7b8e";
    ctx.beginPath();
    ctx.ellipse(x, y - 19, 13, 8, 0, Math.PI, 0);
    ctx.fill();
  }

  function drawCottage() {
    ctx.fillStyle = "#f4d5a5";
    ctx.fillRect(715, 302, 160, 122);
    ctx.fillStyle = "#b66e64";
    ctx.beginPath();
    ctx.moveTo(693, 311);
    ctx.lineTo(794, 241);
    ctx.lineTo(897, 311);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = "#ffdb8d";
    ctx.fillRect(740, 330, 31, 33);
    ctx.fillRect(817, 330, 31, 33);
    if (state.cottageOpen) {
      ctx.fillStyle = "#4d3d50";
      ctx.fillRect(778, 356, 37, 68);
      ctx.save();
      ctx.translate(780, 356);
      ctx.rotate(-0.55);
      ctx.fillStyle = "#8c5d62";
      ctx.fillRect(0, 0, 37, 68);
      ctx.restore();
    } else {
      ctx.fillStyle = "#8c5d62";
      ctx.fillRect(778, 356, 37, 68);
    }
    ctx.fillStyle = "#edc773";
    ctx.beginPath();
    ctx.arc(806, 391, 3, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#fff4cf";
    ctx.fillRect(784, 278, 20, 20);
    ctx.fillStyle = "#754b4e";
    ctx.fillRect(780, 295, 28, 8);
    ctx.fillStyle = "#8e5d52";
    ctx.fillRect(903, 369, 6, 55);
    ctx.fillStyle = "#d9c199";
    ctx.fillRect(891, 367, 30, 7);
  }

  function drawVillager() {
    const x = 672;
    const y = 420;
    ctx.fillStyle = "#725490";
    roundRect(x - 14, y - 43, 28, 39, 10, "#725490");
    ctx.fillStyle = "#efc49e";
    ctx.beginPath();
    ctx.arc(x, y - 53, 14, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#523b67";
    ctx.beginPath();
    ctx.arc(x, y - 59, 15, Math.PI, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#47364f";
    ctx.fillRect(x - 5, y - 54, 2, 3);
    ctx.fillRect(x + 4, y - 54, 2, 3);
  }

  function drawOcean() {
    const surface = 384;
    const water = ctx.createLinearGradient(0, surface, 0, H);
    water.addColorStop(0, "#37b4c1");
    water.addColorStop(.55, "#247f9e");
    water.addColorStop(1, "#204c78");
    ctx.fillStyle = water;
    ctx.fillRect(0, surface, W, H - surface);
    for (let i = 0; i < 13; i++) {
      const x = (i * 91 + state.frame * (i % 2 ? .35 : -.28) + W) % W;
      const y = 393 + (i % 5) * 19;
      ctx.globalAlpha = .23 + (i % 3) * .07;
      ctx.strokeStyle = i % 2 ? "#c9ffff" : "#83ebdf";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.ellipse(x, y, 23 + (i % 4) * 7, 3, 0, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
    ctx.fillStyle = "#e7c89a";
    ctx.beginPath();
    ctx.moveTo(0, 363);
    ctx.quadraticCurveTo(110, 371, 226, 387);
    ctx.lineTo(226, H);
    ctx.lineTo(0, H);
    ctx.fill();
  }

  function drawIsland(centerX = 828, topY = 330, width = 143, height = 28) {
    ctx.fillStyle = "#65816b";
    ctx.beginPath();
    ctx.ellipse(centerX, topY, width, height, 0, Math.PI, 0);
    ctx.fill();
    ctx.fillStyle = "#879c6e";
    ctx.beginPath();
    ctx.ellipse(centerX, topY - 1, width - 1, height - 3, 0, Math.PI, 0);
    ctx.fill();
    for (let i = 0; i < (width < 80 ? 2 : 5); i++) {
      const x = centerX - width * .44 + i * (width * .22);
      ctx.fillStyle = i % 2 ? "#775b4c" : "#6f8d60";
      ctx.fillRect(x, topY - height - 16 + (i % 2) * 7, 5, height + 14);
      ctx.fillStyle = "#65956f";
      ctx.beginPath();
      ctx.arc(x + 2, topY - height - 18 + (i % 2) * 7, width < 80 ? 11 : 17, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  function drawBoat() {
    const bob = Math.sin(state.frame * .08) * 2;
    if (!state.boatStarted) {
      ctx.fillStyle = "#805344";
      ctx.beginPath();
      ctx.moveTo(97, 366 + bob);
      ctx.lineTo(206, 366 + bob);
      ctx.lineTo(188, 395 + bob);
      ctx.lineTo(116, 395 + bob);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = "#dfbd87";
      ctx.fillRect(122, 369 + bob, 57, 7);
      return;
    }
    const boatX = player.x - 25;
    ctx.save();
    ctx.translate(boatX, bob);
    ctx.fillStyle = "#805344";
    ctx.beginPath();
    ctx.moveTo(-53, 368);
    ctx.lineTo(66, 368);
    ctx.lineTo(48, 397);
    ctx.lineTo(-34, 397);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = "#dfbd87";
    ctx.fillRect(-31, 371, 69, 7);
    ctx.restore();
  }

  function drawFish() {
    for (let i = 0; i < 5; i++) {
      const x = (i * 211 + state.frame * (i % 2 ? .65 : -.48) + W * 2) % (W + 80) - 40;
      const y = 418 + (i % 3) * 23;
      ctx.save();
      ctx.translate(x, y + Math.sin(state.frame * .06 + i) * 3);
      if (i % 2) ctx.scale(-1, 1);
      ctx.fillStyle = i % 2 ? "#9de9dd" : "#ffd58f";
      ctx.beginPath();
      ctx.ellipse(0, 0, 9, 4, 0, 0, Math.PI * 2);
      ctx.moveTo(-8, 0);
      ctx.lineTo(-14, -5);
      ctx.lineTo(-14, 5);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = "#173b66";
      ctx.beginPath();
      ctx.arc(4, -1, 1, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }

  function drawCoin(x, y) {
    const spin = Math.abs(Math.cos(state.frame * .045 + x)) * .45 + .55;
    ctx.save();
    ctx.translate(x, y + Math.sin(state.frame * .06 + x) * 3);
    ctx.scale(spin, 1);
    ctx.fillStyle = "#fff1a7";
    ctx.beginPath();
    ctx.arc(0, 0, 11, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#f4b745";
    ctx.beginPath();
    ctx.arc(0, 0, 7, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#fff5cc";
    ctx.font = "bold 11px sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText("✦", 0, 0);
    ctx.restore();
  }

  function drawPart(x, y, glow = 0.3) {
    ctx.save();
    ctx.translate(x, y + Math.sin(state.frame * .05) * 4);
    ctx.globalAlpha = glow;
    ctx.fillStyle = "#fff7bb";
    ctx.beginPath();
    ctx.arc(0, 0, 28 + Math.sin(state.frame * .04) * 3, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;
    ctx.rotate(state.frame * .012);
    ctx.fillStyle = "#fff2a1";
    ctx.beginPath();
    ctx.moveTo(0, -19);
    ctx.lineTo(5, -5);
    ctx.lineTo(19, 0);
    ctx.lineTo(5, 5);
    ctx.lineTo(0, 19);
    ctx.lineTo(-5, 5);
    ctx.lineTo(-19, 0);
    ctx.lineTo(-5, -5);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = "#fff";
    ctx.lineWidth = 1;
    ctx.stroke();
    ctx.restore();
  }

  function drawAlien() {
    const x = player.x;
    const y = player.y;
    const bob = player.grounded && Math.abs(player.vy) < .1 ? Math.sin(state.frame * .12) * 2 : 0;
    ctx.save();
    ctx.translate(x, y + bob);
    ctx.scale(player.facing, 1);
    ctx.fillStyle = "#533a69aa";
    ctx.beginPath();
    ctx.ellipse(0, 1, player.inBoat ? 25 : 17, 4, 0, 0, Math.PI * 2);
    ctx.fill();
    if (player.inBoat) {
      ctx.fillStyle = "#f87fc4";
      ctx.beginPath();
      ctx.ellipse(0, -29, 17, 21, 0, 0, Math.PI * 2);
      ctx.fill();
      drawAlienFace();
    } else {
      const walk = player.grounded ? Math.sin(state.frame * .21) * (keys.has("ArrowLeft") || keys.has("KeyA") || keys.has("ArrowRight") || keys.has("KeyD") ? 4 : 1) : 0;
      ctx.strokeStyle = "#de66ac";
      ctx.lineWidth = 6;
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.moveTo(-6, -8);
      ctx.lineTo(-8 + walk, 0);
      ctx.moveTo(6, -8);
      ctx.lineTo(8 - walk, 0);
      ctx.stroke();
      ctx.fillStyle = "#f87fc4";
      ctx.beginPath();
      ctx.ellipse(0, -25, 20, 25, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = "#ffb9e3";
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(0, -48);
      ctx.lineTo(0, -57);
      ctx.stroke();
      ctx.fillStyle = "#fff0a7";
      ctx.beginPath();
      ctx.arc(0, -59, 4, 0, Math.PI * 2);
      ctx.fill();
      drawAlienFace();
      ctx.strokeStyle = "#f87fc4";
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.moveTo(-16, -30);
      ctx.quadraticCurveTo(-25, -24 + Math.sin(state.frame * .12) * 4, -26, -18);
      ctx.moveTo(16, -30);
      ctx.quadraticCurveTo(25, -24 - Math.sin(state.frame * .12) * 4, 26, -18);
      ctx.stroke();
    }
    ctx.restore();
    if (state.diving) {
      for (let i = 0; i < 5; i++) {
        ctx.globalAlpha = .7 - i * .1;
        ctx.fillStyle = "#d8ffff";
        ctx.beginPath();
        ctx.arc(x + Math.sin(state.frame * .08 + i) * 10, y - 28 - i * 15, 2 + i % 2, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
    }
  }

  function drawAlienFace() {
    ctx.fillStyle = "#30243d";
    ctx.beginPath();
    ctx.ellipse(-7, -31, 3.2, 5.2, 0, 0, Math.PI * 2);
    ctx.ellipse(7, -31, 3.2, 5.2, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#fff";
    ctx.beginPath();
    ctx.arc(-8, -33, 1.2, 0, Math.PI * 2);
    ctx.arc(6, -33, 1.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = "#a94279";
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.arc(0, -24, 4, .18, Math.PI - .18);
    ctx.stroke();
  }

  function movePlayer(delta) {
    if (!state.started || state.paused) return;
    const left = keys.has("ArrowLeft") || keys.has("KeyA");
    const right = keys.has("ArrowRight") || keys.has("KeyD");
    const speed = 3.6;
    if (left) { player.x -= speed * delta; player.facing = -1; }
    if (right) { player.x += speed * delta; player.facing = 1; }
    player.x = Math.max(22, Math.min(W - 22, player.x));
    if ((keys.has("Space") || keys.has("ArrowUp") || keys.has("KeyW")) && player.grounded && !player.inBoat) {
      player.vy = -11.8;
      player.grounded = false;
      playTone(320, .07);
    }

    if (!player.inBoat) {
      const previousY = player.y;
      player.vy += .54 * delta;
      player.y += player.vy * delta;
      let floor = state.stage === 2 ? 364 : 430;
      if (state.stage === 0) {
        forestPlatforms.forEach((platform) => {
          const inX = player.x + 10 > platform.x && player.x - 10 < platform.x + platform.w;
          if (inX && previousY <= platform.y && player.y >= platform.y && player.vy >= 0) {
            floor = Math.min(floor, platform.y);
          }
        });
      }
      if (player.y >= floor) {
        player.y = floor;
        player.vy = 0;
        player.grounded = true;
      } else {
        player.grounded = false;
      }
    } else {
      const up = keys.has("ArrowUp") || keys.has("KeyW");
      const down = keys.has("ArrowDown") || keys.has("KeyS");
      player.x += 1.25 * delta;
      if (up) player.y -= 2.8 * delta;
      if (down) player.y += 2.8 * delta;
      if (!up && !down) player.y += (365 - player.y) * .025 * delta;
      player.y = Math.max(316, Math.min(374, player.y));
      player.x = Math.min(W - 70, player.x);
      player.grounded = true;
      if (player.x >= 790) {
        player.inBoat = false;
        state.diving = true;
        state.diveTimer = 0;
        state.paused = true;
        player.y = 374;
        showToast("Nova slips from the boat and dives for the glowing part...", 1800);
      }
    }
  }

  function checkInteractions() {
    let prompt = "";
    state.interaction = null;
    if (state.stage === 0 && !collectedParts[0] && player.x > 766 && player.y < 232) {
      state.interaction = "forest-part";
      prompt = "Press E to collect the forest component";
    } else if (state.stage === 1 && player.x > 635 && player.x < 900 && player.y >= 400) {
      state.interaction = "village";
      prompt = state.coins < coins.length ? `The villager needs ${coins.length} coins · ${state.coins}/${coins.length}` : "Press E to visit the cottage";
    } else if (state.stage === 2 && !player.inBoat && player.x > 90 && player.x < 230 && player.y >= 340) {
      state.interaction = "boat";
      prompt = "Press E to hop in the boat";
    }

    el.prompt.textContent = prompt;
    el.prompt.classList.toggle("is-visible", Boolean(prompt));
  }

  function collectCoins() {
    if (state.stage !== 1 || state.paused) return;
    coins.forEach((coin) => {
      if (!coin.taken && Math.hypot(player.x - coin.x, player.y - coin.y) < 38) {
        coin.taken = true;
        state.coins += 1;
        updateHud();
        playTone(880, .09);
        if (state.coins === coins.length) showToast("All the stardust! The cottage door is open.");
      }
    });
  }

  function drawWorld() {
    drawBackground();
    drawGround();
    if (state.stage === 1) {
      coins.forEach((coin) => { if (!coin.taken) drawCoin(coin.x, coin.y); });
    }
    if (state.stage === 0 && !collectedParts[0]) drawPart(804, 184);
    if (state.stage === 1 && !collectedParts[1]) {
      ctx.fillStyle = "#efb0da";
      ctx.font = "12px sans-serif";
      ctx.fillText("✦", 672, 345 + Math.sin(state.frame * .06) * 3);
    }
    if (state.stage === 2 && !collectedParts[2]) drawPart(815, 430, 0.78);
    drawAlien();
  }

  function drawEnding(delta) {
    state.endingTimer += delta * 16.67;
    const time = state.endingTimer;
    if (time < 3900) {
      drawReassembly(time);
      drawCinematicCaption("REASSEMBLING THE SHIP", "Three signals. One journey home.");
    } else if (time < 8800) {
      const progress = Math.min(1, (time - 3900) / 4900);
      drawTakeoff(progress, time);
      const countdown = time < 4700 ? "3" : time < 5500 ? "2" : time < 6300 ? "1" : time < 7000 ? "IGNITION" : "LIFT OFF";
      drawCinematicCaption(countdown, time < 7000 ? "Home is calling." : "Through the clouds and into the stars.");
    } else if (time < 13200) {
      const progress = (time - 8800) / 4400;
      drawGalaxyFlight(progress, time);
      drawCinematicCaption("ACROSS THE GALAXY", "A familiar light is waiting ahead.");
    } else if (time < 18000) {
      const progress = Math.min(1, (time - 13200) / 4800);
      drawHomecoming(progress, time);
      drawCinematicCaption(progress < .62 ? "HOME PLANET IN RANGE" : "MISSION COMPLETED!", progress < .62 ? "A safe landing on a world of pink skies." : "Finally, I'm home!");
    } else {
      state.endingActive = false;
      openScreen(el.ending);
    }
  }

  function drawCinematicCaption(title, subtitle) {
    ctx.save();
    ctx.textAlign = "center";
    ctx.shadowColor = "#141027";
    ctx.shadowBlur = 12;
    ctx.fillStyle = "#fff3c7";
    ctx.font = "600 19px sans-serif";
    ctx.fillText(title, W / 2, 45);
    ctx.fillStyle = "#f3e8ff";
    ctx.font = "13px sans-serif";
    ctx.fillText(subtitle, W / 2, 66);
    ctx.restore();
  }

  function drawCinematicShip(x, y, scale, assembly, flame = false) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(scale, scale);
    ctx.shadowColor = "#ff9edc";
    ctx.shadowBlur = 18 + Math.sin(state.frame * .16) * 5;
    if (assembly > .72) {
      ctx.fillStyle = "#68e5ed";
      ctx.beginPath();
      ctx.ellipse(-31, 7, 23 * Math.min(1, (assembly - .72) * 3.5), 7, -.16, 0, Math.PI * 2);
      ctx.ellipse(31, 7, 23 * Math.min(1, (assembly - .72) * 3.5), 7, .16, 0, Math.PI * 2);
      ctx.fill();
    }
    if (assembly > .4) {
      ctx.fillStyle = "#ffe6f4";
      ctx.beginPath();
      ctx.ellipse(0, 6, 28, 12, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#b989d4";
      ctx.beginPath();
      ctx.ellipse(0, 9, 20, 7, 0, 0, Math.PI * 2);
      ctx.fill();
    } else {
      ctx.strokeStyle = "#ffc2e4";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.ellipse(0, 7, 25, 10, 0, .1, Math.PI * 1.8);
      ctx.stroke();
    }
    if (assembly > .12) {
      ctx.fillStyle = "#fff3d4";
      ctx.beginPath();
      ctx.ellipse(0, -2, 14, 14, 0, Math.PI, 0);
      ctx.fill();
      ctx.fillStyle = "#8ce9f0";
      ctx.beginPath();
      ctx.ellipse(0, -3, 10, 8, 0, Math.PI, 0);
      ctx.fill();
      if (assembly > .85) {
        ctx.fillStyle = "#f87fc4";
        ctx.beginPath();
        ctx.ellipse(0, -5, 5, 6, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = "#35213f";
        ctx.beginPath();
        ctx.arc(-2, -6, .8, 0, Math.PI * 2);
        ctx.arc(2, -6, .8, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    if (assembly > .9 || flame) {
      ctx.fillStyle = "#ffdc8d";
      ctx.beginPath();
      ctx.moveTo(-7, 15);
      ctx.quadraticCurveTo(0, 31 + Math.sin(state.frame * .25) * 5, 7, 15);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = "#81edff";
      ctx.beginPath();
      ctx.moveTo(-3, 16);
      ctx.quadraticCurveTo(0, 26, 3, 16);
      ctx.fill();
    }
    ctx.restore();
  }

  function drawReassembly(time) {
    const sky = ctx.createLinearGradient(0, 0, 0, H);
    sky.addColorStop(0, "#37305e");
    sky.addColorStop(.58, "#96668f");
    sky.addColorStop(1, "#e29c97");
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, W, H);
    stars.forEach((star) => {
      ctx.globalAlpha = .5 + Math.sin(state.frame * .08 + star.phase) * .25;
      ctx.fillStyle = "#fff2d6";
      ctx.fillRect(star.x, star.y, star.size + 1, star.size + 1);
    });
    ctx.globalAlpha = 1;
    drawHill(-30, 365, 470, 160, "#6d897a");
    drawHill(420, 350, 520, 175, "#4e756d");
    ctx.fillStyle = "#42695e";
    ctx.fillRect(0, 430, W, 70);
    ctx.fillStyle = "#97b98a";
    ctx.fillRect(0, 430, W, 7);
    drawTree();

    const shipX = 490;
    const shipY = 388;
    const assembly = Math.min(1, Math.max(0, (time - 350) / 2850));
    drawCinematicShip(shipX, shipY, 1.35, assembly, assembly > .86);
    const starts = [[190, 160], [475, 120], [785, 174]];
    const targets = [[-31, 7], [0, -2], [31, 7]];
    starts.forEach(([startX, startY], index) => {
      const progress = Math.max(0, Math.min(1, (time - 250 - index * 720) / 720));
      if (progress < 1) {
        const eased = 1 - Math.pow(1 - progress, 3);
        const target = targets[index];
        const x = startX + (shipX + target[0] * 1.35 - startX) * eased;
        const y = startY + (shipY + target[1] * 1.35 - startY) * eased;
        drawPart(x, y, .65);
        if (progress > .78) {
          ctx.globalAlpha = (progress - .78) * 4;
          ctx.fillStyle = "#fff7bb";
          ctx.beginPath();
          ctx.arc(x, y, 14 + Math.sin(state.frame * .3) * 3, 0, Math.PI * 2);
          ctx.fill();
          ctx.globalAlpha = 1;
        }
      } else {
        ctx.save();
        ctx.translate(shipX + targets[index][0] * 1.35, shipY + targets[index][1] * 1.35);
        ctx.globalAlpha = Math.min(.9, (time - (900 + index * 720)) / 500);
        ctx.strokeStyle = "#fff4a8";
        ctx.lineWidth = 2;
        for (let spark = 0; spark < 4; spark++) {
          const angle = state.frame * .12 + spark * Math.PI / 2;
          ctx.beginPath();
          ctx.moveTo(Math.cos(angle) * 10, Math.sin(angle) * 10);
          ctx.lineTo(Math.cos(angle) * (18 + spark * 2), Math.sin(angle) * (18 + spark * 2));
          ctx.stroke();
        }
        ctx.restore();
        ctx.globalAlpha = 1;
      }
    });
    if (assembly > .82) drawEndingAlien(430, 410, .75, false);
  }

  function drawTakeoff(progress, time) {
    const sky = ctx.createLinearGradient(0, 0, 0, H);
    sky.addColorStop(0, "#24345d");
    sky.addColorStop(.6, "#7799c0");
    sky.addColorStop(1, "#f5b5bc");
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, W, H);
    for (let i = 0; i < 9; i++) {
      const x = (i * 137 + state.frame * (i % 2 ? .5 : -.35) + W) % W;
      const y = ((i * 71 + state.frame * 1.6) % 600) - 60;
      drawCloud(x, y, .55 + (i % 3) * .16);
    }
    const landY = 385 + progress * 260;
    if (landY < H) {
      ctx.fillStyle = "#577a71";
      ctx.fillRect(0, landY, W, H - landY);
    }
    const travel = Math.min(1, progress / .55);
    const shipY = 365 - travel * 260;
    drawCinematicShip(490, shipY, 1.35, 1, time > 6900);
    if (progress > .42) {
      const alpha = (progress - .42) * 1.5;
      ctx.globalAlpha = Math.min(.95, alpha);
      stars.forEach((star) => {
        ctx.fillStyle = "#fff";
        ctx.beginPath();
        ctx.arc(star.x, star.y, star.size + 1, 0, Math.PI * 2);
        ctx.fill();
      });
      ctx.globalAlpha = 1;
    }
  }

  function drawGalaxyFlight(progress, time) {
    const space = ctx.createLinearGradient(0, 0, W, H);
    space.addColorStop(0, "#11152f");
    space.addColorStop(.55, "#291b4b");
    space.addColorStop(1, "#151d3e");
    ctx.fillStyle = space;
    ctx.fillRect(0, 0, W, H);
    ctx.globalAlpha = .22;
    ctx.fillStyle = "#9c59bc";
    ctx.beginPath();
    ctx.ellipse(490, 260, 310, 100, -.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#50a9d0";
    ctx.beginPath();
    ctx.ellipse(275, 170, 170, 55, .4, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;
    stars.forEach((star) => {
      const x = (star.x - state.frame * (1.4 + star.size)) % W;
      ctx.globalAlpha = .35 + (Math.sin(state.frame * .08 + star.phase) + 1) * .3;
      ctx.fillStyle = "#fff";
      ctx.beginPath();
      ctx.arc((x + W) % W, star.y + (star.y % 190), star.size + .4, 0, Math.PI * 2);
      ctx.fill();
    });
    ctx.globalAlpha = 1;
    [[185, 140, 37, "#df9b8a"], [773, 360, 65, "#6c7cdf"], [620, 108, 22, "#f0c88b"]].forEach(([x, y, radius, color], index) => {
      ctx.fillStyle = color;
      ctx.globalAlpha = .85;
      ctx.beginPath();
      ctx.arc(x, y, radius, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = .2;
      ctx.beginPath();
      ctx.arc(x - 9, y - 10, radius * .72, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = 1;
      if (index === 1) {
        ctx.strokeStyle = "#b9c9ff88";
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.ellipse(x, y, radius + 16, 12, -.18, 0, Math.PI * 2);
        ctx.stroke();
      }
    });
    const x = 95 + progress * 470;
    const y = 320 - progress * 145 + Math.sin(time * .005) * 8;
    drawCinematicShip(x, y, 1.12, 1, true);
  }

  function drawHomecoming(progress, time) {
    const sky = ctx.createLinearGradient(0, 0, 0, H);
    sky.addColorStop(0, "#30234e");
    sky.addColorStop(.55, "#bd739e");
    sky.addColorStop(1, "#ffc99e");
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, W, H);
    stars.forEach((star) => {
      ctx.globalAlpha = .4;
      ctx.fillStyle = "#fff3cf";
      ctx.fillRect(star.x, star.y, star.size, star.size);
    });
    ctx.globalAlpha = 1;
    const planetX = 690;
    const planetY = 360;
    const planetRadius = 95 + progress * 125;
    const planet = ctx.createRadialGradient(planetX - 40, planetY - 55, 10, planetX, planetY, planetRadius);
    planet.addColorStop(0, "#ffd7f0");
    planet.addColorStop(.55, "#ee90c1");
    planet.addColorStop(1, "#9d579d");
    ctx.fillStyle = planet;
    ctx.beginPath();
    ctx.arc(planetX, planetY, planetRadius, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = .4;
    ctx.fillStyle = "#ffe4be";
    ctx.beginPath();
    ctx.ellipse(planetX, planetY + planetRadius * .55, planetRadius * .9, planetRadius * .22, -.12, Math.PI, 0);
    ctx.fill();
    ctx.globalAlpha = 1;
    const landed = progress > .72;
    const shipX = landed ? 635 : 200 + progress * 600;
    const shipY = landed ? 354 : 185 + progress * 225;
    drawCinematicShip(shipX, shipY, landed ? 1.35 : 1.2, 1, !landed);
    if (landed) {
      const exit = Math.min(1, (progress - .72) / .18);
      drawEndingAlien(650 + exit * 30, 375 + exit * 23, .15 + exit * .85, true);
    }
    if (progress > .48) {
      ctx.fillStyle = "#fff0bc";
      ctx.globalAlpha = .7 + Math.sin(time * .02) * .25;
      ctx.beginPath();
      ctx.arc(planetX - planetRadius * .48, planetY - planetRadius * .42, 4, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = 1;
    }
  }

  function drawEndingAlien(x, y, scale, wave) {
    ctx.save();
    ctx.translate(x, y + Math.sin(state.frame * .1) * 2);
    ctx.scale(scale, scale);
    ctx.fillStyle = "#f87fc4";
    ctx.beginPath();
    ctx.ellipse(0, -24, 19, 25, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = "#ffb9e3";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(0, -49);
    ctx.lineTo(0, -58);
    ctx.stroke();
    ctx.fillStyle = "#fff0a7";
    ctx.beginPath();
    ctx.arc(0, -60, 4, 0, Math.PI * 2);
    ctx.fill();
    drawAlienFace();
    ctx.strokeStyle = "#f87fc4";
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(15, -29);
    ctx.quadraticCurveTo(26, -42 + (wave ? Math.sin(state.frame * .2) * 8 : 0), 27, -51);
    ctx.stroke();
    ctx.restore();
  }
  function frame(time) {
    const delta = state.lastTime ? Math.min((time - state.lastTime) / 16.67, 2) : 1;
    state.lastTime = time;
    state.frame += delta;
    if (state.toastTimer > 0) {
      state.toastTimer -= delta * 16.67;
      if (state.toastTimer <= 0) el.toast.classList.remove("is-visible");
    }
    if (state.started && !state.paused) {
      movePlayer(delta);
      collectCoins();
      checkInteractions();
    }
    if (state.diving && state.stage === 2 && !collectedParts[2]) {
      state.diveTimer += delta * 16.67;
      player.y = Math.min(436, 374 + state.diveTimer * .045);
      if (state.diveTimer >= 1500) {
        state.diving = false;
        completePart(2);
      }
    }
    if (state.endingActive && collectedParts.every(Boolean)) {
      drawEnding(delta);
    } else {
      drawWorld();
    }
    requestAnimationFrame(frame);
  }

  document.querySelector("#start-button").addEventListener("click", startGame);
  document.querySelector("#continue-button").addEventListener("click", continueAdventure);
  document.querySelector("#close-portfolio").addEventListener("click", continueAdventure);
  document.querySelector("#replay-button").addEventListener("click", () => window.location.reload());
  document.querySelector("#sound-toggle").addEventListener("click", (event) => {
    event.preventDefault();
    state.sound = !state.sound;
    event.currentTarget.setAttribute("aria-checked", String(state.sound));
    event.currentTarget.innerHTML = `<span class="sound-icon" aria-hidden="true">♫</span> SOUND ${state.sound ? "ON" : "OFF"}`;
    if (state.sound) playTone(560, .1);
  });

  document.addEventListener("keydown", (event) => {
    if (["ArrowLeft", "ArrowRight", "ArrowUp", "Space"].includes(event.code)) event.preventDefault();
    keys.add(event.code);
    if (event.code === "KeyE" && !event.repeat) interact();
  });
  document.addEventListener("keyup", (event) => keys.delete(event.code));
  window.addEventListener("blur", () => keys.clear());
  document.querySelectorAll(".mobile-controls [data-key]").forEach((button) => {
    const key = button.dataset.key;
    button.addEventListener("pointerdown", (event) => {
      event.preventDefault();
      if (key === "KeyE") interact();
      else keys.add(key);
      button.setPointerCapture(event.pointerId);
    });
    const release = () => keys.delete(key);
    button.addEventListener("pointerup", release);
    button.addEventListener("pointercancel", release);
    button.addEventListener("lostpointercapture", release);
  });

  let activeFactButton = null;
  let activePlanetButton = null;
  let activeProjectButton = null;
  const portfolio = document.querySelector(".portfolio-card");

  function closePlanetDetail(screen) {
    const card = screen.querySelector(".planet-detail-card");
    const finishClose = () => {
      screen.hidden = true;
      screen.classList.remove("is-closing");
      if (activePlanetButton) activePlanetButton.focus({ preventScroll: true });
      activePlanetButton = null;
    };

    if (!card.classList.contains("volunteer-experience")) {
      finishClose();
      return;
    }

    if (screen.classList.contains("is-closing")) return;
    screen.classList.add("is-closing");
    window.setTimeout(finishClose, window.matchMedia("(prefers-reduced-motion: reduce)").matches ? 0 : 220);
  }

  el.portfolioContent.addEventListener("click", (event) => {
    const fact = event.target.closest("[data-fact-title]");
    if (fact) {
      const screen = el.portfolioContent.querySelector(".fact-detail-screen");
      const title = screen.querySelector("#fact-detail-title");
      const text = screen.querySelector(".fact-detail-text");
      const illustration = screen.querySelector(".fact-illustration");
      activeFactButton = fact;
      title.textContent = fact.dataset.factTitle;
      const source = el.portfolioContent.querySelector(`.fact-sources [data-fact-source="${fact.dataset.factSource}"]`);
      if (source) {
        text.replaceChildren(...[...source.children].map((child) => child.cloneNode(true)));
      } else {
        text.textContent = fact.dataset.fact;
      }
      illustration.dataset.art = fact.dataset.factArt;
      screen.hidden = false;
      screen.querySelector(".fact-detail-close").focus({ preventScroll: true });
      return;
    }
    const ufo = event.target.closest("[data-ufo]");
    if (ufo) {
      ufo.classList.add("is-boosting");
      window.setTimeout(() => ufo.classList.remove("is-boosting"), 850);
      const feedback = el.portfolioContent.querySelector(".skill-feedback");
      if (feedback) {
        feedback.textContent = ufo.dataset.ufo === "python"
          ? "Python · Intermediate · 4 of 5 saucers active"
          : "C++ · Below-intermediate · 3 of 5 saucers active";
      }
      return;
    }
    const planet = event.target.closest(".solar-planet[data-planet]");
    if (planet) {
      const world = planet.closest(".solar-world");
      const screen = world.querySelector(".planet-detail-screen");
      const card = screen.querySelector(".planet-detail-card");
      const isVolunteerExperience = planet.dataset.planet === "ADA University Volunteer Experience";
      activePlanetButton = planet;
      card.classList.toggle("volunteer-experience", isVolunteerExperience);
      screen.classList.remove("is-closing");
      window.setTimeout(() => {
        if (!portfolio || !portfolio.contains(world)) return;
        card.dataset.planet = planet.dataset.planet.toLowerCase();
        screen.querySelector("#planet-detail-title").textContent = planet.dataset.planet;
        screen.querySelector(".planet-detail-text").textContent = planet.dataset.copy;
        const image = screen.querySelector(".planet-project-image");
        image.src = planet.dataset.image;
        image.alt = planet.dataset.imageAlt || `${planet.dataset.planet} project illustration`;
        screen.hidden = false;
        screen.querySelector(".back-to-system").focus({ preventScroll: true });
      }, 360);
      return;
    }
    const project = event.target.closest("[data-project]");
    if (project) {
      const screen = el.portfolioContent.querySelector(".project-detail-screen");
      const card = screen.querySelector(".project-detail-card");
      const memoryGallery = screen.querySelector(".mission-memory-gallery");
      const isLogicGates = project.dataset.projectName === "Logic Gates";
      activeProjectButton = project;
      card.classList.toggle("has-memory-gallery", isLogicGates);
      memoryGallery.hidden = !isLogicGates;
      screen.querySelector("#project-detail-title").textContent = project.dataset.projectName;
      screen.querySelector(".project-detail-text").textContent = project.dataset.description;
      const image = screen.querySelector(".project-detail-image");
      image.src = project.dataset.image;
      image.alt = `${project.dataset.projectName} project illustration`;
      screen.hidden = false;
      screen.querySelector(".project-detail-close").focus({ preventScroll: true });
    }
  });

  el.portfolioContent.addEventListener("click", (event) => {
    if (event.target.closest(".fact-detail-close")) {
      const screen = el.portfolioContent.querySelector(".fact-detail-screen");
      screen.hidden = true;
      if (activeFactButton) activeFactButton.focus({ preventScroll: true });
      activeFactButton = null;
      return;
    }

    if (event.target.closest(".back-to-system")) {
      const screen = event.target.closest(".planet-detail-screen");
      closePlanetDetail(screen);
      return;
    }

    const projectScreen = event.target.closest(".project-detail-screen");
    if (event.target.closest(".project-detail-close") || event.target === projectScreen) {
      if (projectScreen) projectScreen.hidden = true;
      if (activeProjectButton) activeProjectButton.focus({ preventScroll: true });
      activeProjectButton = null;
    }
  });

  let globeDrag = null;
  el.portfolioContent.addEventListener("pointerdown", (event) => {
    const globe = event.target.closest(".planet-art-globe");
    if (!globe) return;
    globeDrag = { globe, x: event.clientX, y: event.clientY, rotateX: 0, rotateY: 0 };
    globe.setPointerCapture(event.pointerId);
  });
  el.portfolioContent.addEventListener("pointermove", (event) => {
    if (!globeDrag || !globeDrag.globe.hasPointerCapture(event.pointerId)) return;
    globeDrag.rotateX += event.clientX - globeDrag.x;
    globeDrag.rotateY -= event.clientY - globeDrag.y;
    globeDrag.x = event.clientX;
    globeDrag.y = event.clientY;
    globeDrag.globe.style.transform = `rotateX(${globeDrag.rotateY}deg) rotateY(${globeDrag.rotateX}deg)`;
  });
  el.portfolioContent.addEventListener("pointerup", () => { globeDrag = null; });
  el.portfolioContent.addEventListener("pointercancel", () => { globeDrag = null; });

  document.addEventListener("keydown", (event) => {
    if (event.key !== "Escape") return;
    const factScreen = el.portfolioContent.querySelector(".fact-detail-screen:not([hidden])");
    if (factScreen) {
      factScreen.hidden = true;
      if (activeFactButton) activeFactButton.focus({ preventScroll: true });
      activeFactButton = null;
      return;
    }
    const planetScreen = el.portfolioContent.querySelector(".planet-detail-screen:not([hidden])");
    if (planetScreen) {
      closePlanetDetail(planetScreen);
      return;
    }
    const projectScreen = el.portfolioContent.querySelector(".project-detail-screen:not([hidden])");
    if (projectScreen) {
      projectScreen.hidden = true;
      if (activeProjectButton) activeProjectButton.focus({ preventScroll: true });
      activeProjectButton = null;
    }
  });

  updateHud();
  requestAnimationFrame(frame);
})();
