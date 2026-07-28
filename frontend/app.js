/* ==========================================================================
   Crimson-Tide :: Executive Dashboard  —  app.js
   ========================================================================== */

"use strict";

// ── Constants ─────────────────────────────────────────────────────────────
const API_BASE   = "";           // same-origin via FastAPI static mount
const STEP_MS    = 1500;         // ms between animation steps

// ── Vis.js dataset handles ────────────────────────────────────────────────
let visNodes, visEdges, network;

// ── State ─────────────────────────────────────────────────────────────────
let topology    = null;          // raw network data from /api/network
let timeline    = [];            // breach timeline from /api/simulate
let stepIdx     = 0;
let animTimer   = null;
let compromised = new Set();

// ── DOM refs ──────────────────────────────────────────────────────────────
const $dropdown    = document.getElementById("patient-zero");
const $execBtn     = document.getElementById("exec-btn");
const $damageVal   = document.getElementById("damage-value");
const $stepBadge   = document.getElementById("step-badge");
const $nodesBadge  = document.getElementById("nodes-badge");
const $pctBadge    = document.getElementById("pct-badge");
const $logPanel    = document.getElementById("log-panel");
const $spinner     = document.getElementById("spinner");
const $statusDot   = document.getElementById("status-dot");
const $statusText  = document.getElementById("status-text");

// ── Colour palette ────────────────────────────────────────────────────────
const COLOURS = {
    workstation: { bg: "#1d4ed8", border: "#3b82f6", font: "#e2e8f0" },  // blue
    app_server:  { bg: "#065f46", border: "#10b981", font: "#e2e8f0" },  // emerald
    database:    { bg: "#7c3aed", border: "#a78bfa", font: "#e2e8f0" },  // violet
    dc:          { bg: "#b45309", border: "#fbbf24", font: "#e2e8f0" },  // amber (crown jewel)
    compromised: { bg: "#7f1d1d", border: "#ef4444", font: "#fca5a5" },  // red
    patient_zero:{ bg: "#450a0a", border: "#dc2626", font: "#fca5a5" },  // deep red
};

function buildVisNode(n) {
    const c = COLOURS[n.group] || COLOURS.workstation;
    return {
        id:    n.id,
        label: n.label,
        group: n.group,
        shape: shapeFor(n.group),
        color: { background: c.bg, border: c.border, highlight: { background: c.bg, border: "#f8fafc" } },
        font:  { color: c.font, size: 13, face: "Inter, sans-serif" },
        borderWidth: 2,
        shadow:      { enabled: true, color: c.border + "55", size: 12 },
        title: `<b>${n.id}</b><br>Value: $${n.financial_value.toLocaleString()}`,
        financial_value: n.financial_value,
    };
}

function shapeFor(group) {
    return { dc: "star", database: "diamond", app_server: "square" }[group] || "ellipse";
}

// ── Initialise graph ──────────────────────────────────────────────────────
async function initDashboard() {
    setStatus("loading", "Fetching topology…");
    try {
        const res = await fetch(`${API_BASE}/api/network`);
        topology  = await res.json();
    } catch (e) {
        setStatus("error", "API unreachable");
        log("ERROR", "Cannot reach /api/network. Is the server running?");
        return;
    }

    // Populate dropdown
    topology.nodes.forEach(n => {
        const opt = document.createElement("option");
        opt.value       = n.id;
        opt.textContent = `${n.id}  (${n.group.replace("_"," ")})`;
        $dropdown.appendChild(opt);
    });

    // Build Vis datasets
    visNodes = new vis.DataSet(topology.nodes.map(buildVisNode));
    visEdges = new vis.DataSet(topology.edges.map((e, i) => ({
        id:     i,
        from:   e.from,
        to:     e.to,
        arrows: "to",
        color:  { color: "#334155", highlight: "#64748b" },
        width:  1.5,
        smooth: { type: "curvedCW", roundness: 0.2 },
    })));

    const container = document.getElementById("network-canvas");
    network = new vis.Network(container, { nodes: visNodes, edges: visEdges }, visOptions());
    network.on("click", params => {
        if (params.nodes.length) {
            const n = topology.nodes.find(x => x.id === params.nodes[0]);
            if (n) $dropdown.value = n.id;
        }
    });

    setStatus("idle", "Ready — select Patient Zero");
    log("INFO", `Topology loaded: ${topology.nodes.length} nodes, ${topology.edges.length} edges.`);
}

