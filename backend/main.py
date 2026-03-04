from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from backend import models
from backend.database import engine
from backend.routers import puzzles, auth

models.Base.metadata.create_all(bind=engine)

app = FastAPI(title="TTS (Crossword) API")

# Configure CORS
origins = [
    "http://127.0.0.1",
    "http://127.0.0.1:5173", # Vite default
    "http://127.0.0.1:8000",
    "http://127.0.0.1:8080",
    "*" # allowing all since CDN might run on different or no port
]

app.add_middleware(
    CORSMiddleware,
    allow_origins=origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(puzzles.router)
app.include_router(auth.router)

@app.get("/")
def read_root():
    return {"message": "Welcome to the TTS (Crossword) API"}
