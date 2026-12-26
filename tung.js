const STORAGE_KEY_ROOMS = "restroom_sim_rooms_v1";
const STORAGE_KEY_LOGS = "restroom_sim_logs_v1";
const TOTAL_ROOMS = 16;

let currentFilter = "all";
let rooms = [];
let activityLogs = [];

const gridContainer = document.getElementById("restroom-grid");
const availableCountEl = document.getElementById("available-count");
const occupiedCountEl = document.getElementById("occupied-count");
const activityLogEl = document.getElementById("activity-log");

const tabButtons = document.querySelectorAll(".tab-btn");
const viewPanels = document.querySelectorAll(".view-panel");
const filterButtons = document.querySelectorAll(".filter-btn");

const manualForm = document.getElementById("manual-control-form");
const roomSelect = document.getElementById("room-select");
const statusSelect = document.getElementById("status-select");
const resetAllBtn = document.getElementById("reset-all-btn");

function createDefaultRooms() {
  const list = [];
  for (let i = 1; i <= TOTAL_ROOMS; i++) {
    list.push({
      id: i,
      name: `ห้อง ${i}`,
      status: "available", // "available" หรือ "occupied"
    });
  }
  return list;
}

function saveData() {
  localStorage.setItem(STORAGE_KEY_ROOMS, JSON.stringify(rooms));
  localStorage.setItem(STORAGE_KEY_LOGS, JSON.stringify(activityLogs));
}

function loadData() {
  const savedRooms = JSON.parse(localStorage.getItem(STORAGE_KEY_ROOMS)) || [];
  const savedLogs = JSON.parse(localStorage.getItem(STORAGE_KEY_LOGS)) || [];

  if (savedRooms.length === TOTAL_ROOMS) {
    rooms = savedRooms;
  } else {
    rooms = createDefaultRooms();
  }

  activityLogs = savedLogs;
}

function addLog(message) {
  const now = new Date();
  const timeText = now.toLocaleTimeString("th-TH", {
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  });

  activityLogs.unshift({
    time: timeText,
    message: message,
  });

  // เก็บประวัติล่าสุดไม่เกิน 20 รายการ
  if (activityLogs.length > 20) {
    activityLogs.pop();
  }
}

function renderRooms() {
  let availableCount = 0;
  let occupiedCount = 0;

  gridContainer.innerHTML = "";

  rooms.forEach((room) => {
    if (room.status === "available") {
      availableCount++;
    } else {
      occupiedCount++;
    }

    if (currentFilter !== "all" && room.status !== currentFilter) {
      return;
    }

    const isAvailable = room.status === "available";
    const statusText = isAvailable ? "สถานะ: ว่าง" : "สถานะ: ไม่ว่าง";
    const noteText = isAvailable ? "พร้อมใช้งาน" : "กำลังมีคนใช้งาน";
    const btnText = isAvailable ? "เข้าห้องน้ำ" : "ออกจากห้องน้ำ";

    const card = document.createElement("article");
    card.className = "room-card";
    card.dataset.room = String(room.id);
    card.dataset.status = room.status;

    card.innerHTML = `
      <div class="room-header">
        <span class="room-number">${room.name}</span>
        <span class="room-status" data-status-text>${statusText}</span>
      </div>
      <div class="room-body">
        <span class="status-dot" aria-hidden="true"></span>
        <span class="room-note">${noteText}</span>
      </div>
      <button type="button" class="action-btn" data-action="${isAvailable ? "enter" : "exit"}">
        ${btnText}
      </button>
    `;

    const actionBtn = card.querySelector(".action-btn");
    actionBtn.addEventListener("click", () => {
      toggleRoomStatus(room.id);
    });

    gridContainer.appendChild(card);
  });

  availableCountEl.textContent = String(availableCount);
  occupiedCountEl.textContent = String(occupiedCount);
}

function renderLogs() {
  activityLogEl.innerHTML = "";

  if (activityLogs.length === 0) {
    activityLogEl.innerHTML = `<li class="activity-empty">ยังไม่มีรายการเข้า-ออกห้องน้ำ</li>`;
    return;
  }

  activityLogs.forEach((entry) => {
    const li = document.createElement("li");
    li.textContent = `[${entry.time}] ${entry.message}`;
    activityLogEl.appendChild(li);
  });
}

function renderAll() {
  renderRooms();
  renderLogs();
}

function toggleRoomStatus(roomId) {
  const target = rooms.find((item) => item.id === roomId);
  if (!target) return;

  if (target.status === "available") {
    target.status = "occupied";
    addLog(`${target.name}: มีคนเข้าใช้งาน`);
  } else {
    target.status = "available";
    addLog(`${target.name}: ใช้งานเสร็จแล้ว (ว่าง)`);
  }

  saveData();
  renderAll();
}

tabButtons.forEach((btn) => {
  btn.addEventListener("click", () => {
    const targetView = btn.dataset.view; // "grid" หรือ "summary"

    tabButtons.forEach((b) => b.classList.remove("is-active"));
    btn.classList.add("is-active");

    viewPanels.forEach((panel) => panel.classList.remove("is-active"));
    const activePanel = document.getElementById(`${targetView}-view`);
    if (activePanel) {
      activePanel.classList.add("is-active");
    }
  });
});

filterButtons.forEach((btn) => {
  btn.addEventListener("click", () => {
    currentFilter = btn.dataset.filter;

    filterButtons.forEach((b) => b.classList.remove("is-active"));
    btn.classList.add("is-active");

    renderRooms();
  });
});

manualForm.addEventListener("submit", (event) => {
  event.preventDefault();

  const rawRoomValue = roomSelect.value.trim();
  const rawStatusValue = statusSelect.value.trim();

  if (rawRoomValue === "" || rawStatusValue === "") {
    alert("กรุณาเลือกหมายเลขห้องและสถานะให้ครบถ้วน");
    return;
  }

  const roomNumber = Number(rawRoomValue);
  if (Number.isNaN(roomNumber) || roomNumber < 1 || roomNumber > TOTAL_ROOMS) {
    alert("หมายเลขห้องไม่ถูกต้อง");
    return;
  }

  const target = rooms.find((item) => item.id === roomNumber);
  if (!target) return;

  if (rawStatusValue === "available") {
    target.status = "available";
    addLog(`(ควบคุมเอง) ${target.name}: เปลี่ยนสถานะเป็น ว่าง`);
  } else if (rawStatusValue === "occupied") {
    target.status = "occupied";
    addLog(`(ควบคุมเอง) ${target.name}: เปลี่ยนสถานะเป็น มีคนใช้งาน`);
  } else {
    alert("สถานะที่เลือกไม่ถูกต้อง");
    return;
  }

  saveData();
  renderAll();
});

resetAllBtn.addEventListener("click", () => {
  rooms = createDefaultRooms();
  addLog("รีเซ็ตสถานะทุกห้อง (1–16) เป็น ว่าง");
  saveData();
  renderAll();
});

loadData();
renderAll();