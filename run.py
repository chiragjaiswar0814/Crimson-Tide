"""
Crimson-Tide :: Launcher
Run: python run.py
"""
import sys, os

# Make sure the backend package is importable
sys.path.insert(0, os.path.join(os.path.dirname(__file__), "backend"))

if __name__ == "__main__":
    import uvicorn
    print("")
    print("  *** CRIMSON-TIDE  |  Blast Radius Simulator ***")
    print("  Red Team Intelligence Platform")
    print("  -------------------------------------------------")
    print("  Dashboard  ->  http://localhost:8000")
    print("  API Docs   ->  http://localhost:8000/docs")
    print("")

    uvicorn.run(
        "backend.main:app",
        host="127.0.0.1",
        port=8000,
        reload=False,
        log_level="info",
    )
