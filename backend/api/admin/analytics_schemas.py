import uuid
from typing import Dict, List, Optional
from pydantic import BaseModel


class PlayerAnalyticsItem(BaseModel):
    rank: int
    name: Optional[str] = None
    username: Optional[str] = None
    avatar_id: Optional[int] = None
    status: str
    tags_scanned: int
    progress_pct: float
    last_scanned_at: Optional[str] = None
    score: Optional[int] = None
    visited_sequences: Optional[List[int]] = None
    is_frozen: Optional[bool] = None


class TagAnalyticsItem(BaseModel):
    sequence_num: int
    tag_type: str
    reached_count: int
    stopped_here_count: int
    dropoff_rate_pct: float
    earliest_scanner_name: Optional[str] = None
    earliest_scanned_at: Optional[str] = None


class DailyActivityItem(BaseModel):
    date: str
    players: int


class EventAnalyticsSummary(BaseModel):
    total_participants: int
    completed_count: int
    completion_rate_pct: float
    total_tag_scans: int
    avg_tags_per_player: float
    avg_progress_pct: float
    bottleneck_tag: Optional[int] = None
    first_scan_at: Optional[str] = None
    last_scan_at: Optional[str] = None
    event_active_span_hours: Optional[float] = None
    avg_score: Optional[float] = None


class EventInfoSummary(BaseModel):
    event_id: uuid.UUID
    title: str
    status: str
    mode: str
    total_tags: int
    edit_count: int
    rebuilds_count: int


class EventAnalyticsResponse(BaseModel):
    event_info: EventInfoSummary
    summary: EventAnalyticsSummary
    fastest_finisher: Optional[PlayerAnalyticsItem] = None
    podium: List[PlayerAnalyticsItem]
    tag_analysis: List[TagAnalyticsItem]
    activity_by_day: List[DailyActivityItem]
    players: List[PlayerAnalyticsItem]


# Platform Analytics Schemas 
class PlatformUsersStats(BaseModel):
    total_users: int
    total_hosts: int
    player_to_host_ratio: float
    new_users_last_7_days: int
    new_users_last_30_days: int


class PlatformInventoryStats(BaseModel):
    total_packs: int
    claimed_packs: int
    unclaimed_packs: int
    pack_claim_rate_pct: float
    total_tags: int
    printed_tags: int
    unprinted_tags: int
    unused_rebuild_codes: int


class PlatformEventsStats(BaseModel):
    total_events: int
    events_by_status: Dict[str, int]
    events_by_mode: Dict[str, int]
    total_rebuilds: int
    total_event_edits: int


class PlatformEngagementStats(BaseModel):
    total_participations: int
    unique_players: int
    repeat_players_count: int
    completed_participations: int
    overall_completion_rate_pct: float
    total_tag_scans: int
    avg_participants_per_event: float


class TopEventItem(BaseModel):
    event_id: uuid.UUID
    title: str
    mode: str
    status: str
    participants: int
    completion_rate_pct: float


class PlatformAnalyticsResponse(BaseModel):
    users: PlatformUsersStats
    inventory: PlatformInventoryStats
    events: PlatformEventsStats
    engagement: PlatformEngagementStats
    top_events: List[TopEventItem]