/* Vistula Task Manager Extended
   Uses Supabase's PostgREST API directly from the browser.
   Only a public publishable/anon key belongs in config.json. */
let config = {};
let tasks = [];
let categories = [];
let editingTaskId = null;

const $ = (id) => document.getElementById(id);
const taskForm = $("task-form");
const taskTitle = $("task-title");
const taskDescription = $("task-description");
const taskCategory = $("task-category");
const taskList = $("task-list");
const statusMessage = $("status-message");

function showMessage(message, type = "") {
  statusMessage.textContent = message;
  statusMessage.className = `status ${type}`;
}
function headers(extra = {}) {
  return {
    apikey: config.supabasePublishableKey,
    Authorization: `Bearer ${config.supabasePublishableKey}`,
    "Content-Type": "application/json",
    ...extra
  };
}
function endpoint(table, query = "") {
  return `${config.supabaseUrl}/rest/v1/${table}${query}`;
}
async function api(table, options = {}, query = "") {
  const response = await fetch(endpoint(table, query), {
    ...options,
    headers: headers(options.headers || {})
  });
  if (!response.ok) {
    const detail = await response.text();
    throw new Error(`${response.status}: ${detail || response.statusText}`);
  }
  if (response.status === 204) return null;
  const text = await response.text();
  return text ? JSON.parse(text) : null;
}

async function initializeApp() {
  try {
    const response = await fetch("config.json");
    if (!response.ok) throw new Error("Could not load config.json.");
    config = await response.json();
    if (!config.supabaseUrl || !config.supabasePublishableKey ||
        config.supabaseUrl.includes("YOUR-PROJECT") ||
        config.supabasePublishableKey.includes("YOUR-PUBLISHABLE")) {
      throw new Error("Add your NEW demonstration Supabase project URL and publishable key to config.json.");
    }
    await loadCategories();
    await loadTasks();
  } catch (error) {
    console.error(error);
    showMessage(`Setup needed: ${error.message}`, "error");
  }
}

async function loadCategories() {
  categories = await api("categories", {}, "?select=*&order=name.asc");
  renderCategoryOptions();
  renderCategories();
}
function renderCategoryOptions() {
  const current = taskCategory.value;
  taskCategory.innerHTML = '<option value="">Select a category</option>';
  $("filter-category").innerHTML = '<option value="">All categories</option>';
  categories.forEach(category => {
    const option = new Option(category.name, category.id);
    taskCategory.add(option);
    $("filter-category").add(new Option(category.name, category.id));
  });
  if (categories.some(c => String(c.id) === current)) taskCategory.value = current;
}
function renderCategories() {
  const container = $("category-list");
  container.replaceChildren();
  if (!categories.length) {
    container.textContent = "No categories yet. Add your first category.";
    container.className = "category-list muted";
    return;
  }
  container.className = "category-list";
  categories.forEach(category => {
    const chip = document.createElement("span");
    chip.className = "category-chip";
    chip.textContent = category.name;
    container.append(chip);
  });
}

async function loadTasks() {
  try {
    // The embedded relationship returns the category name for each task.
    tasks = await api("tasks", {}, "?select=*,categories(name)&order=id.desc");
    renderTasks();
    updateSummary();
    showMessage(`Loaded ${tasks.length} task(s) from Supabase.`, "success");
  } catch (error) {
    console.error(error);
    showMessage(`Unable to load tasks: ${error.message}`, "error");
  }
}
function updateSummary() {
  $("total-count").textContent = tasks.length;
  $("completed-count").textContent = tasks.filter(t => t.completed).length;
  $("incomplete-count").textContent = tasks.filter(t => !t.completed).length;
}
function renderTasks() {
  const categoryFilter = $("filter-category").value;
  const statusFilter = $("filter-status").value;
  const visibleTasks = tasks.filter(task => {
    const categoryMatch = !categoryFilter || String(task.category_id) === categoryFilter;
    const statusMatch = statusFilter === "all" || String(task.completed) === statusFilter;
    return categoryMatch && statusMatch;
  });
  taskList.replaceChildren();
  if (!visibleTasks.length) {
    const empty = document.createElement("p");
    empty.className = "empty-state";
    empty.textContent = tasks.length ? "No tasks match these filters." : "No tasks yet. Add your first task above.";
    taskList.append(empty);
    return;
  }
  visibleTasks.forEach(task => {
    const item = document.createElement("article");
    item.className = `task-item${task.completed ? " completed" : ""}`;
    const main = document.createElement("div");
    main.className = "task-main";
    const title = document.createElement("h3");
    title.className = "task-title";
    title.textContent = task.title;
    const description = document.createElement("p");
    description.className = "task-description";
    description.textContent = task.description || "No description provided.";
    const meta = document.createElement("div");
    meta.className = "task-meta";
    const category = document.createElement("span");
    category.className = "pill";
    category.textContent = task.categories?.name || "Uncategorised";
    const state = document.createElement("span");
    state.className = `pill ${task.completed ? "done" : "pending"}`;
    state.textContent = task.completed ? "Completed" : "Incomplete";
    meta.append(category, state);
    main.append(title, description, meta);

    const actions = document.createElement("div");
    actions.className = "task-actions";
    const edit = makeButton("Edit", "edit-task", () => beginEdit(task));
    const toggle = makeButton(task.completed ? "Mark incomplete" : "Complete", "toggle-task", () => toggleTask(task));
    const remove = makeButton("Delete", "delete-task", () => deleteTask(task.id));
    actions.append(edit, toggle, remove);
    item.append(main, actions);
    taskList.append(item);
  });
}
function makeButton(label, className, handler) {
  const button = document.createElement("button");
  button.type = "button";
  button.className = className;
  button.textContent = label;
  button.addEventListener("click", handler);
  return button;
}

