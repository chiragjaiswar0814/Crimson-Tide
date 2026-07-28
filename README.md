# 🔴 Crimson-Tide
### Lateral Movement & Blast Radius Simulator

![FastAPI](https://img.shields.io/badge/Backend-FastAPI-009688?style=for-the-badge&logo=fastapi&logoColor=white)
![Python](https://img.shields.io/badge/Math-Graph%20Theory%20%2F%20BFS-3776AB?style=for-the-badge&logo=python&logoColor=white)
![Red Team](https://img.shields.io/badge/Discipline-Red%20Team%20Ops-cc0000?style=for-the-badge&logo=target&logoColor=white)
![Vis.js](https://img.shields.io/badge/Rendering-WebGL%20%2F%20Vis.js-F7DF1E?style=for-the-badge&logo=javascript&logoColor=black)

---

## Why I Built This

The hardest part of this job isn't getting Domain Admin. It's the meeting that comes after.

When I hand a Board of Directors a written report that says *"I leveraged a Pass-the-Hash attack to pivot laterally from VLAN 2 into the SQL cluster,"* I watch their eyes glaze over. The technical accuracy of the finding is irrelevant if the business risk doesn't land. Executives responsible for signing off on a $2M remediation budget need to **feel** the threat, not decode it from a table in a PDF.

I built **Crimson-Tide** to close that translation gap.

It takes a documented attack path — the same one I'd write in a technical appendix — and converts it into an **animated contagion map**. When a room full of non-technical stakeholders physically watches a single compromised receptionist workstation spread red across the entire corporate network, and a live ticker counts the blast radius damage climbing from $0 into the millions in real time, I don't have to explain the risk anymore. They see it. The conversation immediately shifts from *"is this really a problem?"* to *"what do we fix first?"*

That's the outcome this tool is designed to produce.

---

## Core Capabilities

### 🧮 Algorithmic Simulation via BFS

The spread engine is built on **Breadth-First Search (BFS)**, the same graph traversal algorithm that mathematically describes how contagion propagates through a connected system. I feed it a network topology — nodes representing hosts, edges representing active sessions, open ports, and trust relationships — and it calculates every reachable host from a given **Patient Zero** in the exact order an attacker (or ransomware payload) would hit them. There's no hand-waving. The propagation order is deterministic and defensible.

```python
# Core BFS spread engine (simplified)
from collections import deque

def simulate_spread(graph: dict, patient_zero: str) -> list[str]:
    visited = set()
    queue = deque([patient_zero])
    propagation_order = []

    while queue:
        node = queue.popleft()
        if node not in visited:
            visited.add(node)
            propagation_order.append(node)
            for neighbor in graph.get(node, []):
                if neighbor not in visited:
                    queue.append(neighbor)

    return propagation_order
```

### 💰 Executive Dashboarding — The Blast Radius Ticker

Every node in the simulation carries an assigned **financial value** — a dollar figure representing the business cost of that asset being compromised. This could be a per-record GDPR penalty, an estimated ransomware recovery cost, or a revenue-per-hour figure for a production server.

As the BFS animation plays out, a **live damage ticker** aggregates those values in real time. By the time the animation completes, the room has watched a number climb from zero to a concrete figure. That number is what gets written into the risk register and used to justify the remediation spend. Translating compromised hosts into dollars is, in my experience, the single most effective way to make an executive prioritize a finding.

### 🌐 Interactive WebGL Network Mapping

The network topology is rendered using **Vis.js** with a physics engine enabled. Nodes are draggable, the graph is zoomable, and the layout self-organizes based on edge relationships. This matters in a C-Suite presentation because it lets me interact with the graph live — I can isolate a subnet, highlight a specific attack path, or drag nodes apart to demonstrate segmentation gaps. A static screenshot cannot do that.

The color encoding is deliberate:
- **Grey** — Uncompromised host
- **Amber** — Currently being traversed (BFS frontier)
- **Red** — Fully compromised, blast radius confirmed

---

## Tech Stack

| Layer | Technology | Role |
|---|---|---|
| **API Framework** | FastAPI | Serves simulation data, handles topology ingestion |
| **Graph Engine** | Pure Python (`collections.deque`) | BFS traversal, propagation ordering, blast radius calculation |
| **Frontend Runtime** | Vanilla JavaScript | Animation loop, ticker logic, UI state management |
| **Styling** | TailwindCSS | Utility-first CSS for the dashboard layout |
| **Network Renderer** | Vis.js (Network module) | WebGL-accelerated, physics-based graph visualization |
| **Data Format** | JSON | Network topology definition (nodes, edges, financial values) |

---

## Quick Start

**Requirements:** Python 3.10+, pip

```bash
# 1. Clone the repository
git clone https://github.com/your-handle/Crimson-Tide.git
cd Crimson-Tide

# 2. Install dependencies
pip install -r requirements.txt

# 3. Launch the application
python run.py
```

The application will be available at `http://localhost:8000`. The frontend simulation dashboard is served directly from the FastAPI app — no separate build step required.

---

## Network Topology Input Format

Crimson-Tide accepts a JSON definition of the target network. Each node carries an `id`, a human-readable `label` (this is what's displayed in the executive briefing — no IP addresses or hostnames that mean nothing to a CFO), an estimated `blast_value` in USD, and a `group` for subnet coloring.

```json
{
  "nodes": [
    { "id": "ws-01", "label": "Receptionist PC", "blast_value": 5000, "group": "endpoint" },
    { "id": "dc-01", "label": "Domain Controller", "blast_value": 850000, "group": "critical_infra" },
    { "id": "sql-01", "label": "Customer Database", "blast_value": 2400000, "group": "data_store" }
  ],
  "edges": [
    { "from": "ws-01", "to": "dc-01", "label": "NTLM Session" },
    { "from": "dc-01", "to": "sql-01", "label": "Service Account Trust" }
  ],
  "patient_zero": "ws-01"
}
```

---

## Intended Use

This tool is built for **authorized red team engagements** and internal security briefings only. Every simulation should map to a documented, scoped engagement. The output is a communication aid — it is not a substitute for the full technical report, but it is the artifact that gets the room's attention before the report is ever opened.

> **Disclaimer:** Crimson-Tide is designed exclusively for use by authorized security professionals operating within the scope of a signed engagement. Unauthorized use against systems you do not own or have explicit written permission to test is illegal. The author assumes no liability for misuse.

---

## Author

Built by a Red Teamer who got tired of watching the most critical findings get deprioritized because a slide deck couldn't convey urgency. If you've sat through that same meeting, you know why this exists.
