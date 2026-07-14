
const WEATHER_API_KEY = "bd5e378503939ddaee76f12ad7a97608";
const STORAGE_KEYS = {
    tasks: "ff_tasks",
    planner: "ff_planner",
    goals: "ff_goals",
    theme: "ff_theme",
    streak: "ff_streak",
    streakDate: "ff_streak_date",
    sessions: "ff_sessions",
    totalFocus: "ff_total_focus",
};

function load(key, fallback) {
    try {
        const v = localStorage.getItem(key);
        return v !== null ? JSON.parse(v) : fallback;
    } catch {
        return fallback;
    }
}

function save(key, value) {
    localStorage.setItem(key, JSON.stringify(value));
}

function formatTime12(date) {
    let h = date.getHours();
    const m = String(date.getMinutes()).padStart(2, "0");
    const ampm = h >= 12 ? "PM" : "AM";
    h = h % 12 || 12;
    return `${h}:${m} ${ampm}`;
}

function formatDate(date) {
    return date.toLocaleDateString("en-US", { weekday: "long", month: "short", day: "numeric" });
}

function initDateTime() {
    const dateEl = document.getElementById("dateDisplay");
    const timeEl = document.getElementById("timeDisplay");
    function tick() {
        const now = new Date();
        dateEl.textContent = formatDate(now);
        timeEl.textContent = formatTime12(now);
    }
    tick();
    setInterval(tick, 1000);
}

function initTheme() {
    const btn = document.getElementById("themeToggle");
    const root = document.documentElement;
    const saved = load(STORAGE_KEYS.theme, "dark");
    if (saved === "light") root.classList.add("light-theme");
    btn.textContent = saved === "light" ? "🌙" : "☀";
    btn.addEventListener("click", () => {
        const isLight = root.classList.toggle("light-theme");
        const next = isLight ? "light" : "dark";
        save(STORAGE_KEYS.theme, next);
        btn.textContent = next === "light" ? "🌙" : "☀";
    });
}

function initTasks() {
    let tasks = load(STORAGE_KEYS.tasks, []);
    const list = document.getElementById("taskList");
    const summary = document.getElementById("taskSummary");
    const progressBar = document.getElementById("taskProgressBar");
    const addBtn = document.getElementById("addTaskBtn");
    const form = document.getElementById("addTaskForm");
    const input = document.getElementById("taskInput");
    const prioritySelect = document.getElementById("taskPriority");
    const submitBtn = document.getElementById("submitTaskBtn");

    function getPriorityStyle(p) {
        if (p === "High") return "background:rgba(239,68,68,0.15);color:#fca5a5;border-radius:9999px;padding:0.15rem 0.5rem;font-size:0.7rem;flex-shrink:0";
        if (p === "Med") return "background:rgba(6,182,212,0.15);color:#67e8f9;border-radius:9999px;padding:0.15rem 0.5rem;font-size:0.7rem;flex-shrink:0";
        return "background:#1e293b;color:#94a3b8;border-radius:9999px;padding:0.15rem 0.5rem;font-size:0.7rem;flex-shrink:0";
    }

    function render() {
        const done = tasks.filter((t) => t.done).length;
        summary.textContent = `${done} of ${tasks.length} completed`;
        const pct = tasks.length ? Math.round((done / tasks.length) * 100) : 0;
        progressBar.style.width = pct + "%";
        document.getElementById("tasksDoneVal").textContent = `${done}/${tasks.length}`;
        document.getElementById("progressVal").textContent = pct + "%";
        updateScore();
        list.innerHTML = "";
        tasks.forEach((task, i) => {
            const row = document.createElement("div");
            row.className = "taskRow";
            if (task.done) row.style.opacity = "0.5";
            row.innerHTML = `
        <button class="check" style="width:1.125rem;height:1.125rem;border-radius:0.25rem;border:1px solid ${task.done ? "#06b6d4" : "#475569"};background:${task.done ? "#06b6d4" : "transparent"};display:flex;align-items:center;justify-content:center;font-size:0.625rem;color:#000;font-weight:700;flex-shrink:0;cursor:pointer" data-i="${i}">${task.done ? "✓" : ""}</button>
        <span style="flex:1;text-align:left;font-size:0.775rem;${task.done ? "text-decoration:line-through;color:#64748b" : ""}">${task.text}</span>
        <span style="${task.done ? "background:#1e293b;color:#94a3b8;border-radius:9999px;padding:0.15rem 0.5rem;font-size:0.7rem;flex-shrink:0" : getPriorityStyle(task.priority)}">${task.done ? "Done" : task.priority}</span>
        <button class="del" style="flex-shrink:0;color:#475569;cursor:pointer;font-size:0.8rem;background:none;border:none;padding:0 0.125rem" data-i="${i}">✕</button>`;
            list.appendChild(row);
        });
    }

    list.addEventListener("click", (e) => {
        const checkBtn = e.target.closest(".check");
        const delBtn = e.target.closest(".del");
        if (checkBtn) {
            const i = +checkBtn.dataset.i;
            tasks[i].done = !tasks[i].done;
            save(STORAGE_KEYS.tasks, tasks);
            render();
        }
        if (delBtn) {
            const i = +delBtn.dataset.i;
            tasks.splice(i, 1);
            save(STORAGE_KEYS.tasks, tasks);
            render();
        }
    });

    addBtn.addEventListener("click", () => form.classList.toggle("hidden"));

    function addTask() {
        const text = input.value.trim();
        if (!text) return;
        tasks.push({ text, priority: prioritySelect.value, done: false });
        save(STORAGE_KEYS.tasks, tasks);
        input.value = "";
        form.classList.add("hidden");
        render();
    }

    submitBtn.addEventListener("click", addTask);
    input.addEventListener("keydown", (e) => { if (e.key === "Enter") addTask(); });
    render();
}