taskForm.addEventListener("submit", async event => {
  event.preventDefault();
  const title = taskTitle.value.trim();
  const categoryId = taskCategory.value;
  if (!title || !categoryId) {
    showMessage("Enter a title and choose a category.", "error");
    return;
  }
  const payload = {
    title,
    description: taskDescription.value.trim() || null,
    category_id: Number(categoryId)
  };
  const submit = $("task-submit");
  submit.disabled = true;
  try {
    if (editingTaskId !== null) {
      await api("tasks", {
        method: "PATCH",
        headers: { Prefer: "return=representation" },
        body: JSON.stringify(payload)
      }, `?id=eq.${encodeURIComponent(editingTaskId)}`);
      showMessage("Task updated successfully.", "success");
    } else {
      payload.completed = false;
      await api("tasks", {
        method: "POST",
        headers: { Prefer: "return=representation" },
        body: JSON.stringify(payload)
      });
      showMessage("Task created successfully.", "success");
    }
    resetTaskForm();
    await loadTasks();
  } catch (error) {
    console.error(error);
    showMessage(`Could not save task: ${error.message}`, "error");
  } finally {
    submit.disabled = false;
  }
});

function beginEdit(task) {
  editingTaskId = task.id;
  taskTitle.value = task.title;
  taskDescription.value = task.description || "";
  taskCategory.value = String(task.category_id);
  $("form-heading").textContent = "Edit task";
  $("task-submit").textContent = "Save changes";
  $("cancel-edit").classList.remove("hidden");
  taskForm.scrollIntoView({ behavior: "smooth", block: "center" });
}
function resetTaskForm() {
  editingTaskId = null;
  taskForm.reset();
  $("form-heading").textContent = "Create a task";
  $("task-submit").textContent = "Add task";
  $("cancel-edit").classList.add("hidden");
}
$("cancel-edit").addEventListener("click", resetTaskForm);

async function toggleTask(task) {
  try {
    await api("tasks", {
      method: "PATCH",
      headers: { Prefer: "return=representation" },
      body: JSON.stringify({ completed: !task.completed })
    }, `?id=eq.${encodeURIComponent(task.id)}`);
    await loadTasks();
  } catch (error) {
    showMessage(`Could not update task: ${error.message}`, "error");
  }
}
async function deleteTask(id) {
  if (!confirm("Delete this task permanently?")) return;
  try {
    await api("tasks", { method: "DELETE" }, `?id=eq.${encodeURIComponent(id)}`);
    showMessage("Task deleted.", "success");
    await loadTasks();
  } catch (error) {
    showMessage(`Could not delete task: ${error.message}`, "error");
  }
}

$("category-form").addEventListener("submit", async event => {
  event.preventDefault();
  const input = $("category-name");
  const name = input.value.trim();
  if (!name) return;
  try {
    await api("categories", {
      method: "POST",
      headers: { Prefer: "return=representation" },
      body: JSON.stringify({ name })
    });
    input.value = "";
    await loadCategories();
    showMessage("Category created successfully.", "success");
  } catch (error) {
    showMessage(`Could not create category: ${error.message}`, "error");
  }
});

$("filter-category").addEventListener("change", renderTasks);
$("filter-status").addEventListener("change", renderTasks);
$("clear-filters").addEventListener("click", () => {
  $("filter-category").value = "";
  $("filter-status").value = "all";
  renderTasks();
});

initializeApp();
