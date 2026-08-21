// create.js - handles submitting the "new ticket" form

const form = document.getElementById("ticketForm");
const message = document.getElementById("formMessage");

form.addEventListener("submit", async (e) => {
  e.preventDefault();

  const payload = {
    customer_name: form.customer_name.value,
    customer_email: form.customer_email.value,
    subject: form.subject.value,
    description: form.description.value,
    priority: form.priority.value,
  };

  const res = await fetch("/api/tickets", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });

  message.classList.remove("hidden");

  if (res.ok) {
    const data = await res.json();
    message.className = "text-sm text-center text-green-600";
    message.textContent = `Ticket ${data.ticket_id} created! Redirecting...`;
    setTimeout(() => (window.location.href = `/ticket?id=${data.ticket_id}`), 900);
  } else {
    message.className = "text-sm text-center text-red-600";
    message.textContent = "Something went wrong. Please check the fields and try again.";
  }
});
