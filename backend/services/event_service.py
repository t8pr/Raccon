from sqlmodel import Session, delete
from fastapi import Depends, HTTPException, status
from core.database import get_session
from api.events.schemas import EventGenerateRequest, GeneratedTag, MyEventResponse, GeneratedDraft
from repositories.pack_repo import PackRepository
from repositories.event_repo import EventRepository
from repositories.tag_repo import TagRepository
from repositories.event_tag_repo import EventTagRepository
from repositories.user_repo import UserRepository
from models import User, Event, EventTag, Pack
import uuid
from typing import List
from core.config import settings
from models.journey_progress import JourneyProgress
from repositories.journey_progress_repo import JourneyProgressRepository
from services.storage_service import StorageService
from datetime import datetime, time, timedelta, timezone
from math import ceil
from zoneinfo import ZoneInfo
from repositories.rebuild_code_repo import RebuildCodeRepository
import jwt
import mlflow
from mlflow.entities import AssessmentSource, AssessmentSourceType
from api.events.schemas import EventAiFeedbackRequest
from core.logger import logger
from core.security import ALGORITHM, SECRET_KEY


class EventService:
    def __init__(self, session: Session = Depends(get_session)):
        self.session = session
        self.users = UserRepository(session)
        self.events = EventRepository(session)
        self.packs = PackRepository(session)
        self.tags = TagRepository(session)
        self.event_tags = EventTagRepository(session)
        self.journey_progress_repo = JourneyProgressRepository(session)
        self.storage_service = StorageService()
        self.rebuild_code_repo = RebuildCodeRepository(session)

    def get_event_details(self, user: User, event_id: uuid.UUID) -> dict:
        event = self.events.get_event(event_id)
        if not event:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND, detail="Event not found."
            )

        pack = self.packs.get_pack(event.pack_id)
        if not pack or pack.owner_id != user.id:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="You do not own this pack.",
            )

        physical_tags = self.tags.get_by_pack_id(pack.id)

        event_tags = self.event_tags.get_all_by_event_id(event.id)

        config_map = {et.tag_id: et for et in event_tags}

        tags_view = []
        for tag in physical_tags:
            config = config_map.get(tag.id)
            tags_view.append(
                {
                    "sequence_num": tag.sequence_num,
                    "tag_id": tag.id,
                    "tag_type": config.tag_type if config else None,
                    "content": config.content if config else None,
                    "is_configured": bool(config),
                }
            )

        return {
            "id": event.id,
            "pack_id": event.pack_id,
            "title": event.title,
            "mode": pack.mode,
            "status": event.status,
            "tags": tags_view,
            "edit_count": event.edit_count,
            "edits_remaining": settings.MAX_EDIT_LIMIT - event.edit_count,
            "max_edits": settings.MAX_EDIT_LIMIT,
        }

    def configure_tag(self, pack: Pack, event: Event, request, storage_service: StorageService) -> None:
        has_trap = any(tag.tag_type == "trap" for tag in request.tags_config)
        if has_trap and pack.mode != "open":
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Only packs in 'open' mode can have trap tags configured.",
            )

        for tag_data in request.tags_config:
            existing_tag = self.event_tags.get_exisiting_event_tag(
                event.id, tag_data.tag_id
            )

            new_image = tag_data.content.image if tag_data.tag_type == "clue" and hasattr(tag_data.content, 'image') else None
            
            if existing_tag:
                old_content = existing_tag.content or {}
                old_image = old_content.get("image")
                
                if old_image and old_image != new_image:
                    storage_service.delete_image(old_image)
                    
                if new_image and "temp/" in new_image:
                    new_image = storage_service.promote_image(new_image)
                    tag_data.content.image = new_image

                existing_tag.tag_type = tag_data.tag_type
                existing_tag.content = tag_data.content.model_dump(exclude_none=True)
                self.event_tags.add_event_tag(existing_tag)
            else:
                if new_image and "temp/" in new_image:
                    new_image = storage_service.promote_image(new_image)
                    tag_data.content.image = new_image

                new_event_tag = EventTag(
                    event_id=event.id,
                    tag_id=tag_data.tag_id,
                    tag_type=tag_data.tag_type,
                    content=tag_data.content.model_dump(exclude_none=True),
                )
                self.event_tags.add_event_tag(new_event_tag)

    def validate_event_ownership(
        self, user: User, event_id: uuid.UUID, request
    ) -> tuple:
        event = self.events.lock_event(event_id)
        if not event:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND, detail="Event not found."
            )

        pack = self.packs.get_pack(event.pack_id)
        if not pack or pack.owner_id != user.id:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="You do not own this pack.",
            )

        valid_tags = self.tags.get_by_pack_id(pack.id)
        valid_tag_ids = {tag.id for tag in valid_tags}

        for tag_data in request.tags_config:
            if tag_data.tag_id not in valid_tag_ids:
                raise HTTPException(
                    status_code=status.HTTP_400_BAD_REQUEST,
                    detail=f"Tag ID {tag_data.tag_id} does not belong to this pack.",
                )
        return event, pack

    def setup_event_journey(self, user: User, event_id: uuid.UUID, request) -> None:
        event, pack = self.validate_event_ownership(user, event_id, request)
        if event.status != "draft":
            raise HTTPException(
                status.HTTP_400_BAD_REQUEST,
                "You can't setup a saved/live event, use the edit option.",
            )
        
        self.configure_tag(pack, event, request, self.storage_service)
        self.session.commit()

    def edit_event(self, user: User, event_id: uuid.UUID, request) -> dict:
        event, pack = self.validate_event_ownership(user, event_id, request)
        
        if event.status != "paused":
            raise HTTPException(
                status.HTTP_400_BAD_REQUEST, "Edits are allowed in paused events only."
            )

        if (pack.mode == "open" and self.journey_progress_repo.has_participants(event.id)):
            raise HTTPException(
                status_code=409,
                detail="Reseting open hunt event is required.",
            )
            
        if event.edit_count >= settings.MAX_EDIT_LIMIT:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="You have reached the maximum edit limit.",
            )
            
        self.configure_tag(pack, event, request, self.storage_service)
        event.edit_count += 1
        self.events.add_event(event)
        self.session.commit()
        
        return {
            "edit_count": event.edit_count,
            "edits_remaining": settings.MAX_EDIT_LIMIT - event.edit_count,
            "max_edits": settings.MAX_EDIT_LIMIT,
        }

    def update_event(self, user: User, event_id: uuid.UUID, request: dict) -> Event:
        event = self.events.lock_event(event_id)
        if not event:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND, detail="Event not found."
            )

        pack = self.packs.get_pack(event.pack_id)
        if not pack or pack.owner_id != user.id:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="You do not own this pack.",
            )

        if request.get("title") is not None:
            event.title = request.get("title")
            
        if request.get("status") is not None:
            if event.status == "draft" and request.get("status") == "paused":
                raise HTTPException(
                    status_code=status.HTTP_400_BAD_REQUEST,
                    detail="You can't pause an event that hasn't started yet."
                )
            event.status = request.get("status")

        self.events.add_event(event)
        self.session.commit()
        self.session.refresh(event)

        return event

    def _reset_event_data(self, event: Event) -> None:
        statement = delete(JourneyProgress).where(JourneyProgress.event_id == event.id)
        self.session.exec(statement)

        event_tags = self.event_tags.get_all_by_event_id(event.id)
        for et in event_tags:
            modified = False
            content = dict(et.content or {})  # create a new dict for sqlmodel to track

            if "claimed_by" in content:
                del content["claimed_by"]
                modified = True

            if et.tag_type == "trap" and content.get("was_choose"):
                content = {"choose": True}
                modified = True

            if modified:
                et.content = content
                self.session.add(et)

    def reset_event(self, user: User, event_id: uuid.UUID) -> dict:
        event = self.events.lock_event(event_id)
        if not event:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND, detail="Event not found."
            )

        pack = self.packs.get_pack(event.pack_id)
        if not pack or pack.owner_id != user.id:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="You do not own this pack.",
            )

        self._reset_event_data(event)

        event.status = "paused"
        self.session.add(event)
        self.session.commit()

        return {
            "status": "success",
            "message": "Event has been perfectly reset to its initial state.",
        }

    def rebuild_event(self, user: User, event_id: uuid.UUID, code: str) -> dict:
        event = self.events.lock_event(event_id)
        if not event:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND, detail="Event not found."
            )

        pack = self.packs.get_pack(event.pack_id)
        if not pack or pack.owner_id != user.id:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="You do not own this pack.",
            )

        if event.status == "draft":
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Event is already in draft status.",
            )

        if event.status == "live":
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Pause the event before rebuilding it.",
            )

        normalized_code = code.strip().upper()
        rebuild_code = self.rebuild_code_repo.get_by_code_for_update(normalized_code)
        if not rebuild_code or rebuild_code.is_used:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Invalid or already used rebuild code.",
            )

        self._reset_event_data(event)

        event.status = "draft"
        event.edit_count = 0
        self.session.add(event)

        rebuild_code.is_used = True
        rebuild_code.used_by_user_id = user.id
        rebuild_code.used_on_event_id = event.id
        rebuild_code.used_at = datetime.now(timezone.utc)
        self.session.add(rebuild_code)

        self.session.commit()

        return {
            "status": "success",
            "message": "Event has been rebuilt and returned to draft status.",
            "event_status": event.status,
            "edit_count": event.edit_count,
            "edits_remaining": settings.MAX_EDIT_LIMIT - event.edit_count,
            "max_edits": settings.MAX_EDIT_LIMIT,
        }

    
    def list_my_events(self, user: User) -> List[MyEventResponse] | None:
        packs = self.packs.get_by_owner_id(user.id)
        pack_ids = [p.id for p in packs]

        if not pack_ids:
            return []

        events = self.events.get_all_events(pack_ids)
        
        pack_map = {pack.id: pack for pack in packs}

        results = []

        for event in events:
            pack = pack_map[event.pack_id]
            
            results.append(
                MyEventResponse(
                        id = event.id,
                        pack_id = pack.id,
                        mode = pack.mode,
                        tags_count = pack.tags_count,
                        title = event.title,
                        status = event.status,
                        edit_count = event.edit_count
                )
            )
        return results

    def prepare_generation(
        self, request: EventGenerateRequest, user: User, event_id: uuid.UUID,
    ) -> dict:
        user_id = user.id
        is_admin = user.role == "admin"

        event = self.events.get_event(event_id)
        pack = self.packs.get_pack(event.pack_id) if event else None
        if not pack or pack.owner_id != user_id:
            raise HTTPException(status_code=404, detail="Event not found.")

        if event.status != "draft":
            raise HTTPException(status_code=400, detail="Event is not in draft.")

        pack_id, pack_mode = pack.id, pack.mode
        if request.include_traps and pack_mode != "open":
            raise HTTPException(status_code=400, detail="Only open events can have traps.")

        slots = self._generation_slots(pack_id)
        if not slots:
            raise HTTPException(status_code=400, detail="The pack has no tags.")
        if request.hiding_places.keys() - slots.keys():
            raise HTTPException(
                status_code=400,
                detail="Hiding places must refer to tags in this pack.",
            )

        previous_config = self._generation_snapshot(event_id)
        if previous_config.keys() & set(slots.values()) and not request.confirm_overwrite:
            raise HTTPException(
                status_code=409,
                detail={"code": "overwrite_confirmation_required"},
            )

        self.session.rollback()

        if not is_admin:
            now = datetime.now(ZoneInfo("Asia/Riyadh"))
            if not self.users.reserve_ai_attempt(user_id, now.date()):
                self.session.rollback()
                midnight = datetime.combine(
                    now.date() + timedelta(days=1), time.min, tzinfo=now.tzinfo
                )
                raise HTTPException(
                    status_code=429,
                    detail="You have used all 3 AI generation attempts for today.",
                    headers={"Retry-After": str(ceil((midnight - now).total_seconds()))},
                )
            self.session.commit()

        return {
            "event_id": event_id,
            "user_id": user_id,
            "pack_id": pack_id,
            "pack_mode": pack_mode,
            "slots": slots,
            "previous_config": previous_config,
        }

    def finish_generation(
        self, request: EventGenerateRequest, prepared: dict, draft: GeneratedDraft,
    ) -> dict:
        event_id = prepared["event_id"]
        user_id = prepared["user_id"]
        pack_id = prepared["pack_id"]
        pack_mode = prepared["pack_mode"]
        slots = prepared["slots"]

        entries = {tag.slot: tag for tag in draft.tags}
        if len(entries) != len(draft.tags) or entries.keys() != slots.keys():
            raise HTTPException(
                status_code=500,
                detail="The generated draft must cover each tag once.",
            )

        if not request.include_traps and any(tag.tag_type == "trap" for tag in draft.tags):
            raise HTTPException(
                status_code=500,
                detail="The generated draft contains traps when traps are disabled.",
            )

        event = self.events.lock_event(event_id)
        pack = self.packs.lock_pack(pack_id) if event else None
        user = self.users.get_by_id(user_id)
        if not pack or pack.owner_id != user_id or not user:
            raise HTTPException(status_code=404, detail="Event not found.")

        if (
            event.status != "draft"
            or event.pack_id != pack_id
            or pack.mode != pack_mode
            or self._generation_slots(pack_id) != slots
            or self._generation_snapshot(event_id) != prepared["previous_config"]
        ):
            raise HTTPException(status_code=400, detail="The draft changed during generation.")

        self._save_generated_tags(event_id, slots, entries)
        return self.get_event_details(user, event_id)

    def _save_generated_tags(
        self, event_id: uuid.UUID, slots: dict[int, uuid.UUID], entries: dict[int, GeneratedTag],
    ) -> None:
        old_images = set()
        for slot, tag_id in slots.items():
            entry = entries[slot]
            content = {}
            if entry.hint is not None:
                content["hint"] = entry.hint
            if entry.trap == "boom":
                content["boom"] = 1
            elif entry.trap == "freeze":
                content["freeze"] = entry.freeze_seconds
            elif entry.trap == "choose":
                content["choose"] = True

            event_tag = self.event_tags.get_exisiting_event_tag(event_id, tag_id)
            if event_tag is None:
                event_tag = EventTag(event_id=event_id, tag_id=tag_id)
            old_image = (event_tag.content or {}).get("image")
            if old_image:
                old_images.add(old_image)
            event_tag.tag_type = entry.tag_type
            event_tag.content = content
            self.event_tags.add_event_tag(event_tag)
        self.session.commit()
        for image in old_images:
            self.storage_service.delete_image(image)

    def _generation_slots(self, pack_id: uuid.UUID) -> dict[int, uuid.UUID]:
        return {tag.sequence_num: tag.id for tag in self.tags.get_by_pack_id(pack_id)}

    def _generation_snapshot(self, event_id: uuid.UUID) -> dict:
        return {
            tag.tag_id: (tag.tag_type, tag.content)
            for tag in self.event_tags.get_all_by_event_id(event_id)
        }

    def record_ai_feedback(self, event_id: uuid.UUID, user: User, request: EventAiFeedbackRequest,) -> None:
        user_id = user.id

        try:
            claims = jwt.decode(request.feedback_token, SECRET_KEY, algorithms=[ALGORITHM])
            
        except jwt.PyJWTError as error:
            raise HTTPException(status_code=400,detail="Invalid or expired feedback token.",)

        trace_id = claims.get("trace_id")
        if (
            claims.get("purpose") != "feedback"
            or claims.get("sub") != str(user_id)
            or claims.get("event_id") != str(event_id)
            or not isinstance(trace_id, str)
            or not trace_id
        ):
            raise HTTPException(status_code=400, detail="Invalid feedback token.")

        event = self.events.get_event(event_id)
        pack = self.packs.get_pack(event.pack_id) if event else None
        if not pack or pack.owner_id != user_id:
            raise HTTPException(status_code=404, detail="Event not found.")
        self.session.rollback()

        try:
            mlflow.log_feedback(
                trace_id=trace_id,
                name="clues_useful",
                value=request.helpful,
                source=AssessmentSource(
                source_type=AssessmentSourceType.HUMAN,
                ),
            )
        except mlflow.exceptions.MlflowException as error:
            logger.warning("AI feedback submission failed (%s).", type(error).__name__)
            raise HTTPException(
                status_code=503,
                detail="Could not record feedback. Please try again.",
            ) from error