function initPlanner() {
    let entries = load(STORAGE_KEYS.planner, []);
    const listEl = document.getElementById("plannerList");
    const addBtn = document.getElementById("addPlanBtn");
    const form = document.getElementById("addPlanForm");
    const timeIn = document.getElementById("planTime");
    const textIn = document.getElementById("planText");
    const submitBtn = document.getElementById("submitPlanBtn");

    function render() {
        entries.sort((a, b) => a.time.localeCompare(b.time));
        listEl.innerHTML = "";
        const nowHour = new Date().getHours();
        const nowMin = new Date().getMinutes();
        entries.forEach((entry, i) => {
            const [h, m] = entry.time.split(":").map(Number);
            const isNow = h === nowHour && m <= nowMin + 30 && m >= nowMin - 30;
            const isPast = h < nowHour || (h === nowHour && m < nowMin);
            const timeColor = isNow ? "#06b6d4" : isPast ? "#334155" : "#64748b";
            const timeFw = isNow ? "600" : "400";
            const row = document.createElement("div");
            row.style.cssText = "display:flex;gap:0.625rem;align-items:flex-start";
            row.innerHTML = `
        <span style="font-size:0.75rem;flex-shrink:0;margin-top:0.1rem;width:2.5rem;color:${timeColor};font-weight:${timeFw}">${entry.time}</span>
        <div style="border-left:2px solid ${isNow ? "#06b6d4" : "#1e293b"};padding-left:0.5rem;display:flex;align-items:center;gap:0.375rem;flex:1;min-width:0">
          <span style="font-size:0.8rem;${isPast ? "text-decoration:line-through;color:#475569" : "color:#e2e8f0"}">${entry.text}</span>
          ${isNow ? '<span style="font-size:0.6rem;padding:0.125rem 0.5rem;border-radius:9999px;background:rgba(6,182,212,0.15);color:#67e8f9;flex-shrink:0">NOW</span>' : ""}
        </div>
        <button class="delPlan" style="flex-shrink:0;color:#334155;background:none;border:none;cursor:pointer;font-size:0.75rem;padding:0 0.125rem;opacity:0;transition:opacity 0.15s" data-i="${i}" onmouseenter="this.style.opacity=1;this.style.color='#ef4444'" onmouseleave="this.style.opacity=0;this.style.color='#334155'">✕</button>`;
            listEl.appendChild(row);
        });
        if (!entries.length) {
            listEl.innerHTML = '<p style="font-size:0.8rem;color:#334155">No plans yet. Add one!</p>';
        }
    }

    listEl.addEventListener("click", (e) => {
        const btn = e.target.closest(".delPlan");
        if (btn) {
            entries.splice(+btn.dataset.i, 1);
            save(STORAGE_KEYS.planner, entries);
            render();
        }
    });

    addBtn.addEventListener("click", () => form.classList.toggle("hidden"));

    function addEntry() {
        const time = timeIn.value;
        const text = textIn.value.trim();
        if (!time || !text) return;
        entries.push({ time, text });
        save(STORAGE_KEYS.planner, entries);
        timeIn.value = "";
        textIn.value = "";
        form.classList.add("hidden");
        render();
    }

    submitBtn.addEventListener("click", addEntry);
    textIn.addEventListener("keydown", (e) => { if (e.key === "Enter") addEntry(); });
    render();
    setInterval(render, 60000);
}

