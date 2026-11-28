import uuid
from collections import Counter
from datetime import datetime, timedelta, timezone
from typing import Optional
from fastapi import HTTPException, status
from sqlalchemy import case
from sqlmodel import Session, select, func

from models.event import Event
from models.pack import Pack
from models.tag import Tag
from models.event_tag import EventTag
from models.journey_progress import JourneyProgress
from models.user import User
from models.rebuild_code import RebuildCode
from api.admin.analytics_schemas import (
    DailyActivityItem,
    EventAnalyticsResponse,
    EventAnalyticsSummary,
    EventInfoSummary,
    PlatformAnalyticsResponse,
    PlatformEngagementStats,
    PlatformEventsStats,
    PlatformInventoryStats,
    PlatformUsersStats,
    PlayerAnalyticsItem,
    TagAnalyticsItem,
    TopEventItem,
)

RIYADH_TZ = timezone(timedelta(hours=3))


def _ensure_utc(dt: Optional[datetime]) -> Optional[datetime]:
    if dt is None:
        return None
    return dt.replace(tzinfo=timezone.utc) if dt.tzinfo is None else dt


def _format_time(dt: Optional[datetime]) -> Optional[str]:
    utc_dt = _ensure_utc(dt)
    if utc_dt is None:
        return None
    return utc_dt.astimezone(RIYADH_TZ).strftime("%Y-%m-%d %I:%M %p")


