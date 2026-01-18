async function getJson(url, opts) {
  const res = await fetch(url, opts);
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.message || `Request failed: ${res.status}`);
  return data;
}

function escapeHtml(s) {
  return String(s || "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;");
}

function renderSummary(payload) {
  const d = payload.data;
  const t = d.totals;
  const s = (d.sentiment || [])
    .map((x) => `${x.sentiment}: ${x.count}`)
    .join(" | ");
  return `
Total: ${t.total}
New: ${t.new_count}
Processed: ${t.processed_count}

Sentiment: ${s || "n/a"}
`;
}

function renderThemes(payload) {
  const top = payload.data.top_themes || [];
  if (!top.length) return "No themes yet. Run the workflow.";
  return top.map((t) => `${t.theme} — ${t.count}`).join("\n");
}

function renderUrgent(payload) {
  const items = payload.data || [];
  if (!items.length) return `<div class="empty">No insights yet. Ingest mock feedback + run workflow.</div>`;

  return items
    .map((x) => {
      const title = escapeHtml(x.title || "(no title)");
      const summary = escapeHtml(x.summary || "");
      const url = x.url ? `<a href="${escapeHtml(x.url)}" target="_blank" rel="noreferrer">link</a>` : "";
      return `
<div class="row">
  <div class="row-top">
    <div class="row-title">${title}</div>
    <div class="row-meta">
      <span class="tag">src:${escapeHtml(x.source)}</span>
      <span class="tag">theme:${escapeHtml(x.theme)}</span>
      <span class="tag">sent:${escapeHtml(x.sentiment)}</span>
      <span class="tag">urg:${escapeHtml(x.urgency)}</span>
      ${url}
    </div>
  </div>
  <div class="row-summary">${summary}</div>
  <div class="row-time">${escapeHtml(x.extracted_at)}</div>
</div>`;
    })
    .join("");
}

async function refresh() {
  const days = document.getElementById("days").value || "7";

  const summary = await getJson(`/api/insights/summary?days=${encodeURIComponent(days)}`);
  document.getElementById("summary").textContent = renderSummary(summary);

  document.getElementById("themes").textContent = renderThemes(summary);

  const urgent = await getJson(`/api/insights/urgent?limit=20`);
  document.getElementById("urgent").innerHTML = renderUrgent(urgent);
}

async function runWorkflow() {
  const token = document.getElementById("adminToken").value || "";
  const el = document.getElementById("adminStatus");
  el.textContent = "Triggering…";

  try {
    const r = await getJson(`/api/admin/run-workflow?batch=25&theme_days=14`, {
      method: "POST",
      headers: { "x-admin-token": token }
    });
    el.textContent = `Started: ${r.workflow_instance_id}`;
  } catch (e) {
    el.textContent = `Error: ${e.message}`;
  }
}

document.getElementById("refresh").addEventListener("click", () => refresh());
document.getElementById("runWorkflow").addEventListener("click", () => runWorkflow());

refresh().catch((e) => {
  document.getElementById("summary").textContent = `Error: ${e.message}`;
});