function visOptions() {
    return {
        physics: {
            enabled:  true,
            solver:   "forceAtlas2Based",
            forceAtlas2Based: { gravitationalConstant: -50, centralGravity: 0.01, springLength: 130 },
            stabilization: { iterations: 200, fit: true },
        },
        interaction: { hover: true, tooltipDelay: 150, zoomView: true, dragView: true },
        edges:    { smooth: { enabled: true } },
        layout:   { improvedLayout: true },
    };
}

// ── Simulation ────────────────────────────────────────────────────────────
async function executeSimulation() {
    const startNode = $dropdown.value;
    if (!startNode) { log("WARN", "Select a Patient Zero first."); return; }

    clearAnimation();
    resetVisuals();
    compromised.clear();
    timeline = [];
    stepIdx  = 0;

    $execBtn.disabled = true;
    $execBtn.textContent = "Simulating…";
    setStatus("running", "Running BFS breach simulation…");
    showSpinner(true);

    try {
        const res = await fetch(`${API_BASE}/api/simulate`, {
            method:  "POST",
            headers: { "Content-Type": "application/json" },
            body:    JSON.stringify({ start_node_id: startNode }),
        });
        const data = await res.json();
        timeline   = data.timeline;
    } catch (e) {
        log("ERROR", "Simulation request failed.");
        setStatus("error", "Simulation failed");
        $execBtn.disabled = false;
        $execBtn.textContent = "⚡ Execute Simulation";
        showSpinner(false);
        return;
    }

    showSpinner(false);
    log("BREACH", `Patient Zero: ${startNode}  |  ${timeline.length} propagation steps detected`);
    setStatus("breach", "BREACH IN PROGRESS");
    startAnimation();
}

// ── Animation loop ────────────────────────────────────────────────────────
function startAnimation() {
    animTimer = setInterval(animateStep, STEP_MS);
    animateStep();   // fire first step immediately
}

function animateStep() {
    if (stepIdx >= timeline.length) {
        clearAnimation();
        setStatus("done", "Simulation complete — full domain compromised");
        $execBtn.disabled = false;
        $execBtn.textContent = "⚡ Execute Simulation";
        log("CRITICAL", "Simulation complete. All reachable nodes encrypted.");
        return;
    }

    const step = timeline[stepIdx];
    stepIdx++;

    // ── Update nodes to red ──────────────────────────────────────────────
    const isFirst = step.step === 0;
    const c = isFirst ? COLOURS.patient_zero : COLOURS.compromised;

    step.newly_compromised.forEach(nid => {
        compromised.add(nid);
        visNodes.update({
            id:    nid,
            color: {
                background: c.bg,
                border:     c.border,
                highlight:  { background: c.bg, border: "#ffffff" },
            },
            font:        { color: c.font, size: 13, face: "Inter, sans-serif" },
            borderWidth: isFirst ? 4 : 3,
            shadow:      { enabled: true, color: "#ef444488", size: 20 },
            size:        isFirst ? 35 : 28,
        });
    });

    // ── Thicken edges emanating from compromised nodes ───────────────────
    visEdges.get().forEach(edge => {
        if (compromised.has(edge.from) && compromised.has(edge.to)) {
            visEdges.update({
                id:    edge.id,
                color: { color: "#ef4444", highlight: "#fca5a5" },
                width: 4,
                dashes: false,
            });
        } else if (compromised.has(edge.from)) {
            visEdges.update({
                id:    edge.id,
                color: { color: "#f97316", highlight: "#fdba74" },
                width: 2.5,
            });
        }
    });

    // ── Update HUD ───────────────────────────────────────────────────────
    animateCounter($damageVal, step.cumulative_loss);
    $stepBadge.textContent  = `Step ${step.step + 1} / ${timeline.length}`;
    $nodesBadge.textContent = `${step.total_nodes_hit} / ${topology.nodes.length} nodes`;
    $pctBadge.textContent   = `${((step.total_nodes_hit / topology.nodes.length) * 100).toFixed(0)}% network compromised`;

    // ── Log entry ────────────────────────────────────────────────────────
    const nodeList = step.node_details.map(n => `<span class="text-red-400 font-semibold">${n.id}</span> <span class="text-slate-400">(${n.group})</span>`).join(", ");
    const lossFormatted = "$" + step.node_details.reduce((s, n) => s + n.financial_value, 0).toLocaleString();
    log("STEP", `T+${step.step}: ${nodeList}  — Loss this step: <span class="text-amber-400">${lossFormatted}</span>`);
}

