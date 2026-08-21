// app.js - powers the ticket list page (search-as-you-type + status filter)

const ticketsBody = document.getElementById("ticketsBody");
const emptyState = document.getElementById("emptyState");
const searchInput = document.getElementById("searchInput");
const statusFilter = document.getElementById("statusFilter");

const priorityColors = {
  Low: "bg-slate-100 text-slate-600",
  Medium: "bg-amber-100 text-amber-700",
  High: "bg-red-100 text-red-700",
};

const statusColors = {
  Open: "bg-blue-100 text-blue-700",
  "In Progress": "bg-amber-100 text-amber-700",
  Closed: "bg-green-100 text-green-700",
};

async function loadTickets() {
  const params = new URLSearchParams();
  if (searchInput.value.trim()) params.append("search", searchInput.value.trim());
  if (statusFilter.value) params.append("status", statusFilter.value);

  const res = await fetch(`/api/tickets?${params.toString()}`);
  const tickets = await res.json();

  ticketsBody.innerHTML = "";

  if (tickets.length === 0) {
    emptyState.classList.remove("hidden");
    return;
  }
  emptyState.classList.add("hidden");

  for (const t of tickets) {
    const row = document.createElement("tr");
    row.className = "hover:bg-slate-50 cursor-pointer";
    row.onclick = () => (window.location.href = `/ticket?id=${t.ticket_id}`);

    row.innerHTML = `
      <td class="px-4 py-3 font-mono text-xs text-slate-500">${t.ticket_id}</td>
      <td class="px-4 py-3">${escapeHtml(t.customer_name)}</td>
      <td class="px-4 py-3">${escapeHtml(t.subject)}</td>
      <td class="px-4 py-3">
        <span class="px-2 py-1 rounded-full text-xs font-medium ${priorityColors[t.priority] || ""}">
          ${t.priority}
        </span>
      </td>
      <td class="px-4 py-3">
        <span class="px-2 py-1 rounded-full text-xs font-medium ${statusColors[t.status] || ""}">
          ${t.status}
        </span>
      </td>
      <td class="px-4 py-3 text-slate-500 text-xs">${new Date(t.created_at).toLocaleString()}</td>
    `;
    ticketsBody.appendChild(row);
  }
}

function escapeHtml(str) {
  const div = document.createElement("div");
  div.textContent = str;
  return div.innerHTML;
}

// Live search: re-fetch as the user types (debounced so we don't hammer the API)
let debounceTimer;
searchInput.addEventListener("input", () => {
  clearTimeout(debounceTimer);
  debounceTimer = setTimeout(loadTickets, 250);
});

statusFilter.addEventListener("change", loadTickets);

loadTickets();
