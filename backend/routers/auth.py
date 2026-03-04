from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
import hashlib

from backend import crud, schemas
from backend.database import get_db

router = APIRouter(
    prefix="/auth",
    tags=["auth"],
)

@router.post("/register", response_model=schemas.User)
def register_user(user: schemas.UserCreate, db: Session = Depends(get_db)):
    db_user = crud.get_user_by_username(db, username=user.username)
    if db_user:
        raise HTTPException(status_code=400, detail="Username already registered")
    return crud.create_user(db=db, user=user)

@router.post("/login", response_model=schemas.Token)
def login_user(user: schemas.UserCreate, db: Session = Depends(get_db)):
    db_user = crud.get_user_by_username(db, username=user.username)
    if not db_user:
        raise HTTPException(status_code=400, detail="Incorrect username or password")
    
    hashed_password = hashlib.sha256(user.password.encode()).hexdigest()
    if hashed_password != db_user.password_hash:
        raise HTTPException(status_code=400, detail="Incorrect username or password")
        
    # Super simple token generation for demo purposes
    # A real app would use a proper JWT library here
    token = f"{db_user.id}:{hashlib.md5(db_user.username.encode()).hexdigest()}"
    return {"access_token": token, "token_type": "bearer"}