function initGoals() {
    let goals = load(STORAGE_KEYS.goals, []);
    const listEl = document.getElementById("goalList");
    const summaryEl = document.getElementById("goalSummary");
    const addBtn = document.getElementById("addGoalBtn");
    const form = document.getElementById("addGoalForm");
    const input = document.getElementById("goalInput");
    const submitBtn = document.getElementById("submitGoalBtn");

    function render() {
        const done = goals.filter((g) => g.done).length;
        summaryEl.textContent = `${done} of ${goals.length} completed`;
        updateScore();
        listEl.innerHTML = "";
        goals.forEach((goal, i) => {
            const pct = goal.done ? 100 : 0;
            const div = document.createElement("div");
            div.style.cssText = "flex-shrink:0";
            div.innerHTML = `
        <div style="display:flex;justify-content:space-between;align-items:center;gap:0.375rem">
          <span style="font-size:0.8rem;flex:1;min-width:0;${goal.done ? "text-decoration:line-through;color:#475569" : "color:#e2e8f0"}">${goal.text}</span>
          <div style="display:flex;align-items:center;gap:0.375rem;flex-shrink:0">
            <span style="font-size:0.7rem;color:#64748b">${goal.done ? "1/1" : "0/1"}</span>
            <button class="toggleGoal" style="width:1rem;height:1rem;border-radius:0.25rem;border:1px solid ${goal.done ? "#4ade80" : "#475569"};background:${goal.done ? "#4ade80" : "transparent"};display:flex;align-items:center;justify-content:center;font-size:0.6rem;color:#000;cursor:pointer;flex-shrink:0" data-i="${i}">${goal.done ? "✓" : ""}</button>
            <button class="delGoal" style="color:#334155;background:none;border:none;cursor:pointer;font-size:0.75rem;opacity:0;transition:opacity 0.15s" data-i="${i}" onmouseenter="this.style.opacity=1;this.style.color='#ef4444'" onmouseleave="this.style.opacity=0;this.style.color='#334155'">✕</button>
          </div>
        </div>
        <div style="height:4px;background:#1e293b;border-radius:9999px;margin-top:0.3rem;overflow:hidden">
          <div style="height:100%;width:${pct}%;border-radius:9999px;background:${goal.done ? "#4ade80" : "#1e293b"};transition:width 0.4s,background 0.3s"></div>
        </div>`;
            listEl.appendChild(div);
        });
        if (!goals.length) {
            listEl.innerHTML = '<p style="font-size:0.8rem;color:#334155">No goals yet. Add one!</p>';
        }
    }

    listEl.addEventListener("click", (e) => {
        const tog = e.target.closest(".toggleGoal");
        const del = e.target.closest(".delGoal");
        if (tog) { goals[+tog.dataset.i].done = !goals[+tog.dataset.i].done; save(STORAGE_KEYS.goals, goals); render(); }
        if (del) { goals.splice(+del.dataset.i, 1); save(STORAGE_KEYS.goals, goals); render(); }
    });

    addBtn.addEventListener("click", () => form.classList.toggle("hidden"));

    function addGoal() {
        const text = input.value.trim();
        if (!text) return;
        goals.push({ text, done: false });
        save(STORAGE_KEYS.goals, goals);
        input.value = "";
        form.classList.add("hidden");
        render();
    }

    submitBtn.addEventListener("click", addGoal);
    input.addEventListener("keydown", (e) => { if (e.key === "Enter") addGoal(); });
    render();
}

