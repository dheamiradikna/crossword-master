from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from typing import List

from backend import crud, models, schemas
from backend.database import get_db

router = APIRouter(
    prefix="/puzzles",
    tags=["puzzles"],
)

@router.post("/", response_model=schemas.Puzzle)
def create_puzzle(puzzle: schemas.PuzzleCreate, db: Session = Depends(get_db)):
    return crud.create_puzzle(db=db, puzzle=puzzle)

@router.get("/", response_model=List[schemas.Puzzle])
def read_puzzles(skip: int = 0, limit: int = 100, db: Session = Depends(get_db)):
    puzzles = crud.get_puzzles(db, skip=skip, limit=limit)
    return puzzles

@router.get("/{puzzle_id}", response_model=schemas.Puzzle)
def read_puzzle(puzzle_id: int, db: Session = Depends(get_db)):
    db_puzzle = crud.get_puzzle(db, puzzle_id=puzzle_id)
    if db_puzzle is None:
        raise HTTPException(status_code=404, detail="Puzzle not found")
    return db_puzzle

@router.post("/{puzzle_id}/scores", response_model=schemas.Score)
def submit_score(puzzle_id: int, score: schemas.ScoreCreate, db: Session = Depends(get_db)):
    db_puzzle = crud.get_puzzle(db, puzzle_id=puzzle_id)
    if db_puzzle is None:
        raise HTTPException(status_code=404, detail="Puzzle not found")
    return crud.create_score(db=db, puzzle_id=puzzle_id, score=score)

@router.get("/{puzzle_id}/scores", response_model=List[schemas.Score])
def read_scores(puzzle_id: int, limit: int = 5, db: Session = Depends(get_db)):
    return crud.get_scores_by_puzzle(db, puzzle_id=puzzle_id, limit=limit)
