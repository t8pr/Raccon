from fastapi import APIRouter, Depends, UploadFile, File, BackgroundTasks, Request, HTTPException, Response
from services.event_service import EventService
from core.leaderboard_broadcast import broadcast_latest_leaderboard
from models.user import User
from api.auth.dependencies import get_current_user
from api.events.schemas import EventBase, EventDetailResponse, EventTagConfigView, EventUpdateRequest, EventCreateRequest, EventResponse, EventSetupRequest, MyEventResponse, EventRebuildRequest, EventGenerateRequest, EventAiFeedbackRequest
import uuid
from typing import List
from services.storage_service import StorageService
from contextlib import closing
import json
from fastapi.responses import StreamingResponse
from fastapi.encoders import jsonable_encoder
from sqlmodel import Session
from sqlalchemy.exc import SQLAlchemyError
from core.database import engine
from core.logger import logger
from core.security import create_feedback_token
from services.ai_service import stream_draft


router = APIRouter(prefix="/events", tags=["Events"])

@router.get("/{event_id}", response_model=EventDetailResponse)
def get_event_details(
    event_id: uuid.UUID,
    service: EventService = Depends(),
    current_user: User = Depends(get_current_user)
):
    return service.get_event_details(current_user, event_id)

@router.put("/{event_id}/setup")
def setup_event_journey(
    event_id: uuid.UUID,
    request: EventSetupRequest,
    service: EventService = Depends(),
    current_user: User = Depends(get_current_user)
):
    service.setup_event_journey(current_user, event_id, request)
    return {"status": "success", "message": "Tag setup saved successfully."}

@router.put("/{event_id}/edit")
def edit_event(
    event_id: uuid.UUID,
    request: EventSetupRequest,
    service: EventService = Depends(),
    current_user: User = Depends(get_current_user)
):
    return service.edit_event(current_user, event_id, request)

@router.patch("/{event_id}", response_model=EventResponse)
def update_event(
    event_id: uuid.UUID,
    request: EventUpdateRequest,
    service: EventService = Depends(),
    current_user: User = Depends(get_current_user)
):
    return service.update_event(current_user, event_id, request.model_dump())

@router.post("/{event_id}/reset")
def reset_event(
    event_id: uuid.UUID,
    request: Request,
    background_tasks: BackgroundTasks,
    service: EventService = Depends(),
    current_user: User = Depends(get_current_user)
):
    result = service.reset_event(current_user, event_id)
    
    background_tasks.add_task(
        broadcast_latest_leaderboard,
        request.app.state.redis,
        event_id,
    )

    return result

@router.post("/{event_id}/rebuild")
def rebuild_event(
    event_id: uuid.UUID,
    body: EventRebuildRequest,
    request: Request,
    background_tasks: BackgroundTasks,
    service: EventService = Depends(),
    current_user: User = Depends(get_current_user),
):
    result = service.rebuild_event(current_user, event_id, body.code)

    background_tasks.add_task(
        broadcast_latest_leaderboard,
        request.app.state.redis,
        event_id,
    )

    return result

@router.get("", response_model=List[MyEventResponse])
def list_my_events(
    service: EventService = Depends(),
    current_user: User = Depends(get_current_user)
):
    return service.list_my_events(current_user)

@router.post("/upload-image")
def upload_hint_image(
    file: UploadFile = File(...),
    service: StorageService = Depends(),
    current_user: User = Depends(get_current_user)
):
    image_url = service.upload_image(file)
    return {"status": "success", "url": image_url}

@router.post("/{event_id}/generate-content")
def generate_content(
    event_id: uuid.UUID,
    request: EventGenerateRequest,
    service: EventService = Depends(),
    current_user: User = Depends(get_current_user),
):
    # validate ownership before streaming
    prepared = service.prepare_generation(request, current_user, event_id)
    slots = sorted(prepared["slots"])

    def events():
        try:
            yield sse("started", {"total": len(slots)})

            with closing(stream_draft(request, prepared["pack_mode"], slots)) as stream:
                for kind, value in stream:
                    if kind == "tag_generated":
                        yield sse("tag_generated", {"slot": value})
                    elif kind == "draft":
                        draft, trace_id = value
                        with Session(engine) as session:
                            updated_event = EventService(session).finish_generation(
                                request, prepared, draft
                            )
                            saved_event = EventDetailResponse.model_validate(updated_event)
                            feedback_token = create_feedback_token({
                            "sub": str(prepared["user_id"]),
                            "event_id": str(event_id),
                            "trace_id": trace_id,
                                 })

                        yield sse("completed", {
                            "event": saved_event,
                            "feedback_token": feedback_token,
                        })
                        return

            raise ValueError("Generation ended without a draft.")

        except (HTTPException, SQLAlchemyError, ValueError) as error:
            logger.warning("AI generation stream failed (%s).", type(error).__name__)
            yield sse("error", {"code": "generation_failed"})

    return StreamingResponse(
        events(),
        media_type="text/event-stream",
        headers={"Cache-Control": "no-cache", "X-Accel-Buffering": "no"},
    )

def sse(name, payload):
    data = json.dumps(jsonable_encoder(payload), ensure_ascii=False)
    return f"event: {name}\ndata: {data}\n\n"

@router.post("/{event_id}/ai-feedback")
def submit_ai_feedback(
    event_id: uuid.UUID,
    request: EventAiFeedbackRequest,
    service: EventService = Depends(),
    current_user: User = Depends(get_current_user),
):
    service.record_ai_feedback(event_id, current_user, request)
    return Response(status_code=204)