function initPomodoro() {
    let workMins = load("ff_work_mins", 25);
    let breakMins = load("ff_break_mins", 5);
    let WORK_SECS = workMins * 60;
    let BREAK_SECS = breakMins * 60;
    let remaining = WORK_SECS;
    let isWork = true;
    let running = false;
    let interval = null;
    let sessions = load(STORAGE_KEYS.sessions, 0);
    let totalFocusSecs = load(STORAGE_KEYS.totalFocus, 0);

    const displayEl = document.getElementById("timerDisplay");
    const modeEl = document.getElementById("timerMode");
    const sessionLabelEl = document.getElementById("sessionLabel");
    const startPauseBtn = document.getElementById("startPauseBtn");
    const resetBtn = document.getElementById("resetBtn");
    const skipBtn = document.getElementById("skipBtn");
    const sessionCountEl = document.getElementById("sessionCount");
    const intervalDisplayEl = document.getElementById("intervalDisplay");
    const totalFocusEl = document.getElementById("totalFocusDisplay");
    const arc = document.getElementById("timerArc");
    const CIRCUMFERENCE = 276.46;

    function formatSecs(s) {
        return `${String(Math.floor(s / 60)).padStart(2, "0")}:${String(s % 60).padStart(2, "0")}`;
    }

    function formatTotal(s) {
        const h = Math.floor(s / 3600);
        const m = Math.floor((s % 3600) / 60);
        return h > 0 ? `${h}h ${m}m` : `${m}m`;
    }

    function updateArc() {
        const total = isWork ? WORK_SECS : BREAK_SECS;
        const elapsed = total - remaining;
        const progress = elapsed / total;
        arc.style.strokeDashoffset = CIRCUMFERENCE * progress;
    }

    function renderDurations() {
        intervalDisplayEl.textContent = workMins + "m";
        totalFocusEl.textContent = breakMins + "m";
    }

    function renderStats() {
        sessionCountEl.textContent = sessions;
        sessionLabelEl.textContent = isWork ? "Work" : "Break";
        modeEl.textContent = isWork ? "DEEP WORK" : "BREAK";
        renderDurations();
        updateScore();
    }

    function updateDisplay() {
        displayEl.textContent = formatSecs(remaining);
        updateArc();
    }

    function stopTimer() {
        clearInterval(interval);
        interval = null;
        running = false;
        startPauseBtn.textContent = "▶";
    }

    function tick() {
        if (remaining <= 0) {
            stopTimer();
            if (isWork) {
                sessions++;
                totalFocusSecs += WORK_SECS;
                save(STORAGE_KEYS.sessions, sessions);
                save(STORAGE_KEYS.totalFocus, totalFocusSecs);
                document.getElementById("focusTimeVal").textContent = formatTotal(totalFocusSecs);
            }
            isWork = !isWork;
            WORK_SECS = workMins * 60;
            BREAK_SECS = breakMins * 60;
            remaining = isWork ? WORK_SECS : BREAK_SECS;
            renderStats();
            updateDisplay();
            return;
        }
        remaining--;
        updateDisplay();
    }

    startPauseBtn.addEventListener("click", () => {
        if (running) {
            stopTimer();
        } else {
            interval = setInterval(tick, 1000);
            running = true;
            startPauseBtn.textContent = "⏸";
        }
    });

    resetBtn.addEventListener("click", () => {
        stopTimer();
        remaining = isWork ? WORK_SECS : BREAK_SECS;
        updateDisplay();
    });

    skipBtn.addEventListener("click", () => {
        stopTimer();
        if (isWork) {
            sessions++;
            totalFocusSecs += WORK_SECS - remaining;
            save(STORAGE_KEYS.sessions, sessions);
            save(STORAGE_KEYS.totalFocus, totalFocusSecs);
            document.getElementById("focusTimeVal").textContent = formatTotal(totalFocusSecs);
        }
        isWork = !isWork;
        WORK_SECS = workMins * 60;
        BREAK_SECS = breakMins * 60;
        remaining = isWork ? WORK_SECS : BREAK_SECS;
        renderStats();
        updateDisplay();
    });

    document.getElementById("sessionDec").addEventListener("click", () => {
        if (sessions <= 0) return;
        sessions--;
        save(STORAGE_KEYS.sessions, sessions);
        renderStats();
        updateScore();
    });

    document.getElementById("sessionInc").addEventListener("click", () => {
        sessions++;
        save(STORAGE_KEYS.sessions, sessions);
        renderStats();
        updateScore();
    });

    document.getElementById("workDec").addEventListener("click", () => {
        if (workMins <= 1) return;
        workMins--;
        save("ff_work_mins", workMins);
        WORK_SECS = workMins * 60;
        if (isWork && !running) { remaining = WORK_SECS; updateDisplay(); }
        renderDurations();
    });

    document.getElementById("workInc").addEventListener("click", () => {
        if (workMins >= 90) return;
        workMins++;
        save("ff_work_mins", workMins);
        WORK_SECS = workMins * 60;
        if (isWork && !running) { remaining = WORK_SECS; updateDisplay(); }
        renderDurations();
    });

    document.getElementById("breakDec").addEventListener("click", () => {
        if (breakMins <= 1) return;
        breakMins--;
        save("ff_break_mins", breakMins);
        BREAK_SECS = breakMins * 60;
        if (!isWork && !running) { remaining = BREAK_SECS; updateDisplay(); }
        renderDurations();
    });

    document.getElementById("breakInc").addEventListener("click", () => {
        if (breakMins >= 30) return;
        breakMins++;
        save("ff_break_mins", breakMins);
        BREAK_SECS = breakMins * 60;
        if (!isWork && !running) { remaining = BREAK_SECS; updateDisplay(); }
        renderDurations();
    });

    window._pomodoroReset = () => {
        stopTimer();
        sessions = 0;
        totalFocusSecs = 0;
        workMins = 25;
        breakMins = 5;
        WORK_SECS = 25 * 60;
        BREAK_SECS = 5 * 60;
        isWork = true;
        remaining = WORK_SECS;
        save(STORAGE_KEYS.sessions, 0);
        save(STORAGE_KEYS.totalFocus, 0);
        save("ff_work_mins", 25);
        save("ff_break_mins", 5);
        renderStats();
        updateDisplay();
        document.getElementById("focusTimeVal").textContent = "0m";
    };

    renderStats();
    updateDisplay();
}

