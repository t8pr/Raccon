import uuid
from pydantic import BaseModel, field_validator, model_validator, Field, StrictBool
from typing import List, Dict, Any, Optional, Literal

class EventCreateRequest(BaseModel):
    pack_id: uuid.UUID
    title: str

class EventResponse(BaseModel):
    id: uuid.UUID
    pack_id: uuid.UUID
    title: str
    status: str

class TagContent(BaseModel):
    hint: Optional[str] = None
    image: Optional[str] = None
    
    boom: Optional[int] = None
    freeze: Optional[int] = None
    choose: Optional[bool] = None
    was_choose: Optional[bool] = None
    
    claimed_by: Optional[str] = None

class TagConfig(BaseModel):
    tag_id: uuid.UUID
    tag_type: Literal["clue", "trap"] = "clue"
    content: TagContent

    @model_validator(mode='after')
    def clean_and_validate_content(self) -> 'TagConfig':
        c = self.content
        
        c.claimed_by = None
        c.was_choose = None
        
        if self.tag_type == "clue":
            c.boom = c.freeze = c.choose = None
            
        elif self.tag_type == "trap":
            c.hint = c.image = None
            
            c.boom = c.boom if c.boom else None
            c.freeze = c.freeze if c.freeze else None
            c.choose = c.choose if c.choose else None
            
            if sum(bool(x) for x in (c.boom, c.freeze, c.choose)) != 1:
                raise ValueError("tag_type 'trap' must have exactly one of 'boom', 'freeze', or 'choose' set.")
            
            if c.freeze and c.freeze > 180:
                raise ValueError("tag_type 'trap' with 'freeze' must have a value between 1 and 180 seconds.")
            
            if c.boom and c.boom != 1:
                raise ValueError("tag_type 'trap' with 'boom' must have a value of 1.")
                
        return self

class EventSetupRequest(BaseModel):
    tags_config: List[TagConfig]

class EventTagConfigView(BaseModel):
    sequence_num: int
    tag_id: uuid.UUID
    tag_type: Optional[str] = None
    content: Optional[TagContent] = None
    is_configured: bool

class EventUpdateRequest(BaseModel):
    title: Optional[str] = None
    status: Optional[Literal["draft", "paused", "live"]] = None

class EventBase(BaseModel):
    id: uuid.UUID
    pack_id: uuid.UUID
    title: str
    status: str

class EventDetailResponse(EventBase):
    mode: str
    tags: List[EventTagConfigView]
    edit_count: int
    edits_remaining: int
    max_edits: int

class MyEventResponse(BaseModel):
    id: uuid.UUID
    pack_id: uuid.UUID
    mode: str
    tags_count: int
    title: str
    status: str
    edit_count: int

class EventRebuildRequest(BaseModel):
    code: str

class EventGenerateRequest(BaseModel):
    theme: str = Field(default="", max_length=500)
    difficulty: Literal["easy", "medium", "hard"]
    expected_players: int = Field(ge=1, le=100, strict=True)
    language: Literal["AR", "EN"]
    include_traps: bool = False
    player_types: list[Literal["family", "kids", "friends", "coworkers"]] = Field(
        default_factory=list, max_length=4
    )
    hiding_places: dict[int, str] = Field(default_factory=dict)
    confirm_overwrite: bool = False

    # if we are using free form text fileds
    @field_validator("theme", mode="before")
    @classmethod
    def trim_brief_text(cls, value):
        return value.strip() if isinstance(value, str) else value

    @field_validator("hiding_places")
    @classmethod
    def validate_hiding_places(cls, places: dict[int, str]) -> dict[int, str]:
        trimmed = {slot: place.strip() for slot, place in places.items()}
        if any(slot < 1 or not 1 <= len(place) <= 255 for slot, place in trimmed.items()):
            raise ValueError("Each hiding place needs a positive slot and 1–255 characters.")
        return trimmed

class GeneratedTag(BaseModel):
    slot: int = Field(ge=1)
    tag_type: Literal["clue", "trap"]
    hint: str | None = None
    trap: Literal["boom", "freeze", "choose"] | None = None
    freeze_seconds: int | None = Field(default=None, ge=1, le=180)

    @model_validator(mode="after")
    def validate_content(self):
        if self.hint is not None:
            self.hint = self.hint.strip()
            if not 1 <= len(self.hint) <= 255:
                raise ValueError("A hint must be 1–255 characters.")

        if self.tag_type == "clue":
            if self.hint is None:
                raise ValueError("A clue must contain a hint.")
            if self.trap is not None or self.freeze_seconds is not None:
                raise ValueError("Clues cannot have traps.")
        else:
            if self.trap is None:
                raise ValueError("A trap tag needs a trap configuration.")
            if self.trap == "freeze" and self.freeze_seconds is None:
                raise ValueError("A freeze trap needs a duration.")
            if self.trap != "freeze" and self.freeze_seconds is not None:
                raise ValueError("Only freeze traps can have a duration.")

        return self

class GeneratedDraft(BaseModel):
    tags: list[GeneratedTag]
    
class EventAiFeedbackRequest(BaseModel):
    feedback_token: str = Field(min_length=1, max_length=4096)
    helpful: StrictBool
