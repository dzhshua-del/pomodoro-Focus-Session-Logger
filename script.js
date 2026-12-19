const STORAGE_KEY = "focus-pomodoro-data";
const RING_CIRCUMFERENCE = 2 * Math.PI * 127;
const DEFAULT_DURATIONS = { focus: 25, short: 5, long: 15 };
const MODE_DETAILS = {
  focus: { label: "Focus", caption: "TIME TO FOCUS", subtitle: "A little progress adds up." },
  short: { label: "Short break", caption: "TAKE A BREATHER", subtitle: "Step away. You’ve earned it." },
  long: { label: "Long break", caption: "REST & RESET", subtitle: "You’ve done great work. Rest up." }
};

const elements = {
  date: document.querySelector("#today-date"),
  timer: document.querySelector("#timer-display"),
  time: document.querySelector("#time-display"),
  caption: document.querySelector("#timer-caption"),
  subtitle: document.querySelector("#timer-subtitle"),
  ring: document.querySelector("#ring-progress"),
  hint: document.querySelector("#timer-hint"),
  start: document.querySelector("#start-button"),
  reset: document.querySelector("#reset-button"),
  skip: document.querySelector("#skip-button"),
  task: document.querySelector("#task-input"),
  sessionsCount: document.querySelector("#sessions-count"),
  focusMinutes: document.querySelector("#focus-minutes"),
  goalProgress: document.querySelector("#goal-progress"),
  goalLabel: document.querySelector("#goal-progress-label"),
  sessionList: document.querySelector("#session-list"),
  logCount: document.querySelector("#log-count"),
  focusLength: document.querySelector("#focus-length"),
  shortLength: document.querySelector("#short-length"),
  longLength: document.querySelector("#long-length"),
  saveSettings: document.querySelector("#save-settings")
};

function readData() {
  const stored = localStorage.getItem(STORAGE_KEY);
  if (!stored) return { durations: { ...DEFAULT_DURATIONS }, sessions: [] };

  try {
    const data = JSON.parse(stored);
    const durations = { ...DEFAULT_DURATIONS };
    for (const mode of Object.keys(durations)) {
      const value = Number(data.durations?.[mode]);
      if (Number.isInteger(value) && value >= 1 && value <= 90) durations[mode] = value;
    }
    const sessions = Array.isArray(data.sessions)
      ? data.sessions.filter((session) =>
        session &&
        typeof session.task === "string" &&
        typeof session.date === "string" &&
        typeof session.timestamp === "number" &&
        Number.isInteger(session.minutes) &&
        session.minutes > 0
      ).slice(-200)
      : [];
    return { durations, sessions };
  } catch {
    return { durations: { ...DEFAULT_DURATIONS }, sessions: [] };
  }
}

const data = readData();
let mode = "focus";
let remainingSeconds = data.durations[mode] * 60;
let totalSeconds = remainingSeconds;
let intervalId = null;
let deadline = null;

function saveData() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
}