function initMasterReset() {
    document.getElementById("masterResetBtn").addEventListener("click", () => {
        if (!confirm("Reset everything? This clears all tasks, goals, planner entries, and pomodoro data.")) return;
        Object.values(STORAGE_KEYS).forEach(k => localStorage.removeItem(k));
        localStorage.removeItem("ff_work_mins");
        localStorage.removeItem("ff_break_mins");
        if (window._pomodoroReset) window._pomodoroReset();
        location.reload();
    });
}

async function initWeather() {
    const cityEl = document.getElementById("weatherCity");
    const tempEl = document.getElementById("weatherTemp");
    const condEl = document.getElementById("weatherCondition");
    const humEl = document.getElementById("weatherHumidity");
    const windEl = document.getElementById("weatherWind");
    const feelsEl = document.getElementById("weatherFeels");

    const WEATHER_ICONS = {
        "clear sky": "☀️", "few clouds": "🌤", "scattered clouds": "⛅", "broken clouds": "🌥",
        "overcast clouds": "☁️", "light rain": "🌦", "moderate rain": "🌧", "heavy intensity rain": "🌧",
        "thunderstorm": "⛈", "snow": "❄️", "mist": "🌫", "fog": "🌫", "haze": "🌫",
        "drizzle": "🌦", "shower rain": "🌦",
    };

    function getIcon(desc) {
        const lower = desc.toLowerCase();
        for (const [key, icon] of Object.entries(WEATHER_ICONS)) {
            if (lower.includes(key)) return icon;
        }
        return "🌡️";
    }

    async function fetchWeather(lat, lon) {
        const url = `https://api.openweathermap.org/data/2.5/weather?lat=${lat}&lon=${lon}&appid=${WEATHER_API_KEY}&units=metric`;
        const res = await fetch(url);
        if (!res.ok) throw new Error("Weather fetch failed");
        return res.json();
    }

    async function loadWeather(lat, lon) {
        try {
            const data = await fetchWeather(lat, lon);
            const desc = data.weather[0].description;
            cityEl.textContent = data.name;
            tempEl.textContent = `${Math.round(data.main.temp)}°C`;
            condEl.textContent = `${getIcon(desc)} ${desc.charAt(0).toUpperCase() + desc.slice(1)}`;
            humEl.textContent = `${data.main.humidity}%`;
            windEl.textContent = `${Math.round(data.wind.speed * 3.6)} km/h`;
            feelsEl.textContent = `${Math.round(data.main.feels_like)}°C`;
        } catch {
            cityEl.textContent = "Unavailable";
            tempEl.textContent = "—";
            condEl.textContent = "Could not load weather";
        }
    }

    if (navigator.geolocation) {
        navigator.geolocation.getCurrentPosition(
            (pos) => loadWeather(pos.coords.latitude, pos.coords.longitude),
            () => loadWeather(23.0333, 72.6167)
        );
    } else {
        loadWeather(23.0333, 72.6167);
    }
}

