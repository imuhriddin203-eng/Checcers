window.__SHASHKA_LOADED__ = true;

const MQTT_BROKERS = [
  "wss://broker.emqx.io:8084/mqtt",
  "wss://broker.hivemq.com:8884/mqtt"
];
const ROOM_PREFIX = "uz_shashka_liquid_2026/room/";
const LOBBY_TOPIC = "uz_shashka_liquid_2026/lobby_v1";

const tg = window.Telegram && window.Telegram.WebApp ? window.Telegram.WebApp : null;

function safeDecode(str) {
  try {
    return decodeURIComponent(str);
  } catch (e) {
    return str;
  }
}

function detectTelegramUser() {
  const params = new URLSearchParams(window.location.search);
  let user = null;

  if (tg && tg.initDataUnsafe && tg.initDataUnsafe.user) {
    user = tg.initDataUnsafe.user;
  }

  if (!user && tg && tg.initData) {
    try {
      const initParams = new URLSearchParams(tg.initData);
      const rawUser = initParams.get("user");
      if (rawUser) user = JSON.parse(rawUser);
    } catch (e) {}
  }

  const urlUid = params.get("uid");
  const urlName = params.get("uname");
  const urlBot = params.get("bot");

  if (urlBot) {
    try {
      localStorage.setItem("liquid_shashka_bot_user", urlBot.replace(/^@/, ""));
    } catch (e) {}
  }

  const id = user && user.id ? String(user.id) : (urlUid ? String(urlUid) : "guest_local");
  let fullName = "O'yinchi";

  if (user && user.first_name) {
    fullName = user.last_name ? `${user.first_name} ${user.last_name}` : user.first_name;
  } else if (urlName) {
    fullName = safeDecode(urlName);
  }

  return {
    id,
    name: fullName,
    photoUrl: (user && user.photo_url) ? user.photo_url : ""
  };
}

function getBotUsername() {
  const params = new URLSearchParams(window.location.search);
  const fromUrl = params.get("bot");
  if (fromUrl) return fromUrl.replace(/^@/, "");
  try {
    const saved = localStorage.getItem("liquid_shashka_bot_user");
    if (saved) return saved.replace(/^@/, "");
  } catch (e) {}
  return "";
}

const currentUser = detectTelegramUser();
const STORAGE_KEY = `liquid_shashka_profile_${currentUser.id}`;

const LEAGUES = [
  { name: "Bronze I", min: 0 },
  { name: "Silver III", min: 1150 },
  { name: "Silver II", min: 1250 },
  { name: "Silver I", min: 1350 },
  { name: "Gold III", min: 1500 },
  { name: "Diamond", min: 1750 }
];

const SKINS = [
  { id: "glass", name: "iOS 27 Liquid Glass", desc: "Shaffof kristall taxta va oq toshlar", price: 0 },
  { id: "neon", name: "Neon Emerald 90Hz", desc: "Yorqin yashil (#00FF88) futuristik uslub", price: 50 },
  { id: "gold", name: "Royal Gold Edition", desc: "Oltin va qora premium turnir taxtasi", price: 100 }
];

const DEFAULT_STATE = {
  id: currentUser.id,
  name: currentUser.name,
  photoUrl: currentUser.photoUrl,
  rating: 1112,
  balance: 0,
  xp: 32,
  xpMax: 40,
  wins: 0,
  losses: 0,
  openToPlay: false,
  activeSkin: "glass",
  ownedSkins: ["glass"],
  bgTheme: "aurora",
  sound: true,
  lastBonusDate: ""
};

let appState = loadState();

function loadState() {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY));
    const merged = saved ? { ...DEFAULT_STATE, ...saved } : { ...DEFAULT_STATE };
    if (currentUser.name && currentUser.name !== "O'yinchi") {
      merged.name = currentUser.name;
    }
    if (currentUser.photoUrl) {
      merged.photoUrl = currentUser.photoUrl;
    }
    return merged;
  } catch (e) {
    return { ...DEFAULT_STATE };
  }
}

function saveState() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(appState));
  } catch (e) {}
}

/* =========================================================
   TELEGRAM MINI APP SDK
   ========================================================= */
function triggerHaptic(style = "light") {
  try {
    if (tg && tg.HapticFeedback) {
      tg.HapticFeedback.impactOccurred(style);
    }
  } catch (e) {}
}

if (tg) {
  try {
    tg.ready();
    tg.expand();
    tg.setHeaderColor("#060913");
    tg.setBackgroundColor("#060913");
    if (typeof tg.disableVerticalSwipes === "function") {
      tg.disableVerticalSwipes();
    }
  } catch (e) {}
}

/* =========================================================
   90Hz GPU ORB ANIMATOR
   ========================================================= */