def get_event_analytics(session: Session, event_id: uuid.UUID) -> EventAnalyticsResponse:
    row = session.exec(
        select(
            Event.id,
            Event.title,
            Event.status,
            Event.edit_count,
            Pack.id.label("pack_id"),
            Pack.mode,
            Pack.tags_count,
        )
        .join(Pack, Event.pack_id == Pack.id)
        .where(Event.id == event_id)
    ).first()

    if not row:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Event not found",
        )

    is_seq = row.mode.lower() in ("seq", "sequential")
    total_tags = row.tags_count or 1

    rebuilds_count = session.exec(
        select(func.count(RebuildCode.id)).where(
            RebuildCode.used_on_event_id == event_id,
            RebuildCode.is_used == True,
        )
    ).one()

    tag_rows = session.exec(
        select(Tag.sequence_num, EventTag.tag_type)
        .outerjoin(
            EventTag,
            (EventTag.tag_id == Tag.id) & (EventTag.event_id == event_id),
        )
        .where(Tag.pack_id == row.pack_id)
        .order_by(Tag.sequence_num)
    ).all()

    progress_rows = session.exec(
        select(
            JourneyProgress.current_sequence,
            JourneyProgress.score,
            JourneyProgress.status,
            JourneyProgress.frozen_until,
            JourneyProgress.visited_sequences,
            JourneyProgress.scanned_at,
            User.name,
            User.username,
            User.avatar_id,
        )
        .outerjoin(User, User.user_hash == JourneyProgress.user_hash)
        .where(JourneyProgress.event_id == event_id)
    ).all()

    now = datetime.now(timezone.utc)
    max_dt = datetime.max.replace(tzinfo=timezone.utc)

    raw_players = []
    for p in progress_rows:
        visited = p.visited_sequences or []
        scanned_utc = _ensure_utc(p.scanned_at)
        tags_scanned = p.current_sequence if is_seq else len(visited)
        progress_pct = round(min((tags_scanned / total_tags) * 100, 100.0), 1)

        frozen_utc = _ensure_utc(p.frozen_until)
        is_frozen = bool(frozen_utc and frozen_utc > now)

        raw_players.append(
            {
                "name": p.name,
                "username": p.username,
                "avatar_id": p.avatar_id,
                "status": p.status,
                "score": p.score,
                "current_sequence": p.current_sequence,
                "tags_scanned": tags_scanned,
                "progress_pct": progress_pct,
                "visited_sequences": visited,
                "scanned_utc": scanned_utc,
                "is_frozen": is_frozen,
            }
        )

    raw_players.sort(
        key=lambda x: (
            -(x["tags_scanned"] if is_seq else x["score"]),
            x["scanned_utc"] or max_dt,
        )
    )

    players: list[PlayerAnalyticsItem] = [
        PlayerAnalyticsItem(
            rank=idx,
            name=rp["name"],
            username=rp["username"],
            avatar_id=rp["avatar_id"],
            status=rp["status"],
            tags_scanned=rp["tags_scanned"],
            progress_pct=rp["progress_pct"],
            last_scanned_at=_format_time(rp["scanned_utc"]),
            score=None if is_seq else rp["score"],
            visited_sequences=None if is_seq else rp["visited_sequences"],
            is_frozen=None if is_seq else rp["is_frozen"],
        )
        for idx, rp in enumerate(raw_players, start=1)
    ]

    total_participants = len(raw_players)
    completed_count = sum(1 for rp in raw_players if rp["status"] == "completed")

    total_tag_scans = sum(rp["tags_scanned"] for rp in raw_players)
    avg_tags = round(total_tag_scans / total_participants, 2) if total_participants else 0.0
    avg_progress_pct = (
        round(sum(rp["progress_pct"] for rp in raw_players) / total_participants, 1)
        if total_participants
        else 0.0
    )
    completion_rate = (
        round((completed_count / total_participants) * 100, 1)
        if total_participants
        else 0.0
    )
    avg_score = (
        None
        if is_seq
        else (
            round(sum(rp["score"] for rp in raw_players) / total_participants, 2)
            if total_participants
            else 0.0
        )
    )

    all_times = [rp["scanned_utc"] for rp in raw_players if rp["scanned_utc"]]
    first_dt = min(all_times) if all_times else None
    last_dt = max(all_times) if all_times else None
    event_active_span_hours = (
        round((last_dt - first_dt).total_seconds() / 3600, 1)
        if first_dt and last_dt
        else None
    )

    completed_items = [p for p in players if p.status == "completed"]
    fastest_finisher = completed_items[0] if completed_items else None

    final_seq = max((seq for seq, _ in tag_rows), default=total_tags)
    tag_analysis: list[TagAnalyticsItem] = []

    for seq_num, tag_type in tag_rows:
        if is_seq:
            reached = [rp for rp in raw_players if rp["current_sequence"] >= seq_num]
        else:
            reached = [rp for rp in raw_players if seq_num in rp["visited_sequences"]]

        stopped_here = [
            rp
            for rp in raw_players
            if rp["status"] != "completed" and rp["current_sequence"] == seq_num
        ]

        earliest = None
        if not is_seq or seq_num == final_seq:
            at_seq_with_time = [
                rp
                for rp in raw_players
                if rp["current_sequence"] == seq_num and rp["scanned_utc"]
            ]
            if at_seq_with_time:
                earliest = min(at_seq_with_time, key=lambda x: x["scanned_utc"])

        reached_count = len(reached)
        stopped_count = len(stopped_here)
        dropoff_pct = (
            round((stopped_count / reached_count) * 100, 1) if reached_count else 0.0
        )

        tag_analysis.append(
            TagAnalyticsItem(
                sequence_num=seq_num,
                tag_type=tag_type or "clue",
                reached_count=reached_count,
                stopped_here_count=stopped_count,
                dropoff_rate_pct=dropoff_pct,
                earliest_scanner_name=(
                    (earliest["name"] or earliest["username"]) if earliest else None
                ),
                earliest_scanned_at=(
                    _format_time(earliest["scanned_utc"]) if earliest else None
                ),
            )
        )

    bottleneck_candidates = [t for t in tag_analysis if t.stopped_here_count > 0]
    bottleneck_tag = (
        max(
            bottleneck_candidates,
            key=lambda t: (t.dropoff_rate_pct, t.stopped_here_count),
        ).sequence_num
        if bottleneck_candidates
        else None
    )

    day_counts = Counter(
        dt.astimezone(RIYADH_TZ).strftime("%Y-%m-%d") for dt in all_times
    )
    activity_by_day = [
        DailyActivityItem(date=day, players=count)
        for day, count in sorted(day_counts.items())
    ]

    return EventAnalyticsResponse(
        event_info=EventInfoSummary(
            event_id=row.id,
            title=row.title,
            status=row.status,
            mode=row.mode,
            total_tags=row.tags_count,
            edit_count=row.edit_count,
            rebuilds_count=rebuilds_count,
        ),
        summary=EventAnalyticsSummary(
            total_participants=total_participants,
            completed_count=completed_count,
            completion_rate_pct=completion_rate,
            total_tag_scans=total_tag_scans,
            avg_tags_per_player=avg_tags,
            avg_progress_pct=avg_progress_pct,
            bottleneck_tag=bottleneck_tag,
            first_scan_at=_format_time(first_dt),
            last_scan_at=_format_time(last_dt),
            event_active_span_hours=event_active_span_hours,
            avg_score=avg_score,
        ),
        fastest_finisher=fastest_finisher,
        podium=players[:3],
        tag_analysis=tag_analysis,
        activity_by_day=activity_by_day,
        players=players,
    )