function localDateKey(date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function todaySessions() {
  const today = localDateKey(new Date());
  return data.sessions.filter((session) => session.date === today);
}

function formatTime(seconds) {
  const minutes = Math.floor(seconds / 60);
  const remainder = seconds % 60;
  return `${String(minutes).padStart(2, "0")}:${String(remainder).padStart(2, "0")}`;
}

function updateTimerDisplay() {
  const minutes = Math.floor(remainingSeconds / 60);
  const seconds = remainingSeconds % 60;
  elements.time.textContent = formatTime(remainingSeconds);
  elements.time.setAttribute("aria-label", `${minutes} minutes ${seconds} seconds remaining`);
  elements.ring.style.strokeDasharray = String(RING_CIRCUMFERENCE);
  elements.ring.style.strokeDashoffset = String(
    RING_CIRCUMFERENCE * (1 - remainingSeconds / totalSeconds)
  );
  document.title = intervalId
    ? `${formatTime(remainingSeconds)} — ${MODE_DETAILS[mode].label} | Focus`
    : "Focus — Pomodoro timer";
}

function resetTimer() {
  window.clearInterval(intervalId);
  intervalId = null;
  deadline = null;
  totalSeconds = data.durations[mode] * 60;
  remainingSeconds = totalSeconds;
  elements.start.querySelector("span").textContent = `Start ${mode === "focus" ? "focus" : "break"}`;
  elements.start.querySelector("svg").innerHTML = '<path d="m9 6 10 6-10 6V6Z"/>';
  updateTimerDisplay();
}

function setMode(nextMode) {
  if (!MODE_DETAILS[nextMode]) return;
  mode = nextMode;
  document.querySelectorAll(".mode-button").forEach((button) => {
    const isActive = button.dataset.mode === mode;
    button.classList.toggle("is-active", isActive);
    button.setAttribute("aria-pressed", String(isActive));
  });
  elements.timer.dataset.mode = mode;
  elements.caption.textContent = MODE_DETAILS[mode].caption;
  elements.subtitle.textContent = MODE_DETAILS[mode].subtitle;
  elements.hint.textContent = mode === "focus"
    ? `Your next ${data.durations.focus} minutes start here.`
    : "A mindful pause is part of the process.";
  resetTimer();
}

function renderSessions() {
  const sessions = todaySessions();
  const focusMinutes = sessions.reduce((total, session) => total + session.minutes, 0);
  const sessionCount = sessions.length;
  elements.sessionsCount.textContent = String(sessionCount);
  elements.focusMinutes.textContent = String(focusMinutes);
  elements.goalLabel.textContent = `${Math.min(sessionCount, 8)} / 8 sessions`;
  elements.goalProgress.style.width = `${Math.min(sessionCount / 8, 1) * 100}%`;
  elements.logCount.textContent = `${sessionCount} today`;
  elements.sessionList.replaceChildren();

  if (sessions.length === 0) {
    const emptyState = document.createElement("div");
    emptyState.className = "empty-state";
    emptyState.innerHTML = '<span class="empty-icon" aria-hidden="true">✳</span><p>Your story starts with one session.</p><span>Complete a focus to see it here.</span>';
    elements.sessionList.append(emptyState);
    return;
  }

  sessions.slice().reverse().slice(0, 5).forEach((session) => {
    const row = document.createElement("div");
    row.className = "session-row";
    const mark = document.createElement("span");
    mark.className = "session-mark";
    mark.setAttribute("aria-hidden", "true");
    mark.textContent = "✳";
    const details = document.createElement("div");
    const task = document.createElement("div");
    task.className = "session-task";
    task.textContent = session.task;
    const time = document.createElement("div");
    time.className = "session-time";
    time.textContent = new Date(session.timestamp).toLocaleTimeString([], { hour: "numeric", minute: "2-digit" });
    details.append(task, time);
    const duration = document.createElement("span");
    duration.className = "session-duration";
    duration.textContent = `${session.minutes} min`;
    row.append(mark, details, duration);
    elements.sessionList.append(row);
  });
}

function completeTimer() {
  window.clearInterval(intervalId);
  intervalId = null;
  deadline = null;

  if (mode === "focus") {
    const now = new Date();
    data.sessions.push({
      task: elements.task.value.trim() || "Focused session",
      minutes: data.durations.focus,
      timestamp: now.getTime(),
      date: localDateKey(now)
    });
    data.sessions = data.sessions.slice(-200);
    saveData();
    renderSessions();
    const completedToday = todaySessions().length;
    const nextMode = completedToday % 4 === 0 ? "long" : "short";
    setMode(nextMode);
    elements.hint.textContent = "Focus complete. Take a well-earned break.";
  } else {
    setMode("focus");
    elements.hint.textContent = "Break complete. Ready for another focus?";
  }
}

function tick() {
  remainingSeconds = Math.max(0, Math.ceil((deadline - Date.now()) / 1000));
  updateTimerDisplay();
  if (remainingSeconds === 0) completeTimer();
}

function startOrPause() {
  if (intervalId) {
    remainingSeconds = Math.max(0, Math.ceil((deadline - Date.now()) / 1000));
    window.clearInterval(intervalId);
    intervalId = null;
    deadline = null;
    elements.start.querySelector("span").textContent = "Resume";
    elements.start.querySelector("svg").innerHTML = '<path d="m9 6 10 6-10 6V6Z"/>';
    elements.hint.textContent = "Paused. Pick up whenever you’re ready.";
    updateTimerDisplay();
    return;
  }

  deadline = Date.now() + remainingSeconds * 1000;
  elements.start.querySelector("span").textContent = "Pause session";
  elements.start.querySelector("svg").innerHTML = '<path d="M7 5h4v14H7zM15 5h4v14h-4z"/>';
  elements.hint.textContent = mode === "focus" ? "You’re doing great. Stay with it." : "Take this time for yourself.";
  intervalId = window.setInterval(tick, 250);
  updateTimerDisplay();
}

function skipMode() {
  const nextMode = mode === "focus" ? "short" : "focus";
  setMode(nextMode);
  elements.hint.textContent = `Switched to ${MODE_DETAILS[nextMode].label.toLowerCase()}.`;
}

function saveDurations() {
  const entries = [
    ["focus", elements.focusLength, 90],
    ["short", elements.shortLength, 30],
    ["long", elements.longLength, 60]
  ];
  for (const [key, input, maximum] of entries) {
    const value = Number(input.value);
    if (!Number.isInteger(value) || value < 1 || value > maximum) {
      input.setCustomValidity(`Enter a whole number between 1 and ${maximum}.`);
      input.reportValidity();
      input.focus();
      return;
    }
    input.setCustomValidity("");
    data.durations[key] = value;
  }
  saveData();
  setMode(mode);
  elements.hint.textContent = "Durations saved. You’re all set.";
  document.querySelector(".settings").open = false;
}

elements.date.textContent = new Intl.DateTimeFormat([], { weekday: "long", month: "short", day: "numeric" }).format(new Date()).toUpperCase();
elements.focusLength.value = String(data.durations.focus);
elements.shortLength.value = String(data.durations.short);
elements.longLength.value = String(data.durations.long);
document.querySelectorAll(".mode-button").forEach((button) => {
  button.addEventListener("click", () => setMode(button.dataset.mode));
});
elements.start.addEventListener("click", startOrPause);
elements.reset.addEventListener("click", () => {
  resetTimer();
  elements.hint.textContent = "Timer reset. Start whenever you’re ready.";
});
elements.skip.addEventListener("click", skipMode);
elements.saveSettings.addEventListener("click", saveDurations);
document.addEventListener("visibilitychange", () => {
  if (intervalId && !document.hidden) tick();
});
window.addEventListener("storage", (event) => {
  if (event.key === STORAGE_KEY) {
    const updated = readData();
    data.durations = updated.durations;
    data.sessions = updated.sessions;
    renderSessions();
  }
});

renderSessions();
setMode("focus");