from sqlalchemy import Column, Integer, String, Boolean, ForeignKey, Float
from sqlalchemy.orm import relationship
from backend.database import Base

class User(Base):
    __tablename__ = "users"

    id = Column(Integer, primary_key=True, index=True)
    username = Column(String, unique=True, index=True)
    password_hash = Column(String)

    puzzles = relationship("Puzzle", back_populates="author")

class Puzzle(Base):
    __tablename__ = "puzzles"

    id = Column(Integer, primary_key=True, index=True)
    title = Column(String, index=True)
    created_at = Column(String) # Simple date string 
    difficulty = Column(String, default="Medium")
    author_id = Column(Integer, ForeignKey("users.id"), nullable=True)

    author = relationship("User", back_populates="puzzles")
    words = relationship("Word", back_populates="puzzle", cascade="all, delete")
    scores = relationship("Score", back_populates="puzzle", cascade="all, delete")

class Word(Base):
    __tablename__ = "words"

    id = Column(Integer, primary_key=True, index=True)
    puzzle_id = Column(Integer, ForeignKey("puzzles.id"))
    
    word = Column(String, index=True)
    clue = Column(String)
    row = Column(Integer)
    col = Column(Integer)
    is_across = Column(Boolean) # True for across, False for down
    
    puzzle = relationship("Puzzle", back_populates="words")

class Score(Base):
    __tablename__ = "scores"

    id = Column(Integer, primary_key=True, index=True)
    puzzle_id = Column(Integer, ForeignKey("puzzles.id"))
    player_name = Column(String, index=True)
    time_seconds = Column(Integer)

    puzzle = relationship("Puzzle", back_populates="scores")