def get_platform_analytics(session: Session) -> PlatformAnalyticsResponse:
    now = datetime.now(timezone.utc)

    
    total_users = session.exec(select(func.count(User.id))).one()
    total_hosts = session.exec(
        select(func.count(func.distinct(Pack.owner_id))).where(Pack.owner_id.is_not(None))
    ).one()
    new_users_7d = session.exec(
        select(func.count(User.id)).where(User.created_at >= now - timedelta(days=7))
    ).one()
    new_users_30d = session.exec(
        select(func.count(User.id)).where(User.created_at >= now - timedelta(days=30))
    ).one()
    player_to_host_ratio = round(total_users / total_hosts, 2) if total_hosts else 0.0

    
    total_packs = session.exec(select(func.count(Pack.id))).one()
    claimed_packs = session.exec(
        select(func.count(Pack.id)).where(Pack.owner_id.is_not(None))
    ).one()
    unclaimed_packs = total_packs - claimed_packs
    pack_claim_rate_pct = (
        round((claimed_packs / total_packs) * 100, 1) if total_packs else 0.0
    )

    total_tags = session.exec(select(func.count(Tag.id))).one()
    printed_tags = session.exec(
        select(func.count(Tag.id)).where(Tag.is_printed == True)
    ).one()
    unprinted_tags = total_tags - printed_tags

    unused_rebuild_codes = session.exec(
        select(func.count(RebuildCode.id)).where(RebuildCode.is_used == False)
    ).one()

    
    total_events = session.exec(select(func.count(Event.id))).one()
    total_event_edits = session.exec(
        select(func.coalesce(func.sum(Event.edit_count), 0))
    ).one()
    total_rebuilds = session.exec(
        select(func.count(RebuildCode.id)).where(RebuildCode.is_used == True)
    ).one()

    status_rows = session.exec(
        select(Event.status, func.count(Event.id)).group_by(Event.status)
    ).all()
    events_by_status = {s: c for s, c in status_rows}

    mode_rows = session.exec(
        select(Pack.mode, func.count(Event.id))
        .join(Pack, Event.pack_id == Pack.id)
        .group_by(Pack.mode)
    ).all()
    events_by_mode = {m: c for m, c in mode_rows}

    
    total_participations = session.exec(select(func.count(JourneyProgress.id))).one()
    completed_participations = session.exec(
        select(func.count(JourneyProgress.id)).where(JourneyProgress.status == "completed")
    ).one()
    unique_players = session.exec(
        select(func.count(func.distinct(JourneyProgress.user_hash)))
    ).one()

    repeat_subq = (
        select(JourneyProgress.user_hash)
        .group_by(JourneyProgress.user_hash)
        .having(func.count(func.distinct(JourneyProgress.event_id)) > 1)
        .subquery()
    )
    repeat_players_count = session.exec(
        select(func.count()).select_from(repeat_subq)
    ).one()

    open_scans = session.exec(
        select(
            func.coalesce(
                func.sum(func.jsonb_array_length(JourneyProgress.visited_sequences)), 0
            )
        )
        .join(Event, JourneyProgress.event_id == Event.id)
        .join(Pack, Event.pack_id == Pack.id)
        .where(Pack.mode.notin_(["seq", "sequential"]))
    ).one()

    seq_scans = session.exec(
        select(func.coalesce(func.sum(JourneyProgress.current_sequence), 0))
        .join(Event, JourneyProgress.event_id == Event.id)
        .join(Pack, Event.pack_id == Pack.id)
        .where(Pack.mode.in_(["seq", "sequential"]))
    ).one()

    total_tag_scans = open_scans + seq_scans
    completion_rate = (
        round((completed_participations / total_participations) * 100, 1)
        if total_participations
        else 0.0
    )
    avg_participants_per_event = (
        round(total_participations / total_events, 2) if total_events else 0.0
    )

    
    top_event_rows = session.exec(
        select(
            Event.id,
            Event.title,
            Pack.mode,
            Event.status,
            func.count(JourneyProgress.id).label("participants"),
            func.sum(
                case((JourneyProgress.status == "completed", 1), else_=0)
            ).label("completed"),
        )
        .join(Pack, Event.pack_id == Pack.id)
        .outerjoin(JourneyProgress, JourneyProgress.event_id == Event.id)
        .group_by(Event.id, Event.title, Pack.mode, Event.status)
        .order_by(func.count(JourneyProgress.id).desc())
        .limit(5)
    ).all()

    top_events = [
        TopEventItem(
            event_id=r.id,
            title=r.title,
            mode=r.mode,
            status=r.status,
            participants=r.participants,
            completion_rate_pct=(
                round(((r.completed or 0) / r.participants) * 100, 1)
                if r.participants
                else 0.0
            ),
        )
        for r in top_event_rows
    ]

    return PlatformAnalyticsResponse(
        users=PlatformUsersStats(
            total_users=total_users,
            total_hosts=total_hosts,
            player_to_host_ratio=player_to_host_ratio,
            new_users_last_7_days=new_users_7d,
            new_users_last_30_days=new_users_30d,
        ),
        inventory=PlatformInventoryStats(
            total_packs=total_packs,
            claimed_packs=claimed_packs,
            unclaimed_packs=unclaimed_packs,
            pack_claim_rate_pct=pack_claim_rate_pct,
            total_tags=total_tags,
            printed_tags=printed_tags,
            unprinted_tags=unprinted_tags,
            unused_rebuild_codes=unused_rebuild_codes,
        ),
        events=PlatformEventsStats(
            total_events=total_events,
            events_by_status=events_by_status,
            events_by_mode=events_by_mode,
            total_rebuilds=total_rebuilds,
            total_event_edits=total_event_edits,
        ),
        engagement=PlatformEngagementStats(
            total_participations=total_participations,
            unique_players=unique_players,
            repeat_players_count=repeat_players_count,
            completed_participations=completed_participations,
            overall_completion_rate_pct=completion_rate,
            total_tag_scans=total_tag_scans,
            avg_participants_per_event=avg_participants_per_event,
        ),
        top_events=top_events,
    )