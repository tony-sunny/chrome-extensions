const form = document.getElementById("redirect-form");
const fromInput = document.getElementById("from-input");
const toInput = document.getElementById("to-input");
const submitBtn = document.getElementById("submit-btn");
const cancelBtn = document.getElementById("cancel-btn");
const list = document.getElementById("redirect-list");

let editingId = null;

async function getRedirects() {
  const { redirects = [] } = await chrome.storage.local.get("redirects");
  return redirects;
}

async function saveRedirects(redirects) {
  await chrome.storage.local.set({ redirects });
}

function nextId(redirects) {
  return redirects.reduce((max, r) => Math.max(max, r.id), 0) + 1;
}

function resetForm() {
  form.reset();
  editingId = null;
  submitBtn.textContent = "Add";
  cancelBtn.hidden = true;
}

async function render() {
  const redirects = await getRedirects();
  list.innerHTML = "";

  if (redirects.length === 0) {
    list.innerHTML = '<li class="empty-state">No redirects yet</li>';
    return;
  }

  for (const redirect of redirects) {
    const li = document.createElement("li");
    const paused = redirect.enabled === false;
    if (paused) li.classList.add("paused");

    const text = document.createElement("span");
    text.className = "redirect-text";
    text.textContent = `${redirect.from} → ${redirect.to}`;
    if (paused) text.title = "Paused";
    li.appendChild(text);

    const actions = document.createElement("div");
    actions.className = "redirect-actions";

    const toggleBtn = document.createElement("button");
    toggleBtn.textContent = paused ? "Resume" : "Pause";
    toggleBtn.addEventListener("click", async () => {
      const redirects = await getRedirects();
      const target = redirects.find((r) => r.id === redirect.id);
      if (!target) return;
      target.enabled = target.enabled === false;
      await saveRedirects(redirects);
      render();
    });
    actions.appendChild(toggleBtn);

    const editBtn = document.createElement("button");
    editBtn.textContent = "Edit";
    editBtn.addEventListener("click", () => {
      fromInput.value = redirect.from;
      toInput.value = redirect.to;
      editingId = redirect.id;
      submitBtn.textContent = "Save";
      cancelBtn.hidden = false;
      fromInput.focus();
    });
    actions.appendChild(editBtn);

    const deleteBtn = document.createElement("button");
    deleteBtn.textContent = "Delete";
    deleteBtn.addEventListener("click", async () => {
      const redirects = await getRedirects();
      await saveRedirects(redirects.filter((r) => r.id !== redirect.id));
      if (editingId === redirect.id) resetForm();
      render();
    });
    actions.appendChild(deleteBtn);

    li.appendChild(actions);
    list.appendChild(li);
  }
}

form.addEventListener("submit", async (event) => {
  event.preventDefault();
  const from = fromInput.value.trim();
  const to = toInput.value.trim();
  if (!from || !to) return;

  const redirects = await getRedirects();

  if (editingId !== null) {
    const redirect = redirects.find((r) => r.id === editingId);
    redirect.from = from;
    redirect.to = to;
  } else {
    redirects.push({ id: nextId(redirects), from, to, enabled: true });
  }

  await saveRedirects(redirects);
  resetForm();
  render();
});

cancelBtn.addEventListener("click", resetForm);

render();
