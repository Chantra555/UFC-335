const party = {
  date: "December 12",
  time: "6:30 PM",
  location: "The Grove",
};

const form = document.querySelector("#rsvp-form");
const nameInput = document.querySelector("#guest-name");
const statusInput = document.querySelector("#guest-status");
const partySizeInput = document.querySelector("#guest-party");
const list = document.querySelector("#guest-list");
const count = document.querySelector("#guest-count");
const total = document.querySelector("#rsvp-total");
const message = document.querySelector("#form-message");
const submitButton = form.querySelector('button[type="submit"]');

document.querySelector("#event-date").textContent = party.date;
document.querySelector("#event-time").textContent = party.time;
document.querySelector("#event-location").textContent = party.location;

function showRsvpListMessage(text) {
  count.textContent = "—";
  total.textContent = "RSVPS UNAVAILABLE";
  list.replaceChildren();

  const item = document.createElement("li");
  item.className = "empty-list";
  item.textContent = text;
  list.append(item);
}

async function renderRsvps() {
  let rsvps;
  try {
    const response = await fetch("/api/rsvps");
    const result = await response.json();
    if (!response.ok) throw new Error(result.error || "Request failed.");
    if (!Array.isArray(result.rsvps)) throw new Error("Invalid RSVP response.");
    rsvps = result.rsvps.map((entry) => ({
      name: entry.name,
      status: entry.status,
      partySize: entry.party_size,
    }));
  } catch (error) {
    console.error("Could not load RSVPs.", error);
    showRsvpListMessage("Could not load RSVPs. Please refresh the page.");
    return;
  }

  const attending = rsvps
    .filter((entry) => entry.status === "yes")
    .reduce((sum, entry) => sum + entry.partySize, 0);

  count.textContent = String(attending);
  total.textContent = `${rsvps.length} RSVP${rsvps.length === 1 ? "" : "S"}`;
  list.replaceChildren();

  if (rsvps.length === 0) {
    const empty = document.createElement("li");
    empty.className = "empty-list";
    empty.textContent = "No RSVPs yet. Be the first to call your shot.";
    list.append(empty);
    return;
  }

  for (const rsvp of rsvps) {
    const item = document.createElement("li");
    const guestName = document.createElement("span");
    const guestStatus = document.createElement("span");

    item.className = "guest-list-item";
    guestName.className = "guest-name";
    guestName.textContent = `${rsvp.name} · ${rsvp.partySize}`;
    guestStatus.className = `guest-status${rsvp.status === "maybe" ? " maybe" : rsvp.status === "no" ? " no" : ""}`;
    guestStatus.textContent = rsvp.status === "yes" ? "IN" : rsvp.status === "maybe" ? "MAYBE" : "CAN'T MAKE IT";

    item.append(guestName, guestStatus);
    list.append(item);
  }
}

form.addEventListener("submit", async (event) => {
  event.preventDefault();
  message.textContent = "";

  const name = nameInput.value.trim();
  const partySize = Number(partySizeInput.value);
  if (
    !name ||
    !Number.isInteger(partySize) ||
    partySize < 1 ||
    !["yes", "maybe", "no"].includes(statusInput.value)
  ) {
    message.textContent = "Add your name and a valid crew size to RSVP.";
    return;
  }

  submitButton.disabled = true;
  message.textContent = "Saving your RSVP...";

  try {
    const response = await fetch("/api/rsvps", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name,
        status: statusInput.value,
        partySize,
      }),
    });
    const result = await response.json();
    if (!response.ok) throw new Error(result.error || "Request failed.");

    form.reset();
    partySizeInput.value = "1";
    await renderRsvps();
    message.textContent = "RSVP saved. See you on fight night.";
  } catch (error) {
    console.error("Could not submit RSVP.", error);
    message.textContent = "Could not save your RSVP. Please try again.";
  } finally {
    submitButton.disabled = false;
  }
});

const fightIntro = document.querySelector("#fight-intro");
const skipIntroButton = document.querySelector("#skip-intro");
let bellAudioContext;
let introFadeTimer;
let introClosed = false;