// ── Animated counter ──────────────────────────────────────────────────────
function animateCounter(el, target) {
    const current = parseFloat(el.dataset.current || 0);
    const delta   = (target - current) / 30;
    let   val     = current;
    const tick    = setInterval(() => {
        val += delta;
        if (val >= target) { val = target; clearInterval(tick); }
        el.textContent = "$" + Math.round(val).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
        el.dataset.current = val;
    }, STEP_MS / 30);
}

// ── Helpers ───────────────────────────────────────────────────────────────
function clearAnimation() {
    if (animTimer) { clearInterval(animTimer); animTimer = null; }
}

function resetVisuals() {
    if (!visNodes) return;
    topology.nodes.forEach(n => visNodes.update(buildVisNode(n)));
    visEdges.get().forEach(e => visEdges.update({
        id: e.id, color: { color: "#334155" }, width: 1.5,
    }));
    $damageVal.textContent  = "$0.00";
    $damageVal.dataset.current = 0;
    $stepBadge.textContent  = "—";
    $nodesBadge.textContent = "—";
    $pctBadge.textContent   = "—";
    $logPanel.innerHTML     = "";
}

function log(level, html) {
    const ts    = new Date().toLocaleTimeString();
    const badge = levelBadge(level);
    const row   = document.createElement("div");
    row.className = "flex gap-2 items-start text-xs leading-relaxed border-b border-slate-800 pb-1";
    row.innerHTML = `<span class="text-slate-500 shrink-0">${ts}</span>${badge}<span>${html}</span>`;
    $logPanel.prepend(row);
}

function levelBadge(level) {
    const map = {
        INFO:     "bg-blue-900 text-blue-300",
        WARN:     "bg-yellow-900 text-yellow-300",
        BREACH:   "bg-orange-900 text-orange-300",
        STEP:     "bg-red-900 text-red-300",
        CRITICAL: "bg-red-700 text-white",
        ERROR:    "bg-slate-700 text-slate-300",
    };
    return `<span class="shrink-0 px-1.5 py-0.5 rounded text-[10px] font-bold uppercase ${map[level] || map.INFO}">${level}</span>`;
}

function setStatus(state, text) {
    const map = { idle: "#22c55e", loading: "#f59e0b", running: "#f97316", breach: "#ef4444", done: "#a855f7", error: "#64748b" };
    $statusDot.style.backgroundColor = map[state] || "#64748b";
    $statusText.textContent = text;
}

function showSpinner(show) {
    $spinner.style.display = show ? "block" : "none";
}

// ── Boot ──────────────────────────────────────────────────────────────────
document.getElementById("exec-btn").addEventListener("click", executeSimulation);
document.getElementById("reset-btn").addEventListener("click", () => {
    clearAnimation();
    resetVisuals();
    compromised.clear();
    setStatus("idle", "Ready — select Patient Zero");
    log("INFO", "Simulation reset.");
});

initDashboard();
