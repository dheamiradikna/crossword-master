from pydantic import BaseModel
from typing import List, Optional

class WordBase(BaseModel):
    word: str
    clue: str
    row: int
    col: int
    is_across: bool

class WordCreate(WordBase):
    pass

class Word(WordBase):
    id: int
    puzzle_id: int

    class Config:
        orm_mode = True
        from_attributes = True

class ScoreBase(BaseModel):
    player_name: str
    time_seconds: int

class ScoreCreate(ScoreBase):
    pass

class Score(ScoreBase):
    id: int
    puzzle_id: int

    class Config:
        orm_mode = True
        from_attributes = True

class PuzzleBase(BaseModel):
    title: str
    difficulty: str = "Medium"

class PuzzleCreate(PuzzleBase):
    created_at: str
    author_id: Optional[int] = None
    words: List[WordCreate]

class Puzzle(PuzzleBase):
    id: int
    created_at: str
    author_id: Optional[int] = None
    words: List[Word] = []
    scores: List[Score] = []

    class Config:
        orm_mode = True
        from_attributes = True

class UserBase(BaseModel):
    username: str

class UserCreate(UserBase):
    password: str

class User(UserBase):
    id: int
    puzzles: List[Puzzle] = []

    class Config:
        orm_mode = True
        from_attributes = True

class Token(BaseModel):
    access_token: str
    token_type: str