async function initQuote() {
    const textEl = document.getElementById("quoteText");
    const authorEl = document.getElementById("quoteAuthor");
    const btn = document.getElementById("newQuoteBtn");

    const fallbacks = [
        { content: "The secret of getting ahead is getting started.", author: "Mark Twain" },
        { content: "It always seems impossible until it's done.", author: "Nelson Mandela" },
        { content: "Focus on being productive instead of busy.", author: "Tim Ferriss" },
        { content: "Action is the foundational key to all success.", author: "Pablo Picasso" },
        { content: "Do what you can, with what you have, where you are.", author: "Theodore Roosevelt" },
    ];

    async function fetchQuote() {
        textEl.textContent = "Loading...";
        authorEl.textContent = "—";
        try {
            const id = Math.floor(Math.random() * 100) + 1;
            const res = await fetch(`https://dummyjson.com/quotes/${id}`);
            if (!res.ok) throw new Error();
            const data = await res.json();
            textEl.textContent = `"${data.quote}"`;
            authorEl.textContent = `— ${data.author}`;
        } catch {
            const q = fallbacks[Math.floor(Math.random() * fallbacks.length)];
            textEl.textContent = `"${q.content}"`;
            authorEl.textContent = `— ${q.author}`;
        }
    }

    btn.addEventListener("click", fetchQuote);
    fetchQuote();
}

function initStreak() {
    const today = new Date().toDateString();
    const lastDate = load(STORAGE_KEYS.streakDate, null);
    let streak = load(STORAGE_KEYS.streak, 0);

    if (lastDate !== today) {
        const yesterday = new Date();
        yesterday.setDate(yesterday.getDate() - 1);
        if (lastDate === yesterday.toDateString()) {
            streak++;
        } else if (lastDate !== today) {
            streak = 1;
        }
        save(STORAGE_KEYS.streak, streak);
        save(STORAGE_KEYS.streakDate, today);
    }

    document.getElementById("streakVal").textContent = streak;

    const msgs = [
        ["🔥 On fire!", "You're building unstoppable momentum."],
        ["⚡ Consistent!", "Keep showing up — it compounds."],
        ["✨ In the zone", "Deep focus streak detected — protect it."],
        ["🎯 Locked in", "Your future self is proud of you."],
    ];
    const pick = msgs[Math.min(Math.floor(streak / 3), msgs.length - 1)];
    document.getElementById("streakLabel").textContent = pick[0];
    document.getElementById("streakMsg").textContent = pick[1];
    document.getElementById("overviewSub").textContent = streak > 1
        ? `${streak}-day streak — keep the momentum going.`
        : "Welcome back — let's have a great day.";
}

function updateScore() {
    const tasks = load(STORAGE_KEYS.tasks, []);
    const goals = load(STORAGE_KEYS.goals, []);
    const sessions = load(STORAGE_KEYS.sessions, 0);
    const taskPct = tasks.length ? tasks.filter((t) => t.done).length / tasks.length : 0;
    const goalPct = goals.length ? goals.filter((g) => g.done).length / goals.length : 0;
    const sessionScore = Math.min(sessions / 4, 1);
    const score = Math.round((taskPct * 40 + goalPct * 35 + sessionScore * 25));
    document.getElementById("scoreVal").textContent = score;
}

document.addEventListener("DOMContentLoaded", () => {
    initDateTime();
    initTheme();
    initStreak();
    initTasks();
    initPlanner();
    initGoals();
    initPomodoro();
    initMasterReset();
    initWeather();
    initQuote();
});
