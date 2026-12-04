if ("serviceWorker" in navigator) {
  navigator.serviceWorker.register("./sw.js").catch(() => {});
}

let currentUser = JSON.parse(localStorage.getItem("replog_user")) || null;
let workouts = JSON.parse(localStorage.getItem("replog_workouts")) || [
  { id: 101, title: "Morning Push", date: "2026-12-04", exercise: "Push-up", sets: 4, reps: 20, weight: 0 },
  { id: 102, title: "Leg Strength", date: "2026-12-02", exercise: "Goblet Squat", sets: 3, reps: 12, weight: 20 }
];
let syncQueue = JSON.parse(localStorage.getItem("replog_sync_queue")) || [];
let isOffline = false;

function calculateVolume(list) {
  return list.reduce((sum, w) => sum + w.sets * w.reps * w.weight, 0);
}

function updateNetworkUI() {
  const banner = document.getElementById("sync-banner");
  const btn = document.getElementById("toggle-offline-btn");
  if (isOffline) {
    banner.className = "sync-bar offline";
    banner.textContent = `Offline Mode • ${syncQueue.length} change(s) queued locally`;
    btn.textContent = "Go Online & Sync";
  } else {
    if (syncQueue.length > 0) {
      syncQueue = [];
      localStorage.setItem("replog_sync_queue", JSON.stringify(syncQueue));
    }
    banner.className = "sync-bar online";
    banner.textContent = "Online • All Data Synced";
    btn.textContent = "Simulate Offline";
  }
  document.getElementById("stat-sync").textContent = syncQueue.length;
}

document.getElementById("toggle-offline-btn").addEventListener("click", () => {
  isOffline = !isOffline;
  updateNetworkUI();
});

function checkAuth() {
  const authView = document.getElementById("auth-view");
  const appView = document.getElementById("app-view");
  if (currentUser) {
    authView.classList.add("hidden");
    appView.classList.remove("hidden");
    document.getElementById("user-display").textContent = currentUser.name;
    renderAll();
    updateNetworkUI();
  } else {
    authView.classList.remove("hidden");
    appView.classList.add("hidden");
  }
}

document.getElementById("login-form").addEventListener("submit", (e) => {
  e.preventDefault();
  currentUser = {
    name: document.getElementById("username-input").value.trim(),
    email: document.getElementById("email-input").value.trim()
  };
  localStorage.setItem("replog_user", JSON.stringify(currentUser));
  checkAuth();
});

document.getElementById("logout-btn").addEventListener("click", () => {
  localStorage.removeItem("replog_user");
  currentUser = null;
  checkAuth();
});

document.querySelectorAll(".nav-btn").forEach((btn) => {
  btn.addEventListener("click", () => {
    document.querySelectorAll(".nav-btn").forEach((b) => b.classList.remove("active"));
    btn.classList.add("active");
    document.querySelectorAll(".route-section").forEach((s) => s.classList.add("hidden"));
    document.getElementById(`route-${btn.dataset.route}`).classList.remove("hidden");
  });
});

document.getElementById("workout-form").addEventListener("submit", (e) => {
  e.preventDefault();
  const editId = document.getElementById("edit-id").value;
  const payload = {
    id: editId ? Number(editId) : Date.now(),
    title: document.getElementById("w-title").value.trim(),
    date: document.getElementById("w-date").value,
    exercise: document.getElementById("w-exercise").value,
    sets: Number(document.getElementById("w-sets").value),
    reps: Number(document.getElementById("w-reps").value),
    weight: Number(document.getElementById("w-weight").value)
  };

  if (editId) {
    workouts = workouts.map((w) => (w.id === payload.id ? payload : w));
    document.getElementById("edit-id").value = "";
    document.getElementById("form-heading").textContent = "Log New Workout";
    document.getElementById("save-btn").textContent = "Save Workout";
  } else {
    workouts.unshift(payload);
  }

  if (isOffline) {
    syncQueue.push({ action: editId ? "UPDATE" : "CREATE", payload });
    localStorage.setItem("replog_sync_queue", JSON.stringify(syncQueue));
  }

  localStorage.setItem("replog_workouts", JSON.stringify(workouts));
  e.target.reset();
  document.getElementById("w-date").valueAsDate = new Date();
  renderAll();
  updateNetworkUI();
});

function editWorkout(id) {
  const w = workouts.find((item) => item.id === id);
  if (!w) return;
  document.getElementById("edit-id").value = w.id;
  document.getElementById("w-title").value = w.title;
  document.getElementById("w-date").value = w.date;
  document.getElementById("w-exercise").value = w.exercise;
  document.getElementById("w-sets").value = w.sets;
  document.getElementById("w-reps").value = w.reps;
  document.getElementById("w-weight").value = w.weight;
  document.getElementById("form-heading").textContent = "Edit Workout";
  document.getElementById("save-btn").textContent = "Update Workout";
}

function deleteWorkout(id) {
  workouts = workouts.filter((w) => w.id !== id);
  if (isOffline) {
    syncQueue.push({ action: "DELETE", id });
    localStorage.setItem("replog_sync_queue", JSON.stringify(syncQueue));
  }
  localStorage.setItem("replog_workouts", JSON.stringify(workouts));
  renderAll();
  updateNetworkUI();
}

function renderAll() {
  document.getElementById("stat-workouts").textContent = workouts.length;
  document.getElementById("stat-sets").textContent = workouts.reduce((s, w) => s + w.sets, 0);
  document.getElementById("stat-volume").textContent = `${calculateVolume(workouts)} kg`;

  const cardHTML = (w, allowEdit) => `
    <div class="workout-item">
      <div>
        <strong>${w.title}</strong> — ${w.exercise}
        <div class="meta">${w.date} • ${w.sets} sets × ${w.reps} reps @ ${w.weight} kg</div>
      </div>
      <div class="actions">
        ${allowEdit ? `<button class="btn-secondary" onclick="editWorkout(${w.id})">Edit</button>` : ""}
        <button class="btn-danger" onclick="deleteWorkout(${w.id})">Delete</button>
      </div>
    </div>
  `;

  document.getElementById("recent-list").innerHTML = workouts.slice(0, 3).map((w) => cardHTML(w, false)).join("");
  document.getElementById("workout-list").innerHTML = workouts.map((w) => cardHTML(w, true)).join("");
}

document.getElementById("w-date").valueAsDate = new Date();
checkAuth();