async function ringBell() {
  const AudioContextConstructor = window.AudioContext || window.webkitAudioContext;
  if (!AudioContextConstructor) {
    console.warn("Bell audio is not supported in this browser.");
    return;
  }

  try {
    bellAudioContext ??= new AudioContextConstructor();
    if (bellAudioContext.state !== "running") await bellAudioContext.resume();

    const now = bellAudioContext.currentTime;
    const partials = [
      { frequency: 530, detune: -5, volume: 0.2, duration: 2.2 },
      { frequency: 775, detune: 6, volume: 0.15, duration: 1.9 },
      { frequency: 1168, detune: -3, volume: 0.1, duration: 1.6 },
      { frequency: 1745, detune: 4, volume: 0.065, duration: 1.4 },
      { frequency: 2490, detune: -4, volume: 0.05, duration: 1.2 },
      { frequency: 3180, detune: 2, volume: 0.035, duration: 1 },
      { frequency: 3960, detune: -2, volume: 0.022, duration: 0.8 },
    ];
    const echo = bellAudioContext.createDelay(0.5);
    const echoGain = bellAudioContext.createGain();
    const echoFeedback = bellAudioContext.createGain();
    echo.delayTime.setValueAtTime(0.14, now);
    echoGain.gain.setValueAtTime(0.2, now);
    echoFeedback.gain.setValueAtTime(0.24, now);
    echo.connect(echoGain);
    echoGain.connect(bellAudioContext.destination);
    echo.connect(echoFeedback);
    echoFeedback.connect(echo);
    window.setTimeout(() => {
      echo.disconnect();
      echoGain.disconnect();
      echoFeedback.disconnect();
    }, 4500);

    for (const partial of partials) {
      const oscillator = bellAudioContext.createOscillator();
      const gain = bellAudioContext.createGain();
      oscillator.type = "sine";
      oscillator.frequency.setValueAtTime(partial.frequency, now);
      oscillator.detune.setValueAtTime(partial.detune, now);
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.exponentialRampToValueAtTime(partial.volume, now + 0.006);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + partial.duration);
      oscillator.connect(gain);
      gain.connect(bellAudioContext.destination);
      gain.connect(echo);
      oscillator.start(now);
      oscillator.stop(now + partial.duration + 0.01);
    }

    const noiseDuration = 0.055;
    const noiseBuffer = bellAudioContext.createBuffer(
      1,
      Math.floor(bellAudioContext.sampleRate * noiseDuration),
      bellAudioContext.sampleRate
    );
    const noiseSamples = noiseBuffer.getChannelData(0);
    for (let index = 0; index < noiseSamples.length; index += 1) {
      noiseSamples[index] = (Math.random() * 2 - 1) * (1 - index / noiseSamples.length);
    }

    const noise = bellAudioContext.createBufferSource();
    const filter = bellAudioContext.createBiquadFilter();
    const noiseGain = bellAudioContext.createGain();
    noise.buffer = noiseBuffer;
    filter.type = "highpass";
    filter.frequency.setValueAtTime(2200, now);
    noiseGain.gain.setValueAtTime(0.065, now);
    noiseGain.gain.exponentialRampToValueAtTime(0.0001, now + noiseDuration);
    noise.connect(filter);
    filter.connect(noiseGain);
    noiseGain.connect(bellAudioContext.destination);
    noise.start(now);

  } catch (error) {
    console.warn("Browser blocked the intro bell sound.", error);
  }
}

function closeFightIntro() {
  if (introClosed) return;
  introClosed = true;
  window.clearTimeout(introFadeTimer);
  fightIntro.classList.add("is-fading");
  window.setTimeout(() => {
    fightIntro.hidden = true;
    document.querySelector("#hero-rsvp").focus({ preventScroll: true });
  }, 2000);
}

skipIntroButton.addEventListener("click", closeFightIntro);
document.addEventListener("keydown", (event) => {
  if (fightIntro.hidden) return;
  if (event.key === "Escape" && !fightIntro.hidden) closeFightIntro();
  if (event.key !== "Tab") return;
  event.preventDefault();
  skipIntroButton.focus();
});

skipIntroButton.focus({ preventScroll: true });
void ringBell();
introFadeTimer = window.setTimeout(closeFightIntro, 1000);

void renderRsvps();
