"""
Crimson-Tide :: FastAPI Backend
Exposes the BlastRadiusEngine over a minimal REST API.
"""

from __future__ import annotations
import sys, os
sys.path.insert(0, os.path.dirname(__file__))

from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from fastapi.responses import FileResponse
from pydantic import BaseModel

from simulator import BlastRadiusEngine

app = FastAPI(title="Crimson-Tide API", version="1.0.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)

engine = BlastRadiusEngine()

# Serve the frontend SPA
frontend_dir = os.path.join(os.path.dirname(__file__), "..", "frontend")
app.mount("/static", StaticFiles(directory=frontend_dir), name="static")

@app.get("/")
async def root():
    return FileResponse(os.path.join(frontend_dir, "index.html"))


# ── API routes ─────────────────────────────────────────────────────────────

@app.get("/api/network")
async def get_network():
    """Return the full network graph for initial rendering."""
    return engine.generate_topology()


class SimulateRequest(BaseModel):
    start_node_id: str


@app.post("/api/simulate")
async def simulate(req: SimulateRequest):
    """Run BFS breach simulation from a given Patient Zero node."""
    try:
        timeline = engine.simulate_breach(req.start_node_id)
        return {"start_node": req.start_node_id, "timeline": timeline}
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc))