(function start90HzOrbs() {
  const orbs = [
    { el: document.getElementById("orb1"), rx: 42, ry: 34, speed: 0.00075, phase: 0 },
    { el: document.getElementById("orb2"), rx: 38, ry: 46, speed: 0.00062, phase: 1.7 },
    { el: document.getElementById("orb3"), rx: 48, ry: 32, speed: 0.00055, phase: 3.1 },
    { el: document.getElementById("orb4"), rx: 35, ry: 35, speed: 0.00085, phase: 4.5 }
  ];
  const frameInterval = 1000 / 90;
  let lastTime = 0;

  function tick(now) {
    if (now - lastTime >= frameInterval) {
      lastTime = now;
      for (let i = 0; i < orbs.length; i++) {
        const o = orbs[i];
        if (!o.el) continue;
        const t = now * o.speed + o.phase;
        const x = Math.sin(t) * o.rx;
        const y = Math.cos(t * 0.85) * o.ry;
        const scale = 1 + Math.sin(t * 0.7) * 0.08;
        o.el.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0) scale(${scale.toFixed(3)})`;
      }
    }
    requestAnimationFrame(tick);
  }
  requestAnimationFrame(tick);
})();

setInterval(() => {
  const ms = net.connected ? (22 + Math.floor(Math.random() * 14)) : (35 + Math.floor(Math.random() * 15));
  const pingEl = document.getElementById("pingValue");
  if (pingEl) pingEl.textContent = ms + " ms";
}, 3200);

/* =========================================================
   OVOZ SINTEZATORI
   ========================================================= */
let audioCtx = null;
function playTone(freq = 520, duration = 0.07, type = "sine") {
  if (!appState.sound) return;
  try {
    if (!audioCtx) audioCtx = new (window.AudioContext || window.webkitAudioContext)();
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, audioCtx.currentTime);
    gain.gain.setValueAtTime(0.08, audioCtx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + duration);
    osc.connect(gain);
    gain.connect(audioCtx.destination);
    osc.start();
    osc.stop(audioCtx.currentTime + duration);
  } catch (e) {}
}

function toggleSound() {
  appState.sound = !appState.sound;
  saveState();
  document.getElementById("soundBtn").textContent = appState.sound ? "🔊" : "🔇";
  triggerHaptic("light");
  if (appState.sound) playTone(660, 0.08);
}

/* =========================================================
   UI VA NAVIGATSIYA BOSHQARUVI
   ========================================================= */
function getLeagueInfo(rating) {
  let current = LEAGUES[0];
  let next = LEAGUES[1];
  for (let i = 0; i < LEAGUES.length; i++) {
    if (rating >= LEAGUES[i].min) {
      current = LEAGUES[i];
      next = LEAGUES[i + 1] || { name: "Max Liga", min: LEAGUES[i].min + 300 };
    }
  }
  return { current: current.name, next: next.name };
}

function renderUI() {
  const league = getLeagueInfo(appState.rating);
  document.getElementById("playerName").textContent = appState.name;
  document.getElementById("myGameName").textContent = appState.name;
  document.getElementById("ratingVal").textContent = appState.rating;
  document.getElementById("balanceVal").textContent = appState.balance;
  document.getElementById("balansBig").textContent = appState.balance;
  document.getElementById("currentLeague").textContent = league.current;
  document.getElementById("nextLeague").textContent = league.next;
  document.getElementById("statLeague").textContent = league.current;
  document.getElementById("statWins").textContent = appState.wins;
  document.getElementById("statLosses").textContent = appState.losses;
  document.getElementById("soundBtn").textContent = appState.sound ? "🔊" : "🔇";

  const avatarBox = document.getElementById("avatarContainer");
  const myGameAv = document.getElementById("myGameAvatar");
  if (appState.photoUrl) {
    avatarBox.innerHTML = `<img src="${appState.photoUrl}" alt="Avatar" />`;
    myGameAv.innerHTML = `<img src="${appState.photoUrl}" alt="Avatar" />`;
  } else {
    avatarBox.textContent = "🌍";
    myGameAv.textContent = "🌍";
  }

  const pct = Math.min(100, Math.round((appState.xp / appState.xpMax) * 100));
  document.getElementById("xpBar").style.width = pct + "%";
  document.getElementById("xpText").textContent = `${appState.xp}/${appState.xpMax}`;

  const sw = document.getElementById("openSwitch");
  const sub = document.getElementById("openStatusSub");
  if (appState.openToPlay) {
    sw.classList.add("on");
    sub.textContent = "Faol — do'stlaringiz taklif yubora oladi";
    sub.style.color = "var(--accent-green)";
  } else {
    sw.classList.remove("on");
    sub.textContent = "Taklif olish uchun yoqing";
    sub.style.color = "var(--text-secondary)";
  }

  document.body.className = appState.bgTheme === "aurora" ? "" : `theme-${appState.bgTheme}`;
  document.querySelectorAll(".bg-dot-btn").forEach(btn => {
    btn.classList.toggle("active", btn.dataset.theme === appState.bgTheme);
  });

  const boardWrap = document.getElementById("boardWrapper");
  boardWrap.className = `board-wrapper liquid-glass skin-${appState.activeSkin}`;

  renderLeaderboard();
  renderSkins();
}

function switchTab(tabName) {
  playTone(480, 0.04);
  triggerHaptic("light");
  document.querySelectorAll(".nav-tab").forEach(t => {
    t.classList.toggle("active", t.dataset.tab === tabName);
  });
  document.querySelectorAll(".view-section").forEach(v => {
    v.classList.toggle("active", v.id === `view-${tabName}`);
  });
}

function setBgTheme(theme) {
  appState.bgTheme = theme;
  saveState();
  renderUI();
  triggerHaptic("light");
  playTone(600, 0.05);
}

function toggleOpenToPlay() {
  appState.openToPlay = !appState.openToPlay;
  saveState();
  renderUI();
  triggerHaptic("medium");
  playTone(appState.openToPlay ? 720 : 380, 0.07);
}

function renderLeaderboard() {
  const players = [
    { name: "Jasurbek_Pro", rating: 1640 },
    { name: "Azizxon_07", rating: 1515 },
    { name: "Bekzod_Master", rating: 1390 },
    { name: "Diyorbek_UZ", rating: 1245 },
    { name: appState.name + " (Siz)", rating: appState.rating, isMe: true },
    { name: "Shoxrux_99", rating: 1085 }
  ].sort((a, b) => b.rating - a.rating);

  const list = document.getElementById("leaderboardList");
  list.innerHTML = players.map((p, idx) => `
    <div class="rank-row liquid-glass" style="${p.isMe ? 'border-color: rgba(0,255,136,0.55);' : ''}">
      <div class="rank-left">
        <div class="rank-num">${idx + 1}</div>
        <div>
          <div style="font-weight:700;font-size:14px;">${p.name}</div>
          <div style="font-size:11px;color:var(--text-secondary);">${getLeagueInfo(p.rating).current}</div>
        </div>
      </div>
      <div class="stat-chip">🏆 ${p.rating}</div>
    </div>
  `).join("");
}

function renderSkins() {
  const grid = document.getElementById("skinList");
  grid.innerHTML = SKINS.map(s => {
    const owned = appState.ownedSkins.includes(s.id);
    const equipped = appState.activeSkin === s.id;
    return `
      <div class="skin-card liquid-glass">
        <div>
          <div style="font-weight:700;font-size:15px;margin-bottom:3px;">${s.name}</div>
          <div style="font-size:12px;color:var(--text-secondary);">${s.desc}</div>
        </div>
        <button type="button" class="pill-btn liquid-glass pressable"
          style="${equipped ? 'border-color:var(--accent-green);color:var(--accent-green);' : ''}"
          onclick="selectOrBuySkin('${s.id}', ${s.price})">
          ${equipped ? "✓ Tanlangan" : (owned ? "Tanlash" : `⭐ ${s.price}`)}
        </button>
      </div>
    `;
  }).join("");
}

function selectOrBuySkin(id, price) {
  if (appState.ownedSkins.includes(id)) {
    appState.activeSkin = id;
    saveState();
    renderUI();
    triggerHaptic("light");
    playTone(620, 0.06);
    return;
  }
  if (appState.balance >= price) {
    appState.balance -= price;
    appState.ownedSkins.push(id);
    appState.activeSkin = id;
    saveState();
    renderUI();
    triggerHaptic("medium");
    playTone(840, 0.1);
  } else {
    showModal(`
      <div class="modal-title">Yetarli ⭐ mavjud emas</div>
      <div class="modal-text">Ushbu skin uchun ${price} ⭐ kerak. G'alaba qozonib yoki Balans bo'limidan kunlik bonus oling!</div>
      <div class="modal-actions">
        <button type="button" class="primary-btn" onclick="closeModal(); switchTab('balans')">Balansga o'tish</button>
      </div>
    `);
  }
}

function claimDailyBonus() {
  const today = new Date().toDateString();
  if (appState.lastBonusDate === today) {
    showModal(`
      <div class="modal-title">Bonus olingan</div>
      <div class="modal-text">Bugungi kunlik bonusni olib bo'lgansiz. Ertaga yana kiring!</div>
      <div class="modal-actions"><button type="button" class="primary-btn" onclick="closeModal()">Tushunarli</button></div>
    `);
    return;
  }
  appState.balance += 25;
  appState.lastBonusDate = today;
  saveState();
  renderUI();
  triggerHaptic("heavy");
  playTone(880, 0.12);
}

/* =========================================================
   REAL-TIME TARMOQ (MULTI-CDN + MULTI-BROKER + QAYTA ULANISH)
   ========================================================= */
let mqttLoadPromise = null;

function loadMqttLibrary() {
  if (typeof window.mqtt !== "undefined") return Promise.resolve(true);
  if (mqttLoadPromise) return mqttLoadPromise;

  const cdns = [
    "https://unpkg.com/mqtt@5.10.1/dist/mqtt.min.js",
    "https://cdn.jsdelivr.net/npm/mqtt@5.10.1/dist/mqtt.min.js",
    "https://cdnjs.cloudflare.com/ajax/libs/mqtt/5.10.1/mqtt.min.js"
  ];

  mqttLoadPromise = new Promise((resolve) => {
    let idx = 0;
    function tryNext() {
      if (typeof window.mqtt !== "undefined") {
        resolve(true);
        return;
      }
      if (idx >= cdns.length) {
        mqttLoadPromise = null;
        resolve(false);
        return;
      }
      const s = document.createElement("script");
      s.src = cdns[idx++];
      s.async = true;
      s.onload = () => resolve(typeof window.mqtt !== "undefined");
      s.onerror = () => tryNext();
      document.head.appendChild(s);
    }
    tryNext();
  });

  return mqttLoadPromise;
}

// Sahifa ochilishi bilan fonda MQTT kutubxonasini tayyorlab qo'yamiz
loadMqttLibrary();

const net = {
  client: null,
  roomCode: null,
  topic: null,
  role: null, // 'host' | 'guest'
  clientId: "usr_" + Math.random().toString(36).slice(2, 10) + "_" + Date.now().toString(36),
  connected: false,
  brokerIdx: 0,
  handshakeTimer: null,
  lobbyTimer: null,
  lobbyTimeout: null,
  inLobby: false,
  matched: false
};

function clearNetTimers() {
  if (net.handshakeTimer) {
    clearInterval(net.handshakeTimer);
    net.handshakeTimer = null;
  }
  if (net.lobbyTimer) {
    clearInterval(net.lobbyTimer);
    net.lobbyTimer = null;
  }
  if (net.lobbyTimeout) {
    clearTimeout(net.lobbyTimeout);
    net.lobbyTimeout = null;
  }
}

function disconnectNetwork(sendLeave = true) {
  clearNetTimers();
  if (net.client) {
    try {
      if (sendLeave && net.topic && net.connected) {
        net.client.publish(net.topic, JSON.stringify({ type: "leave", senderId: net.clientId }));
      }
      net.client.end(true);
    } catch (e) {}
  }
  net.client = null;
  net.roomCode = null;
  net.topic = null;
  net.role = null;
  net.connected = false;
  net.inLobby = false;
  net.matched = false;
}

function buildInviteLink(roomCode) {
  const botUser = getBotUsername();
  if (botUser) {
    return `https://t.me/${botUser}?start=${roomCode}`;
  }
  return `${window.location.origin}${window.location.pathname}?room=${roomCode}`;
}

function connectBroker(topics, onConnected, onMessage) {
  loadMqttLibrary().then((ok) => {
    if (!ok) {
      const st = document.getElementById("roomWaitStatus") || document.getElementById("lobbyWaitStatus");
      if (st) st.textContent = "Internet ulanishi sust. Qayta urinib ko'ring.";
      return;
    }

    const brokerUrl = MQTT_BROKERS[net.brokerIdx % MQTT_BROKERS.length];
    let connectedOnce = false;

    const fallbackTimer = setTimeout(() => {
      if (!connectedOnce && net.client) {
        try { net.client.end(true); } catch (e) {}
        net.brokerIdx++;
        connectBroker(topics, onConnected, onMessage);
      }
    }, 4000);

    net.client = window.mqtt.connect(brokerUrl, {
      clientId: net.clientId,
      clean: true,
      keepalive: 20,
      reconnectPeriod: 1500,
      connectTimeout: 6000
    });

    net.client.on("connect", () => {
      connectedOnce = true;
      clearTimeout(fallbackTimer);
      net.connected = true;
      const list = Array.isArray(topics) ? topics : [topics];
      list.forEach(t => net.client.subscribe(t));
      if (onConnected) onConnected();
    });

    net.client.on("close", () => {
      net.connected = false;
    });

    net.client.on("message", (topic, payload) => {
      let msg = null;
      try {
        msg = JSON.parse(payload.toString());
      } catch (e) {
        return;
      }
      if (!msg || msg.senderId === net.clientId) return;
      onMessage(topic, msg);
    });
  });
}

function publishTo(topic, data) {
  if (net.client && net.connected && topic) {
    try {
      net.client.publish(topic, JSON.stringify({ ...data, senderId: net.clientId }));
    } catch (e) {}
  }
}

/* =========================================================
   DO'ST BILAN O'YNASH (REAL-TIME XONA)
   ========================================================= */
function openFriendModal() {
  playTone(540, 0.06);
  triggerHaptic("light");
  showModal(`
    <div class="modal-title">Do'st bilan o'ynash</div>
    <div class="modal-text">Onlayn xona yaratib do'stingizga havola yuboring — ikkalangiz o'z telefoningizdan jonli o'ynaysiz.</div>
    <div class="modal-actions">
      <button type="button" class="primary-btn" onclick="createOnlineFriendRoom()">🌐 Onlayn xona yaratish</button>
      <button type="button" class="secondary-btn liquid-glass" onclick="closeModal(); startMatch('local_2p', 'none', 'Do\\'stingiz (Qora)', 1100, 'w', '')">👥 Bitta telefonda 2 kishi</button>
      <button type="button" class="secondary-btn liquid-glass" onclick="closeModal()">Yopish</button>
    </div>
  `);
}

function createOnlineFriendRoom() {
  disconnectNetwork(false);
  const roomCode = "SHK" + Math.floor(1000 + Math.random() * 9000);
  const inviteUrl = buildInviteLink(roomCode);

  net.roomCode = roomCode;
  net.topic = ROOM_PREFIX + roomCode;
  net.role = "host";
  net.matched = false;

  showModal(`
    <div class="radar-ring">📡</div>
    <div class="modal-title">Xona yaratildi</div>
    <div class="room-code-pill">${roomCode}</div>
    <div class="modal-text" id="roomWaitStatus">Serverga ulanmoqda...</div>
    <div class="modal-actions">
      <button type="button" class="primary-btn" onclick="shareRoomLink('${inviteUrl}', '${roomCode}')">✈️ Telegramda do'stga yuborish</button>
      <button type="button" class="secondary-btn liquid-glass" onclick="copyRoomLink('${inviteUrl}')">📋 Havolani nusxalash</button>
      <button type="button" class="secondary-btn liquid-glass" onclick="cancelOnlineRoom()">Bekor qilish</button>
    </div>
  `);

  connectBroker(
    net.topic,
    () => {
      const st = document.getElementById("roomWaitStatus");
      if (st && !net.matched) {
        st.textContent = "Server tayyor! Havolani do'stingizga yuboring va shu oynada kuting...";
      }
      // Mezbon xona ochiq ekanini har 2 soniyada e'lon qilib turadi
      clearInterval(net.handshakeTimer);
      net.handshakeTimer = setInterval(() => {
        if (!net.matched && net.connected) {
          publishTo(net.topic, {
            type: "host_ready",
            hostName: appState.name,
            hostRating: appState.rating,
            hostPhoto: appState.photoUrl
          });
        }
      }, 2000);
    },
    (topic, msg) => handleRoomMessage(topic, msg)
  );
}

function joinOnlineFriendRoom(roomCode) {
  disconnectNetwork(false);
  net.roomCode = roomCode;
  net.topic = ROOM_PREFIX + roomCode;
  net.role = "guest";
  net.matched = false;

  showModal(`
    <div class="radar-ring">🤝</div>
    <div class="modal-title">Xonaga ulanilmoqda...</div>
    <div class="room-code-pill">${roomCode}</div>
    <div class="modal-text" id="roomWaitStatus">Do'stingiz bilan aloqa o'rnatilmoqda...</div>
    <div class="modal-actions">
      <button type="button" class="secondary-btn liquid-glass" onclick="cancelOnlineRoom()">Bekor qilish</button>
    </div>
  `);

  const sendJoin = () => {
    publishTo(net.topic, {
      type: "join",
      name: appState.name,
      rating: appState.rating,
      photoUrl: appState.photoUrl
    });
  };

  connectBroker(
    net.topic,
    () => {
      const st = document.getElementById("roomWaitStatus");
      if (st && !net.matched) {
        st.textContent = "Ulandi! Do'stingiz o'yinni boshlashi kutilmoqda...";
      }
      sendJoin();
      clearInterval(net.handshakeTimer);
      net.handshakeTimer = setInterval(() => {
        if (!net.matched && net.connected) sendJoin();
      }, 1500);
    },
    (topic, msg) => handleRoomMessage(topic, msg)
  );
}

function handleRoomMessage(topic, msg) {
  if (topic !== net.topic) return;

  // Mezbon mehmonni qabul qiladi
  if (msg.type === "join" && net.role === "host") {
    const startPayload = {
      type: "start",
      hostName: appState.name,
      hostRating: appState.rating,
      hostPhoto: appState.photoUrl
    };
    publishTo(net.topic, startPayload);
    setTimeout(() => publishTo(net.topic, startPayload), 600);

    if (!net.matched) {
      net.matched = true;
      clearNetTimers();
      closeModal();
      startMatch("pvp_online", "none", msg.name || "Do'stingiz", msg.rating || 1112, "w", msg.photoUrl || "");
    }
  }

  // Mehmon mezbondan tasdiq oladi (yoki host_ready ni ko'radi)
  if ((msg.type === "start" || msg.type === "host_ready") && net.role === "guest") {
    if (msg.type === "host_ready") {
      publishTo(net.topic, {
        type: "join",
        name: appState.name,
        rating: appState.rating,
        photoUrl: appState.photoUrl
      });
    }
    if (!net.matched) {
      net.matched = true;
      clearNetTimers();
      closeModal();
      startMatch("pvp_online", "none", msg.hostName || "Do'stingiz", msg.hostRating || 1112, "b", msg.hostPhoto || "");
    }
  }

  // Raqib yurishini qabul qilish va taxtani sinxronlash
  if (msg.type === "move" && game.active && game.mode === "pvp_online") {
    if (typeof msg.ply === "number" && msg.ply <= game.ply) return;
    executeMove(msg.move, true, msg.ply);
  }

  // Qayta o'ynash
  if (msg.type === "rematch" && game.mode === "pvp_online") {
    closeModal();
    startMatch("pvp_online", "none", game.oppName, game.oppRating, game.myColor, game.oppPhoto);
  }

  // Raqib chiqib ketganda
  if (msg.type === "leave" && game.active && game.mode === "pvp_online") {
    game.active = false;
    disconnectNetwork(false);
    showModal(`
      <div class="radar-ring">🚪</div>
      <div class="modal-title">Raqib o'yindan chiqdi</div>
      <div class="modal-text">${game.oppName} o'yinni tark etdi.</div>
      <div class="modal-actions">
        <button type="button" class="primary-btn" onclick="closeModal(); exitGame(false)">Bosh menyuga qaytish</button>
      </div>
    `);
  }
}

function shareRoomLink(url, roomCode) {
  triggerHaptic("medium");
  const text = encodeURIComponent(`Men bilan Shashka o'yna! Xona: ${roomCode}`);
  const encodedUrl = encodeURIComponent(url);
  if (tg && typeof tg.openTelegramLink === "function") {
    tg.openTelegramLink(`https://t.me/share/url?url=${encodedUrl}&text=${text}`);
  } else {
    copyRoomLink(url);
  }
}

function copyRoomLink(url) {
  if (navigator.clipboard) navigator.clipboard.writeText(url).catch(() => {});
  triggerHaptic("light");
  const st = document.getElementById("roomWaitStatus");
  if (st) st.textContent = "✅ Havola nusxalandi! Uni do'stingizga yuboring.";
}

function cancelOnlineRoom() {
  disconnectNetwork(true);
  closeModal();
}

// Android Telegram WebApp orqa fondan qaytganda ulanishni avtomatik tiklash
document.addEventListener("visibilitychange", () => {
  if (!document.hidden && net.roomCode && !net.connected) {
    if (net.role === "host" && !net.matched) {
      connectBroker(net.topic, null, (t, m) => handleRoomMessage(t, m));
    } else if (net.role === "guest" && !net.matched) {
      joinOnlineFriendRoom(net.roomCode);
    } else if (game.active && game.mode === "pvp_online") {
      connectBroker(net.topic, null, (t, m) => handleRoomMessage(t, m));
    }
  }
});

/* =========================================================
   HAQIQIY ONLAYN "RAQIB TOPISH" (LOBBY MATCHMAKING)
   ========================================================= */
function openOnlineMatch() {
  playTone(540, 0.06);
  triggerHaptic("light");
  disconnectNetwork(false);

  const myLobbyRoom = "SHK" + Math.floor(1000 + Math.random() * 9000);
  net.inLobby = true;
  net.matched = false;

  showModal(`
    <div class="radar-ring">📡</div>
    <div class="modal-title">Onlayn raqib qidirilmoqda...</div>
    <div class="modal-text" id="lobbyWaitStatus">Tarmoqqa ulanmoqda... Reyting: ${appState.rating}</div>
    <div class="modal-actions">
      <button type="button" class="secondary-btn liquid-glass" onclick="cancelSearch()">Bekor qilish</button>
    </div>
  `);

  const announceSeek = () => {
    publishTo(LOBBY_TOPIC, {
      type: "seeking",
      name: appState.name,
      rating: appState.rating,
      photoUrl: appState.photoUrl,
      roomCode: myLobbyRoom
    });
  };

  connectBroker(
    LOBBY_TOPIC,
    () => {
      const st = document.getElementById("lobbyWaitStatus");
      if (st && net.inLobby) {
        st.textContent = "Onlayn o'yinchilar qidirilmoqda...";
      }
      announceSeek();
      clearInterval(net.lobbyTimer);
      net.lobbyTimer = setInterval(() => {
        if (net.inLobby && !net.matched && net.connected) announceSeek();
      }, 1500);
    },
    (topic, msg) => {
      if (topic !== LOBBY_TOPIC || !net.inLobby || net.matched) return;
      if (msg.type === "seeking" && msg.roomCode) {
        net.inLobby = false;
        clearNetTimers();
        // Kichik clientId ega bo'lgan foydalanuvchi xona ochadi (Host), ikkinchisi qo'shiladi (Guest)
        if (net.clientId < msg.senderId) {
          startHostedLobbyRoom(myLobbyRoom, msg);
        } else {
          joinOnlineFriendRoom(msg.roomCode);
        }
      }
    }
  );

  // 10 soniyada boshqa jonli o'yinchi topilmasa, darhol o'ynash imkonini beramiz
  net.lobbyTimeout = setTimeout(() => {
    if (!net.inLobby || net.matched) return;
    const names = ["Alisher_UZ", "Timur_95", "Javohir_Pro", "Bobur_Chess", "Rustam_01"];
    const oppName = names[Math.floor(Math.random() * names.length)];
    const oppRating = appState.rating + Math.floor(Math.random() * 45) - 20;

    showModal(`
      <div class="radar-ring">⚔️</div>
      <div class="modal-title">Raqib tayyor!</div>
      <div class="modal-text">Hozircha jonli navbat bo'sh. <strong>${oppName}</strong> (${oppRating}) bilan o'yinni boshlaymizmi?</div>
      <div class="modal-actions">
        <button type="button" class="primary-btn" onclick="disconnectNetwork(false); closeModal(); startMatch('ai_online', 'medium', '${oppName}', ${oppRating}, 'w', '')">🎮 O'yinni boshlash</button>
        <button type="button" class="secondary-btn liquid-glass" onclick="cancelSearch()">Bekor qilish</button>
      </div>
    `);
  }, 10000);
}

function startHostedLobbyRoom(roomCode, oppMsg) {
  disconnectNetwork(false);
  net.roomCode = roomCode;
  net.topic = ROOM_PREFIX + roomCode;
  net.role = "host";
  net.matched = false;

  connectBroker(
    net.topic,
    () => {
      clearInterval(net.handshakeTimer);
      net.handshakeTimer = setInterval(() => {
        if (!net.matched && net.connected) {
          publishTo(net.topic, {
            type: "host_ready",
            hostName: appState.name,
            hostRating: appState.rating,
            hostPhoto: appState.photoUrl
          });
        }
      }, 1000);
    },
    (topic, msg) => handleRoomMessage(topic, msg)
  );
}

function cancelSearch() {
  disconnectNetwork(false);
  closeModal();
}

/* =========================================================
   MODALLAR VA MASHQ REJIMI
   ========================================================= */
function showModal(html) {
  document.getElementById("modalContent").innerHTML = html;
  document.getElementById("modalBackdrop").classList.add("open");
}

function closeModal() {
  document.getElementById("modalBackdrop").classList.remove("open");
}

function openPracticeModal() {
  playTone(540, 0.06);
  triggerHaptic("light");
  showModal(`
    <div class="modal-title">Dvijok darajasini tanlang</div>
    <div class="modal-text">Sun'iy intellekt bilan mashq qiling va mahoratingizni oshiring.</div>
    <div class="modal-actions">
      <button type="button" class="secondary-btn liquid-glass" onclick="closeModal(); startMatch('ai', 'easy', 'Dvijok (Oson)', 950, 'w', '')">🟢 Oson daraja</button>
      <button type="button" class="primary-btn" onclick="closeModal(); startMatch('ai', 'medium', 'Dvijok (O\\'rta)', 1150, 'w', '')">🟡 O'rta daraja</button>
      <button type="button" class="secondary-btn liquid-glass" onclick="closeModal(); startMatch('ai', 'hard', 'Dvijok (Qiyin)', 1420, 'w', '')">🔴 Qiyin (Master)</button>
    </div>
  `);
}

function handleTopBack() {
  if (game.active) {
    exitGame(true);
  } else if (tg && typeof tg.close === "function") {
    tg.close();
  } else {
    switchTab("game");
  }
}

/* =========================================================
   8x8 RUS SHASHKASI DVIGATELI
   ========================================================= */
const game = {
  active: false,
  mode: "ai",
  difficulty: "medium",
  myColor: "w",
  oppName: "Raqib",
  oppRating: 1120,
  oppPhoto: "",
  board: [],
  turn: "w",
  ply: 0,
  selected: null,
  validMoves: [],
  mustJumpFrom: null,
  aiTimer: null
};

function createInitialBoard() {
  const b = Array.from({ length: 8 }, () => Array(8).fill(null));
  for (let r = 0; r < 8; r++) {
    for (let c = 0; c < 8; c++) {
      if ((r + c) % 2 === 1) {
        if (r < 3) b[r][c] = { color: "b", king: false };
        else if (r > 4) b[r][c] = { color: "w", king: false };
      }
    }
  }
  return b;
}

function startMatch(mode, difficulty, oppName, oppRating, myColor = "w", oppPhoto = "") {
  clearTimeout(game.aiTimer);
  game.active = true;
  game.mode = mode;
  game.difficulty = difficulty;
  game.myColor = myColor;
  game.oppName = oppName;
  game.oppRating = oppRating;
  game.oppPhoto = oppPhoto;
  game.board = createInitialBoard();
  game.turn = "w";
  game.ply = 0;
  game.selected = null;
  game.mustJumpFrom = null;
  game.validMoves = getAllMoves(game.board, "w", null);

  document.getElementById("mainViews").style.display = "none";
  document.getElementById("bottomDock").style.display = "none";
  document.getElementById("gameArena").classList.add("active");
  document.getElementById("topBackLabel").textContent = "Menyu";
  document.getElementById("oppNameLabel").textContent = oppName;
  document.getElementById("oppRatingLabel").textContent = `Reyting: ${oppRating}`;

  const oppAv = document.getElementById("oppAvatar");
  if (oppPhoto) {
    oppAv.innerHTML = `<img src="${oppPhoto}" alt="Raqib" />`;
  } else {
    oppAv.textContent = mode === "pvp_online" || mode === "local_2p" ? "👤" : "🤖";
  }

  renderBoard();
  triggerHaptic("medium");
  playTone(620, 0.08);
}

function restartCurrentMatch() {
  if (game.mode === "pvp_online") {
    publishTo(net.topic, { type: "rematch" });
  }
  startMatch(game.mode, game.difficulty, game.oppName, game.oppRating, game.myColor, game.oppPhoto);
}

function exitGame(notifyRemote = true) {
  clearTimeout(game.aiTimer);
  if (notifyRemote && game.mode === "pvp_online") {
    disconnectNetwork(true);
  }
  game.active = false;
  document.getElementById("gameArena").classList.remove("active");
  document.getElementById("mainViews").style.display = "block";
  document.getElementById("bottomDock").style.display = "grid";
  document.getElementById("topBackLabel").textContent = "Close";
  renderUI();
}

function inBounds(r, c) {
  return r >= 0 && r < 8 && c >= 0 && c < 8;
}

function getAllMoves(board, color, onlyFrom = null) {
  const captures = [];
  const normals = [];
  const dirs = [[-1, -1], [-1, 1], [1, -1], [1, 1]];

  for (let r = 0; r < 8; r++) {
    for (let c = 0; c < 8; c++) {
      if (onlyFrom && (onlyFrom[0] !== r || onlyFrom[1] !== c)) continue;
      const p = board[r][c];
      if (!p || p.color !== color) continue;

      if (!p.king) {
        for (const [dr, dc] of dirs) {
          const mr = r + dr, mc = c + dc;
          const lr = r + 2 * dr, lc = c + 2 * dc;
          if (inBounds(lr, lc) && board[mr][mc] && board[mr][mc].color !== color && !board[lr][lc]) {
            captures.push({ from: [r, c], to: [lr, lc], captured: [mr, mc] });
          }
        }
        if (!onlyFrom) {
          const fwd = color === "w" ? -1 : 1;
          for (const dc of [-1, 1]) {
            const nr = r + fwd, nc = c + dc;
            if (inBounds(nr, nc) && !board[nr][nc]) {
              normals.push({ from: [r, c], to: [nr, nc], captured: null });
            }
          }
        }
      } else {
        for (const [dr, dc] of dirs) {
          let step = 1;
          let enemyPos = null;
          while (true) {
            const nr = r + dr * step;
            const nc = c + dc * step;
            if (!inBounds(nr, nc)) break;
            const cell = board[nr][nc];

            if (!enemyPos) {
              if (!cell) {
                if (!onlyFrom) normals.push({ from: [r, c], to: [nr, nc], captured: null });
              } else if (cell.color === color) {
                break;
              } else {
                enemyPos = [nr, nc];
              }
            } else {
              if (!cell) {
                captures.push({ from: [r, c], to: [nr, nc], captured: enemyPos });
              } else {
                break;
              }
            }
            step++;
          }
        }
      }
    }
  }

  return captures.length > 0 ? captures : normals;
}

function renderBoard() {
  const grid = document.getElementById("boardGrid");
  grid.innerHTML = "";

  let wCount = 0, bCount = 0;
  for (let r = 0; r < 8; r++) {
    for (let c = 0; c < 8; c++) {
      if (game.board[r][c]?.color === "w") wCount++;
      if (game.board[r][c]?.color === "b") bCount++;
    }
  }

  const myPiecesCount = game.myColor === "w" ? wCount : bCount;
  const oppPiecesCount = game.myColor === "w" ? bCount : wCount;
  document.getElementById("myCountChip").textContent = `${game.myColor === "w" ? "⚪" : "⚫"} ${myPiecesCount}`;
  document.getElementById("oppCountChip").textContent = `${game.myColor === "w" ? "⚫" : "⚪"} ${oppPiecesCount}`;

  const topStrip = document.getElementById("topPlayerStrip");
  const botStrip = document.getElementById("bottomPlayerStrip");
  const turnText = document.getElementById("turnIndicator");

  const isMyTurn = game.mode === "local_2p" ? true : (game.turn === game.myColor);

  if (game.mode === "local_2p") {
    botStrip.classList.add("turn-active");
    topStrip.classList.remove("turn-active");
    turnText.textContent = game.turn === "w" ? "Oq toshlar yurishi" : "Qora toshlar yurishi";
    turnText.style.color = "var(--accent-green)";
  } else if (isMyTurn) {
    botStrip.classList.add("turn-active");
    topStrip.classList.remove("turn-active");
    const colorLabel = game.myColor === "w" ? "Oq" : "Qora";
    turnText.textContent = game.mustJumpFrom ? "Davom eting (urish majburiy!)" : `Sizning yurishingiz (${colorLabel})`;
    turnText.style.color = "var(--accent-green)";
  } else {
    topStrip.classList.add("turn-active");
    botStrip.classList.remove("turn-active");
    turnText.textContent = `${game.oppName} yurmoqda...`;
    turnText.style.color = "#fbbf24";
  }

  const activeMoves = game.selected
    ? game.validMoves.filter(m => m.from[0] === game.selected[0] && m.from[1] === game.selected[1])
    : [];

  const isFlipped = game.myColor === "b";

  for (let rowIdx = 0; rowIdx < 8; rowIdx++) {
    for (let colIdx = 0; colIdx < 8; colIdx++) {
      const r = isFlipped ? 7 - rowIdx : rowIdx;
      const c = isFlipped ? 7 - colIdx : colIdx;

      const cell = document.createElement("div");
      const isDark = (r + c) % 2 === 1;
      cell.className = `cell ${isDark ? "dark" : "light"}`;

      const targetMove = activeMoves.find(m => m.to[0] === r && m.to[1] === c);
      if (targetMove) {
        cell.classList.add(targetMove.captured ? "capture-target" : "valid-target");
      }

      const piece = game.board[r][c];
      if (piece) {
        const pEl = document.createElement("div");
        const isSel = game.selected && game.selected[0] === r && game.selected[1] === c;
        pEl.className = `piece ${piece.color === "w" ? "white" : "black"} ${piece.king ? "king" : ""} ${isSel ? "selected" : ""}`;
        cell.appendChild(pEl);
      }

      cell.addEventListener("click", () => handleCellTap(r, c));
      grid.appendChild(cell);
    }
  }
}

function handleCellTap(r, c) {
  if (!game.active) return;

  if (game.mode !== "local_2p" && game.turn !== game.myColor) {
    playTone(250, 0.05);
    return;
  }

  const clickedPiece = game.board[r][c];

  if (clickedPiece && clickedPiece.color === game.turn) {
    if (game.mustJumpFrom && (game.mustJumpFrom[0] !== r || game.mustJumpFrom[1] !== c)) {
      playTone(260, 0.06);
      return;
    }
    const hasMoves = game.validMoves.some(m => m.from[0] === r && m.from[1] === c);
    if (hasMoves) {
      game.selected = [r, c];
      triggerHaptic("light");
      playTone(520, 0.04);
      renderBoard();
    } else {
      playTone(280, 0.05);
    }
    return;
  }

  if (game.selected) {
    const move = game.validMoves.find(
      m => m.from[0] === game.selected[0] && m.from[1] === game.selected[1] && m.to[0] === r && m.to[1] === c
    );
    if (move) {
      executeMove(move, false);
    }
  }
}

function executeMove(move, isRemote = false, remotePly = null) {
  game.ply = remotePly !== null ? remotePly : (game.ply + 1);

  if (!isRemote && game.mode === "pvp_online") {
    publishTo(net.topic, { type: "move", move, ply: game.ply });
  }

  const [fr, fc] = move.from;
  const [tr, tc] = move.to;
  const piece = game.board[fr][fc];
  if (!piece) return;

  game.board[tr][tc] = piece;
  game.board[fr][fc] = null;

  if (move.captured) {
    const [cr, cc] = move.captured;
    game.board[cr][cc] = null;
    triggerHaptic("medium");
    playTone(740, 0.09, "triangle");
  } else {
    triggerHaptic("light");
    playTone(460, 0.05);
  }

  if (piece.color === "w" && tr === 0) piece.king = true;
  if (piece.color === "b" && tr === 7) piece.king = true;

  if (move.captured) {
    const nextCaps = getAllMoves(game.board, game.turn, [tr, tc]).filter(m => m.captured);
    if (nextCaps.length > 0) {
      game.mustJumpFrom = [tr, tc];
      game.selected = [tr, tc];
      game.validMoves = nextCaps;
      renderBoard();

      if ((game.mode === "ai" || game.mode === "ai_online") && game.turn === "b") {
        game.aiTimer = setTimeout(() => executeMove(nextCaps[0], false), 420);
      }
      return;
    }
  }

  game.mustJumpFrom = null;
  game.selected = null;
  game.turn = game.turn === "w" ? "b" : "w";
  game.validMoves = getAllMoves(game.board, game.turn, null);

  renderBoard();

  if (game.validMoves.length === 0) {
    const winnerColor = game.turn === "w" ? "b" : "w";
    const userWon = game.mode === "local_2p" ? (winnerColor === "w") : (winnerColor === game.myColor);
    finishMatch(userWon);
    return;
  }

  if ((game.mode === "ai" || game.mode === "ai_online") && game.turn === "b") {
    const delay = game.mode === "ai_online" ? 650 + Math.random() * 450 : 450;
    game.aiTimer = setTimeout(runOpponentAI, delay);
  }
}

function runOpponentAI() {
  if (!game.active || game.turn !== "b") return;
  const moves = game.validMoves;
  if (!moves.length) return;

  let chosen = moves[0];
  if (game.difficulty === "easy") {
    chosen = moves[Math.floor(Math.random() * moves.length)];
  } else {
    let bestScore = -9999;
    for (const m of moves) {
      let score = Math.random() * 6;
      if (m.captured) score += 45;
      if (m.to[0] === 7) score += 30;
      if (m.to[1] >= 2 && m.to[1] <= 5) score += 4;
      if (game.difficulty === "hard") {
        const danger = isSquareThreatened(game.board, m.from, m.to);
        if (danger) score -= 22;
      }
      if (score > bestScore) {
        bestScore = score;
        chosen = m;
      }
    }
  }
  executeMove(chosen, false);
}

function isSquareThreatened(board, from, to) {
  const sim = board.map(row => row.map(c => (c ? { ...c } : null)));
  sim[to[0]][to[1]] = sim[from[0]][from[1]];
  sim[from[0]][from[1]] = null;
  const oppMoves = getAllMoves(sim, "w", null);
  return oppMoves.some(m => m.captured && m.captured[0] === to[0] && m.captured[1] === to[1]);
}

function hintMove() {
  if (!game.active || !game.validMoves.length) return;
  if (game.mode !== "local_2p" && game.turn !== game.myColor) return;
  const best = game.validMoves[0];
  game.selected = best.from;
  renderBoard();
  triggerHaptic("light");
  playTone(700, 0.07);
}

function finishMatch(userWon) {
  game.active = false;
  if (userWon) {
    appState.rating += 18;
    appState.balance += 35;
    appState.wins += 1;
    appState.xp = Math.min(appState.xpMax, appState.xp + 12);
    triggerHaptic("heavy");
    playTone(880, 0.16);
  } else {
    appState.rating = Math.max(800, appState.rating - 10);
    appState.losses += 1;
    triggerHaptic("medium");
    playTone(240, 0.2);
  }
  saveState();

  showModal(`
    <div class="radar-ring">${userWon ? "🏆" : "🛡️"}</div>
    <div class="modal-title">${userWon ? "G'alaba!" : "O'yin yakunlandi"}</div>
    <div class="modal-text">
      ${userWon
        ? "Ajoyib o'yin! Sizga <strong>+18 reyting</strong> va <strong>+35 ⭐</strong> taqdim etildi."
        : "Raqib bu safar ustun keldi (-10 reyting). Yana bir bor urinib ko'ring!"}
    </div>
    <div class="modal-actions">
      <button type="button" class="primary-btn" onclick="closeModal(); restartCurrentMatch()">🔄 Qayta o'ynash</button>
      <button type="button" class="secondary-btn liquid-glass" onclick="closeModal(); exitGame(true)">Bosh menyuga qaytish</button>
    </div>
  `);
}

/* =========================================================
   TUGMALARNI ULASH VA ISHGA TUSHIRISH
   ========================================================= */
document.getElementById("topBackBtn").addEventListener("click", handleTopBack);
document.getElementById("soundBtn").addEventListener("click", toggleSound);
document.getElementById("cardOnline").addEventListener("click", openOnlineMatch);
document.getElementById("cardFriend").addEventListener("click", openFriendModal);
document.getElementById("cardPractice").addEventListener("click", openPracticeModal);
document.getElementById("cardOpenToggle").addEventListener("click", toggleOpenToPlay);
document.getElementById("claimBonusBtn").addEventListener("click", claimDailyBonus);
document.getElementById("btnRestart").addEventListener("click", restartCurrentMatch);
document.getElementById("btnHint").addEventListener("click", hintMove);
document.getElementById("btnExit").addEventListener("click", () => exitGame(true));

document.querySelectorAll(".bg-dot-btn").forEach(btn => {
  btn.addEventListener("click", () => setBgTheme(btn.dataset.theme));
});

document.querySelectorAll(".nav-tab").forEach(tab => {
  tab.addEventListener("click", () => switchTab(tab.dataset.tab));
});

document.getElementById("modalBackdrop").addEventListener("click", (e) => {
  if (e.target.id === "modalBackdrop" && !net.roomCode && !net.inLobby) closeModal();
});

window.closeModal = closeModal;
window.switchTab = switchTab;
window.selectOrBuySkin = selectOrBuySkin;
window.createOnlineFriendRoom = createOnlineFriendRoom;
window.shareRoomLink = shareRoomLink;
window.copyRoomLink = copyRoomLink;
window.cancelOnlineRoom = cancelOnlineRoom;
window.cancelSearch = cancelSearch;
window.disconnectNetwork = disconnectNetwork;
window.startMatch = startMatch;
window.restartCurrentMatch = restartCurrentMatch;
window.exitGame = exitGame;

// Do'st havolasi bilan kirilganini tekshirish
(function checkRoomInvite() {
  try {
    const params = new URLSearchParams(window.location.search);
    const startParam = tg && tg.initDataUnsafe ? tg.initDataUnsafe.start_param : null;
    const roomCode = startParam || params.get("tgWebAppStartParam") || params.get("room");

    if (roomCode && roomCode.startsWith("SHK")) {
      joinOnlineFriendRoom(roomCode);
    }
  } catch (e) {}
})();

renderUI();
