// ticket.js - powers the single-ticket detail/update page

const content = document.getElementById("ticketContent");

const params = new URLSearchParams(window.location.search);
const ticketId = params.get("id");

async function loadTicket() {
  if (!ticketId) {
    content.innerHTML = `<p class="text-red-500 text-sm">No ticket ID provided.</p>`;
    return;
  }

  const res = await fetch(`/api/tickets/${ticketId}`);

  if (!res.ok) {
    content.innerHTML = `<p class="text-red-500 text-sm">Ticket not found.</p>`;
    return;
  }

  const t = await res.json();
  render(t);
}

function render(t) {
  const notesHtml = t.notes.length
    ? t.notes
        .map(
          (n) => `
        <div class="border-l-2 border-slate-200 pl-3 py-1">
          <p class="text-sm text-slate-700">${escapeHtml(n.note_text)}</p>
          <p class="text-xs text-slate-400">${new Date(n.created_at).toLocaleString()}</p>
        </div>`
        )
        .join("")
    : `<p class="text-sm text-slate-400">No notes yet.</p>`;

  content.innerHTML = `
    <div class="flex items-start justify-between mb-4">
      <div>
        <p class="font-mono text-xs text-slate-400">${t.ticket_id}</p>
        <h2 class="text-lg font-semibold text-slate-800">${escapeHtml(t.subject)}</h2>
      </div>
    </div>

    <div class="grid grid-cols-2 gap-4 text-sm mb-6">
      <div>
        <p class="text-slate-400">Customer</p>
        <p class="text-slate-700">${escapeHtml(t.customer_name)}</p>
      </div>
      <div>
        <p class="text-slate-400">Email</p>
        <p class="text-slate-700">${escapeHtml(t.customer_email)}</p>
      </div>
      <div class="col-span-2">
        <p class="text-slate-400">Description</p>
        <p class="text-slate-700">${escapeHtml(t.description)}</p>
      </div>
    </div>

    <div class="grid grid-cols-2 gap-4 mb-6">
      <div>
        <label class="block text-xs font-medium text-slate-500 mb-1">Status</label>
        <select id="statusSelect" class="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm">
          ${["Open", "In Progress", "Closed"]
            .map((s) => `<option value="${s}" ${s === t.status ? "selected" : ""}>${s}</option>`)
            .join("")}
        </select>
      </div>
      <div>
        <label class="block text-xs font-medium text-slate-500 mb-1">Priority</label>
        <select id="prioritySelect" class="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm">
          ${["Low", "Medium", "High"]
            .map((p) => `<option value="${p}" ${p === t.priority ? "selected" : ""}>${p}</option>`)
            .join("")}
        </select>
      </div>
    </div>

    <div class="mb-6">
      <label class="block text-xs font-medium text-slate-500 mb-1">Add a note</label>
      <textarea id="noteInput" rows="2" class="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm" placeholder="Add an internal note or update..."></textarea>
    </div>

    <button id="saveBtn" class="bg-slate-900 text-white px-4 py-2 rounded-lg text-sm font-medium hover:bg-slate-700 mb-6">
      Save Changes
    </button>
    <p id="saveMessage" class="text-sm hidden mb-6"></p>

    <div>
      <h3 class="text-sm font-semibold text-slate-700 mb-2">Notes History</h3>
      <div class="space-y-3">${notesHtml}</div>
    </div>
  `;

  document.getElementById("saveBtn").addEventListener("click", () => saveChanges(t.ticket_id));
}

async function saveChanges(ticketId) {
  const status = document.getElementById("statusSelect").value;
  const priority = document.getElementById("prioritySelect").value;
  const notes = document.getElementById("noteInput").value.trim();
  const saveMessage = document.getElementById("saveMessage");

  const payload = { status, priority };
  if (notes) payload.notes = notes;

  const res = await fetch(`/api/tickets/${ticketId}`, {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });

  saveMessage.classList.remove("hidden");

  if (res.ok) {
    saveMessage.className = "text-sm mb-6 text-green-600";
    saveMessage.textContent = "Saved!";
    loadTicket(); // refresh to show new note + updated fields
  } else {
    saveMessage.className = "text-sm mb-6 text-red-600";
    saveMessage.textContent = "Failed to save. Try again.";
  }
}

function escapeHtml(str) {
  const div = document.createElement("div");
  div.textContent = str;
  return div.innerHTML;
}

loadTicket();
