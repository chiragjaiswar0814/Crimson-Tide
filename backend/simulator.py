"""
Crimson-Tide :: BlastRadiusEngine
Pure-Python BFS lateral movement simulator.
No external dependencies beyond the standard library.
"""

from __future__ import annotations
from collections import deque
from typing import Any

# ---------------------------------------------------------------------------
# Network topology definition
# ---------------------------------------------------------------------------

NODES: list[dict[str, Any]] = [
    # Workstations  ($5,000 each)
    {"id": "WS-01",  "label": "WS-01\nAccounting",       "group": "workstation", "financial_value": 5000},
    {"id": "WS-02",  "label": "WS-02\nHR",               "group": "workstation", "financial_value": 5000},
    {"id": "WS-03",  "label": "WS-03\nLegal",            "group": "workstation", "financial_value": 5000},
    {"id": "WS-04",  "label": "WS-04\nSales",            "group": "workstation", "financial_value": 5000},
    {"id": "WS-05",  "label": "WS-05\nMarketing",        "group": "workstation", "financial_value": 5000},
    {"id": "WS-06",  "label": "WS-06\nR&D",              "group": "workstation", "financial_value": 5000},
    {"id": "WS-07",  "label": "WS-07\nFinance",          "group": "workstation", "financial_value": 5000},
    {"id": "WS-08",  "label": "WS-08\nExecutive",        "group": "workstation", "financial_value": 5000},
    {"id": "WS-09",  "label": "WS-09\nOperations",       "group": "workstation", "financial_value": 5000},
    {"id": "WS-10",  "label": "WS-10\nIT Support",       "group": "workstation", "financial_value": 5000},
    # App Servers  ($250,000 each)
    {"id": "APP-01", "label": "APP-01\nERP Server",      "group": "app_server",  "financial_value": 250000},
    {"id": "APP-02", "label": "APP-02\nEmail Server",    "group": "app_server",  "financial_value": 250000},
    {"id": "APP-03", "label": "APP-03\nFile Server",     "group": "app_server",  "financial_value": 250000},
    # Database  ($2,500,000)
    {"id": "DB-01",  "label": "DB-01\nCustomer DB",      "group": "database",    "financial_value": 2500000},
    # Domain Controller  ($5,000,000)
    {"id": "DC-01",  "label": "DC-01\nDomain Controller","group": "dc",          "financial_value": 5000000},
]

EDGES: list[dict[str, str]] = [
    # Workstations to App Servers
    {"from": "WS-01",  "to": "APP-02"},
    {"from": "WS-01",  "to": "APP-03"},
    {"from": "WS-02",  "to": "APP-01"},
    {"from": "WS-02",  "to": "APP-03"},
    {"from": "WS-03",  "to": "APP-01"},
    {"from": "WS-04",  "to": "APP-01"},
    {"from": "WS-04",  "to": "APP-02"},
    {"from": "WS-05",  "to": "APP-02"},
    {"from": "WS-06",  "to": "APP-01"},
    {"from": "WS-06",  "to": "APP-03"},
    {"from": "WS-07",  "to": "APP-01"},
    {"from": "WS-07",  "to": "APP-02"},
    {"from": "WS-08",  "to": "APP-01"},
    {"from": "WS-08",  "to": "APP-02"},
    {"from": "WS-08",  "to": "APP-03"},
    {"from": "WS-09",  "to": "APP-03"},
    {"from": "WS-10",  "to": "APP-01"},
    {"from": "WS-10",  "to": "APP-02"},
    {"from": "WS-10",  "to": "APP-03"},
    # Lateral pivots via Pass-the-Hash / credential re-use
    {"from": "WS-01",  "to": "WS-07"},
    {"from": "WS-07",  "to": "WS-08"},
    {"from": "WS-10",  "to": "WS-01"},
    {"from": "WS-10",  "to": "WS-06"},
    {"from": "WS-06",  "to": "WS-03"},
    # App Servers to high-value assets
    {"from": "APP-01", "to": "DB-01"},
    {"from": "APP-03", "to": "DB-01"},
    {"from": "APP-01", "to": "DC-01"},
    {"from": "APP-02", "to": "DC-01"},
    # Database service account escalation
    {"from": "DB-01",  "to": "DC-01"},
    # DC lateral (DCSync / Golden Ticket reinfection paths)
    {"from": "DC-01",  "to": "WS-01"},
    {"from": "DC-01",  "to": "WS-05"},
    {"from": "DC-01",  "to": "APP-03"},
]


class BlastRadiusEngine:
    """Encapsulates network topology and BFS breach simulation."""

    def __init__(self) -> None:
        self._nodes: dict[str, dict[str, Any]] = {n["id"]: n for n in NODES}
        self._adj: dict[str, list[str]] = {nid: [] for nid in self._nodes}
        for edge in EDGES:
            self._adj[edge["from"]].append(edge["to"])

    def generate_topology(self) -> dict[str, Any]:
        return {"nodes": list(self._nodes.values()), "edges": EDGES}

    def simulate_breach(self, start_node_id: str) -> list[dict[str, Any]]:
        if start_node_id not in self._nodes:
            raise ValueError(f"Unknown node: {start_node_id!r}")

        visited: set[str] = {start_node_id}
        queue: deque[str] = deque([start_node_id])
        timeline: list[dict[str, Any]] = []
        cumulative_loss: float = 0.0
        step_index: int = 0

        while queue:
            level_size = len(queue)
            newly_compromised: list[str] = []

            for _ in range(level_size):
                node_id = queue.popleft()
                newly_compromised.append(node_id)
                cumulative_loss += self._nodes[node_id]["financial_value"]
                for neighbour in self._adj.get(node_id, []):
                    if neighbour not in visited:
                        visited.add(neighbour)
                        queue.append(neighbour)

            total_so_far = sum(len(t["newly_compromised"]) for t in timeline) + len(newly_compromised)

            timeline.append({
                "step": step_index,
                "newly_compromised": newly_compromised,
                "cumulative_loss": cumulative_loss,
                "total_nodes_hit": total_so_far,
                "node_details": [
                    {
                        "id": nid,
                        "label": self._nodes[nid]["label"],
                        "group": self._nodes[nid]["group"],
                        "financial_value": self._nodes[nid]["financial_value"],
                    }
                    for nid in newly_compromised
                ],
            })
            step_index += 1

        return timeline
