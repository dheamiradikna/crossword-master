from sqlalchemy.orm import Session
from . import models, schemas
import hashlib

def get_user_by_username(db: Session, username: str):
    return db.query(models.User).filter(models.User.username == username).first()

def create_user(db: Session, user: schemas.UserCreate):
    # Weak hash for demo purposes, use passlib/bcrypt for production
    hashed_password = hashlib.sha256(user.password.encode()).hexdigest()
    db_user = models.User(username=user.username, password_hash=hashed_password)
    db.add(db_user)
    db.commit()
    db.refresh(db_user)
    return db_user

def get_puzzle(db: Session, puzzle_id: int):
    return db.query(models.Puzzle).filter(models.Puzzle.id == puzzle_id).first()

def get_puzzles(db: Session, skip: int = 0, limit: int = 100):
    return db.query(models.Puzzle).offset(skip).limit(limit).all()

def create_puzzle(db: Session, puzzle: schemas.PuzzleCreate):
    db_puzzle = models.Puzzle(
        title=puzzle.title, 
        created_at=puzzle.created_at,
        difficulty=puzzle.difficulty,
        author_id=puzzle.author_id
    )
    db.add(db_puzzle)
    db.commit()
    db.refresh(db_puzzle)
    
    for word_data in puzzle.words:
        db_word = models.Word(**word_data.dict(), puzzle_id=db_puzzle.id)
        db.add(db_word)
        
    db.commit()
    db.refresh(db_puzzle)
    return db_puzzle

def create_score(db: Session, puzzle_id: int, score: schemas.ScoreCreate):
    db_score = models.Score(**score.dict(), puzzle_id=puzzle_id)
    db.add(db_score)
    db.commit()
    db.refresh(db_score)
    return db_score

def get_scores_by_puzzle(db: Session, puzzle_id: int, limit: int = 5):
    return db.query(models.Score).filter(models.Score.puzzle_id == puzzle_id).order_by(models.Score.time_seconds.asc()).limit(limit).all()
