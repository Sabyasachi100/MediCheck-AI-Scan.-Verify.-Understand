import json
from typing import List, Optional
from fastapi import APIRouter, Depends, HTTPException, Header, status
from sqlalchemy.orm import Session
from sqlalchemy import desc
from app.core.database import get_db
from app.core.config import settings
from app.models import ChatSession, ChatMessage, User
from app.schemas import ChatSessionOut, ChatMessageOut, ChatMessageRequest
from app.api.deps import get_current_user_optional
from app.ai.assistant.rag_service import RAGAssistantService

router = APIRouter(prefix="/assistant", tags=["AI Assistant"])


@router.post("/chat")
def chat_message(
    req: ChatMessageRequest,
    x_gemini_key: Optional[str] = Header(None),
    current_user: Optional[User] = Depends(get_current_user_optional),
    db: Session = Depends(get_db)
):
    user_id = current_user.id if current_user else None
    active_api_key = None
    if isinstance(x_gemini_key, str) and x_gemini_key.strip():
        active_api_key = x_gemini_key.strip()
    elif settings.GEMINI_API_KEY and isinstance(settings.GEMINI_API_KEY, str):
        active_api_key = settings.GEMINI_API_KEY.strip()

    # Retrieve or create session
    if req.session_id:
        session = db.query(ChatSession).filter(ChatSession.id == req.session_id).first()
        if not session:
            raise HTTPException(status_code=404, detail="Chat session not found.")
    else:
        # Create new session
        title = req.content[:35] + ("..." if len(req.content) > 35 else "")
        session = ChatSession(
            user_id=user_id,
            scan_id=req.scan_id,
            title=title
        )
        db.add(session)
        db.flush()

    # Save user message
    user_msg = ChatMessage(
        session_id=session.id,
        role="user",
        content=req.content
    )
    db.add(user_msg)
    db.flush()

    # Execute RAG pipeline
    rag_result = RAGAssistantService.answer_query(
        db=db,
        user_message=req.content,
        scan_id=req.scan_id or session.scan_id,
        custom_api_key=active_api_key
    )

    # Save assistant message
    asst_msg = ChatMessage(
        session_id=session.id,
        role="assistant",
        content=rag_result["response"],
        sources_json=json.dumps(rag_result.get("sources", []))
    )
    db.add(asst_msg)
    db.commit()

    return {
        "session_id": session.id,
        "message_id": asst_msg.id,
        "role": "assistant",
        "content": rag_result["response"],
        "sources": rag_result.get("sources", []),
        "provider": rag_result.get("provider", "local")
    }


@router.get("/sessions", response_model=List[ChatSessionOut])
def get_sessions(
    current_user: Optional[User] = Depends(get_current_user_optional),
    db: Session = Depends(get_db)
):
    query = db.query(ChatSession)
    if current_user:
        query = query.filter((ChatSession.user_id == current_user.id) | (ChatSession.user_id == None))
    return query.order_by(desc(ChatSession.updated_at)).limit(20).all()


@router.get("/sessions/{session_id}", response_model=ChatSessionOut)
def get_session(session_id: int, db: Session = Depends(get_db)):
    session = db.query(ChatSession).filter(ChatSession.id == session_id).first()
    if not session:
        raise HTTPException(status_code=404, detail="Session not found.")
    return session


@router.delete("/sessions/{session_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_session(session_id: int, db: Session = Depends(get_db)):
    session = db.query(ChatSession).filter(ChatSession.id == session_id).first()
    if not session:
        raise HTTPException(status_code=404, detail="Session not found.")
    db.delete(session)
    db.commit()
    return None
