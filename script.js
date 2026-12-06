const STORAGE_KEY = "taskflow_tasks_v1";
const THEME_KEY = "taskflow_dark_mode";

const taskForm = document.getElementById("taskForm");
const taskInput = document.getElementById("taskInput");
const categoryInput = document.getElementById("categoryInput");
const priorityInput = document.getElementById("priorityInput");
const dueDateInput = document.getElementById("dueDateInput");
const formError = document.getElementById("formError");
const taskList = document.getElementById("taskList");
const emptyState = document.getElementById("emptyState");
const searchInput = document.getElementById("searchInput");
const filterInput = document.getElementById("filterInput");
const categoryFilter = document.getElementById("categoryFilter");

let tasks = loadTasks();
let editingId = null;

function loadTasks() {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || "[]");
    return Array.isArray(saved) ? saved : [];
  } catch {
    return [];
  }
}

function saveTasks() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(tasks));
}

function createId() {
  return (window.crypto && crypto.randomUUID)
    ? crypto.randomUUID()
    : `${Date.now()}-${Math.random().toString(16).slice(2)}`;
}

function escapeHTML(value) {
  return String(value).replace(/[&<>"']/g, char => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#039;"
  })[char]);
}

function updateStats() {
  const completed = tasks.filter(task => task.completed).length;
  document.getElementById("totalCount").textContent = tasks.length;
  document.getElementById("completedCount").textContent = completed;
  document.getElementById("pendingCount").textContent = tasks.length - completed;
}

function getVisibleTasks() {
  const query = searchInput.value.trim().toLowerCase();
  const status = filterInput.value;
  const category = categoryFilter.value;
  return tasks.filter(task => {
    const matchesSearch = task.title.toLowerCase().includes(query);
    const matchesStatus = status === "all" ||
      (status === "completed" && task.completed) ||
      (status === "pending" && !task.completed);
    const matchesCategory = category === "all" || task.category === category;
    return matchesSearch && matchesStatus && matchesCategory;
  });
}

function renderTasks() {
  updateStats();
  const visibleTasks = getVisibleTasks();
  document.getElementById("visibleCount").textContent =
    `${visibleTasks.length} ${visibleTasks.length === 1 ? "task" : "tasks"}`;
  taskList.innerHTML = visibleTasks.map(task => `
    <li class="task-item ${task.completed ? "done" : ""}" data-id="${escapeHTML(task.id)}">
      <input class="task-check" type="checkbox" aria-label="Mark ${escapeHTML(task.title)} as completed" ${task.completed ? "checked" : ""}>
      <div class="task-main">
        <div class="task-title">${escapeHTML(task.title)}</div>
        <div class="task-meta">
          <span class="tag">${escapeHTML(task.category)}</span>
          <span class="tag priority-${task.priority.toLowerCase()}">${escapeHTML(task.priority)} priority</span>
        </div>
      </div>
      ${task.dueDate ? `<span class="due-date">Due: ${escapeHTML(formatDate(task.dueDate))}</span>` : ""}
      <div class="task-actions">
        <button class="icon-btn edit-btn" type="button" aria-label="Edit task" title="Edit">✎</button>
        <button class="icon-btn delete-btn" type="button" aria-label="Delete task" title="Delete">×</button>
      </div>
    </li>
  `).join("");
  emptyState.hidden = visibleTasks.length !== 0;
}

function formatDate(dateString) {
  const date = new Date(`${dateString}T00:00:00`);
  return date.toLocaleDateString(undefined, { day: "numeric", month: "short", year: "numeric" });
}

taskForm.addEventListener("submit", event => {
  event.preventDefault();
  const title = taskInput.value.trim();
  if (!title) {
    formError.textContent = "Please enter a task before adding it.";
    taskInput.focus();
    return;
  }
  formError.textContent = "";
  if (editingId) {
    const task = tasks.find(item => item.id === editingId);
    if (task) {
      task.title = title;
      task.category = categoryInput.value;
      task.priority = priorityInput.value;
      task.dueDate = dueDateInput.value;
    }
    editingId = null;
    taskForm.querySelector(".primary-btn").textContent = "＋ Add task";
  } else {
    tasks.unshift({
      id: createId(), title, category: categoryInput.value,
      priority: priorityInput.value, dueDate: dueDateInput.value, completed: false
    });
  }
  saveTasks();
  taskForm.reset();
  priorityInput.value = "Medium";
  renderTasks();
  taskInput.focus();
});

taskList.addEventListener("change", event => {
  if (!event.target.classList.contains("task-check")) return;
  const item = event.target.closest(".task-item");
  const task = tasks.find(task => task.id === item.dataset.id);
  if (task) {
    task.completed = event.target.checked;
    saveTasks();
    renderTasks();
  }
});

taskList.addEventListener("click", event => {
  const item = event.target.closest(".task-item");
  if (!item) return;
  const task = tasks.find(task => task.id === item.dataset.id);
  if (!task) return;

  if (event.target.closest(".delete-btn")) {
    tasks = tasks.filter(entry => entry.id !== task.id);
    if (editingId === task.id) resetEditor();
    saveTasks();
    renderTasks();
  }

  if (event.target.closest(".edit-btn")) {
    editingId = task.id;
    taskInput.value = task.title;
    categoryInput.value = task.category;
    priorityInput.value = task.priority;
    dueDateInput.value = task.dueDate || "";
    taskForm.querySelector(".primary-btn").textContent = "Save changes";
    formError.textContent = "";
    taskInput.focus();
    document.querySelector(".add-panel").scrollIntoView({ behavior: "smooth", block: "center" });
  }
});

function resetEditor() {
  editingId = null;
  taskForm.reset();
  priorityInput.value = "Medium";
  taskForm.querySelector(".primary-btn").textContent = "＋ Add task";
}

[searchInput, filterInput, categoryFilter].forEach(control =>
  control.addEventListener("input", renderTasks)
);

const themeToggle = document.getElementById("themeToggle");
function applyTheme(isDark) {
  document.body.classList.toggle("dark", isDark);
  themeToggle.textContent = isDark ? "☀️ Light mode" : "🌙 Dark mode";
}
applyTheme(localStorage.getItem(THEME_KEY) === "true");
themeToggle.addEventListener("click", () => {
  const isDark = !document.body.classList.contains("dark");
  localStorage.setItem(THEME_KEY, String(isDark));
  applyTheme(isDark);
});

renderTasks();
