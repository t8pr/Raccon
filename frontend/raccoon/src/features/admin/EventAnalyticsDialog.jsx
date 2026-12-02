import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Dialog } from "radix-ui";
import { X } from "lucide-react";

import Chip from "../../shared/ui/Chip/Chip";
import { avatarImages } from "../../shared/constants/avatarImages";
import { queryKeys } from "../../shared/constants/queryKeys";
import overlayStyles from "../../shared/ui/ConfirmDialog/ConfirmDialog.module.css";
import { getEventAnalytics } from "./api";
import {
  formatNumber as num,
  formatPercent as pct,
  formatTime,
  isSequential,
  LoadState,
  Section,
  shortDay,
  SummaryCard,
  Table,
  Tabs,
  useAnalyticsT,
} from "./components/AnalyticsParts";
import { BarChart } from "./components/Charts";

export default function EventAnalyticsDialog({ selected, onClose }) {
  const { t, i18n } = useAnalyticsT();
  const eventId = selected?.eventId;

  const eventQuery = useQuery({
    queryKey: queryKeys.adminEventAnalytics(eventId),
    queryFn: ({ signal }) => getEventAnalytics({ eventId, signal }),
    enabled: Boolean(eventId),
  });

  return (
    <Dialog.Root
      open={Boolean(selected)}
      onOpenChange={(open) => !open && onClose()}
    >
      <Dialog.Portal>
        <Dialog.Overlay className={overlayStyles.overlay} />
        <Dialog.Content
          className={`${overlayStyles.content} analytics round-dialog`}
          dir={i18n.dir()}
          aria-describedby={undefined}
        >
          <div className="dialog-head">
            <Dialog.Title className="dialog-title">
              {selected?.title ?? t("dialog.title")}
            </Dialog.Title>
            <Dialog.Close
              className="dialog-close"
              aria-label={t("dialog.close")}
            >
              <X size={20} aria-hidden="true" />
            </Dialog.Close>
          </div>

          <LoadState query={eventQuery}>
            {(data) => <EventTabs key={eventId} data={data} />}
          </LoadState>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}

const tagNumber = (n) => String(n).padStart(2, "0");

function EventTabs({ data }) {
  const { t } = useAnalyticsT();
  const [tab, setTab] = useState("overview");

  return (
    <>
      <Tabs
        value={tab}
        onChange={setTab}
        tabs={[
          { value: "overview", label: t("tabs.overview") },
          { value: "players", label: t("tabs.players") },
          { value: "tags", label: t("tabs.tags") },
        ]}
      />
      {tab === "overview" && <Overview data={data} />}
      {tab === "players" && <Players data={data} />}
      {tab === "tags" && <TagsAnalysis data={data} />}
    </>
  );
}

function Overview({ data }) {
  const { t } = useAnalyticsT();
  const { event_info: info, summary } = data;
  const seq = isSequential(info.mode);
  const empty = t("notAvailable");
  // القطعة اللي وقف عندها أكثر ناس
  const bottleneck = data.tag_analysis.find(
    (tag) => tag.sequence_num === summary.bottleneck_tag,
  );

  return (
    <>
      <SummaryCard
        title={t("event.summaryTitle")}
        stats={[
          { value: num(summary.total_participants), label: t("participants") },
          {
            value: pct(summary.completion_rate_pct),
            label: t("event.completionRate"),
          },
          { value: num(summary.total_tag_scans), label: t("tagScans") },
          {
            value: pct(summary.avg_progress_pct),
            label: t("event.avgProgress"),
          },
          {
            value: num(summary.avg_tags_per_player),
            label: t("event.avgTags"),
          },
          {
            value: bottleneck
              ? t("event.bottleneckValue", {
                  tag: tagNumber(bottleneck.sequence_num),
                  rate: pct(bottleneck.dropoff_rate_pct),
                })
              : "—",
            label: t("event.bottleneck"),
          },
        ]}
      />
      <div className="two-cols">
        <Section title={t("event.activity")} className="box">
          {data.activity_by_day.length === 0 ? (
            <p className="empty-note">{t("event.noActivity")}</p>
          ) : (
            <BarChart
              label={t("event.activity")}
              xLabel={t("event.axisDay")}
              yLabel={t("event.axisPlayers")}
              data={data.activity_by_day.map((d) => ({
                label: shortDay(d.date),
                value: d.players,
              }))}
            />
          )}
        </Section>

        <Section title={t("event.reachTitle")} className="box">
          {data.tag_analysis.length === 0 ? (
            <p className="empty-note">{t("event.noTags")}</p>
          ) : (
            <BarChart
              label={t("event.reachTitle")}
              xLabel={t("event.axisTag")}
              yLabel={t("event.axisPlayers")}
              data={data.tag_analysis.map((tag) => ({
                label: tagNumber(tag.sequence_num),
                value: tag.reached_count,
              }))}
            />
          )}
        </Section>
      </div>

      <Section title={t("event.infoTitle")}>
        <OneRowTable
          cells={[
            [t("event.id"), <bdi className="mono-id">{info.event_id}</bdi>],
            [t("event.title"), info.title],
            [
              t("statusLabel"),
              t(`eventStatus.${info.status}`, { defaultValue: info.status }),
            ],
            [t("modeLabel"), t(seq ? "mode.seq" : "mode.open")],
            [t("event.totalTags"), num(info.total_tags)],
            [t("event.edits"), num(info.edit_count)],
            [t("event.rebuilds"), num(info.rebuilds_count)],
          ]}
        />
      </Section>

      <Section title={t("event.statsTitle")}>
        <OneRowTable
          cells={[
            [t("participants"), num(summary.total_participants)],
            [t("event.completedPlayers"), num(summary.completed_count)],
            [t("event.completionRate"), pct(summary.completion_rate_pct)],
            [t("tagScans"), num(summary.total_tag_scans)],
            [t("event.avgTags"), num(summary.avg_tags_per_player)],
            [t("event.avgProgress"), pct(summary.avg_progress_pct)],
            ...(seq ? [] : [[t("event.avgScore"), num(summary.avg_score)]]),
            [
              t("event.firstScan"),
              <bdi>{formatTime(summary.first_scan_at) ?? empty}</bdi>,
            ],
            [
              t("event.lastScan"),
              <bdi>{formatTime(summary.last_scan_at) ?? empty}</bdi>,
            ],
            [
              t("event.span"),
              summary.event_active_span_hours == null
                ? empty
                : num(summary.event_active_span_hours),
            ],
          ]}
        />
      </Section>
    </>
  );
}

function OneRowTable({ cells }) {
  return (
    <Table className="wide-table">
      <thead>
        <tr>
          {cells.map(([title]) => (
            <th scope="col" key={title}>
              {title}
            </th>
          ))}
        </tr>
      </thead>
      <tbody>
        <tr>
          {cells.map(([title, value]) => (
            <td key={title}>{value}</td>
          ))}
        </tr>
      </tbody>
    </Table>
  );
}

function Players({ data }) {
  const { t, i18n } = useAnalyticsT();
  const { players } = data;
  const seq = isSequential(data.event_info.mode);

  const podiumRanks = data.podium.map((p) => p.rank);

  return (
    <Section title={t("event.allPlayers")}>
      {players.length === 0 ? (
        <p className="empty-note">{t("event.noPlayers")}</p>
      ) : (
        <Table className="players-table">
          <thead>
            <tr>
              <th scope="col">#</th>
              <th scope="col">{t("event.avatar")}</th>
              <th scope="col">{i18n.t("admin.users.name")}</th>
              <th scope="col">{i18n.t("admin.users.username")}</th>
              <th scope="col">{t("event.distinction")}</th>
              <th scope="col">{t("statusLabel")}</th>
              {!seq && <th scope="col">{t("event.score")}</th>}
              <th scope="col">{t("event.tagsScanned")}</th>
              <th scope="col">{t("event.progress")}</th>
              <th scope="col">{t("event.lastScanAt")}</th>
            </tr>
          </thead>
          <tbody>
            {players.map((p) => {
              const isPodium = podiumRanks.includes(p.rank);
              const hasChip = isPodium || p.is_frozen;

              return (
                <tr key={`${p.rank}-${p.username}`}>
                  <td>{p.rank}</td>
                  <td>
                    <img
                      className="avatar-img"
                      src={avatarImages[Number(p.avatar_id)] ?? avatarImages[1]}
                      alt=""
                    />
                  </td>
                  <th scope="row">{p.name ?? "—"}</th>
                  <td>{p.username ? <bdi>@{p.username}</bdi> : "—"}</td>
                  <td>
                    {hasChip ? (
                      <span className="chip-list">
                        {isPodium && (
                          <Chip tone="soft">
                            {t("event.podium", { rank: p.rank })}
                          </Chip>
                        )}
                        {p.is_frozen && (
                          <Chip tone="neutral">{t("event.frozen")}</Chip>
                        )}
                      </span>
                    ) : (
                      "—"
                    )}
                  </td>
                  <td>
                    <Chip tone="mint">
                      {t(`playerStatus.${p.status}`, {
                        defaultValue: p.status,
                      })}
                    </Chip>
                  </td>
                  {!seq && <td>{num(p.score)}</td>}
                  <td>{num(p.tags_scanned)}</td>
                  <td>{pct(p.progress_pct)}</td>
                  <td>
                    <bdi>{formatTime(p.last_scanned_at) ?? "—"}</bdi>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </Table>
      )}

      <p className="muted">
        {t("event.playersCount", { count: players.length })}
      </p>
    </Section>
  );
}

function TagsAnalysis({ data }) {
  const { t } = useAnalyticsT();
  const { summary, tag_analysis: tags } = data;
  const empty = t("notAvailable");
  // القطعة اللي وقف عندها أكثر ناس
  const bottleneck = tags.find(
    (tag) => tag.sequence_num === summary.bottleneck_tag,
  );

  return (
    <Section title={t("event.perTag")}>
      <Table>
        <thead>
          <tr>
            <th scope="col">{t("event.tag")}</th>
            <th scope="col">{t("event.tagType")}</th>
            <th scope="col">{t("event.reached")}</th>
            <th scope="col">{t("event.stopped")}</th>
            <th scope="col">{t("event.dropoff")}</th>
            <th scope="col">{t("event.firstScanner")}</th>
            <th scope="col">{t("event.firstScannerAt")}</th>
          </tr>
        </thead>
        <tbody>
          {tags.map((tag) => (
            <tr
              key={tag.sequence_num}
              className={tag === bottleneck ? "flag-row" : undefined}
            >
              <th scope="row">{tagNumber(tag.sequence_num)}</th>
              <td>
                <Chip tone={tag.tag_type === "trap" ? "error" : "mint"}>
                  {t(`tagType.${tag.tag_type}`, { defaultValue: tag.tag_type })}
                </Chip>
              </td>
              <td>{num(tag.reached_count)}</td>
              <td>{num(tag.stopped_here_count)}</td>
              <td>{pct(tag.dropoff_rate_pct)}</td>
              <td>{tag.earliest_scanner_name ?? empty}</td>
              <td>
                <bdi>{formatTime(tag.earliest_scanned_at) ?? empty}</bdi>
              </td>
            </tr>
          ))}
        </tbody>
      </Table>
    </Section>
  );
}
