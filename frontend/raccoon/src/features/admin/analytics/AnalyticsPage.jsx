import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import {
  CircleCheck,
  Flag,
  PencilLine,
  RefreshCw,
  ScanLine,
  Users,
} from "lucide-react";

import Chip from "../../../shared/ui/Chip/Chip";
import AppNavbar from "../../../shared/layout/AppNavbar/AppNavbar";
import { useAuth } from "../../../shared/auth/AuthContext";
import { queryKeys } from "../../../shared/constants/queryKeys";
import { getPlatformAnalytics } from "../api";
import {
  ChipToggle,
  formatNumber as num,
  formatPercent as pct,
  isSequential,
  LoadState,
  MetricTable,
  Section,
  SummaryCard,
  Table,
  useAnalyticsT,
} from "../components/AnalyticsParts";
import { DonutChart } from "../components/Charts";
import EventAnalyticsDialog from "../EventAnalyticsDialog";

import "../AdminExperiences.css";
import "../UserManagementPage.css";
import "./AnalyticsPage.css";

export default function AnalyticsPage() {
  const { t } = useAnalyticsT();
  const { accessToken } = useAuth();
  const [selected, setSelected] = useState(null);

  const platformQuery = useQuery({
    queryKey: queryKeys.adminPlatformAnalytics(),
    queryFn: ({ signal }) => getPlatformAnalytics({ signal }),
    enabled: Boolean(accessToken),
  });

  return (
    <div className="usr-mngmnt">
      <AppNavbar />

      <main className="admin-exp analytics" aria-labelledby="analytics-title">
        <h1 id="analytics-title">{t("title")}</h1>

        <LoadState query={platformQuery}>
          {(data) => <PlatformSections data={data} onOpenEvent={setSelected} />}
        </LoadState>
      </main>

      <EventAnalyticsDialog
        selected={selected}
        onClose={() => setSelected(null)}
      />
    </div>
  );
}

function PlatformSections({ data, onOpenEvent }) {
  const { t } = useAnalyticsT();
  const { users, engagement, inventory } = data;

  return (
    <>
      <Section heading="h2" title={t("tabs.overview")} className="page-section">
        <PlatformSummary data={data} />
        <TopEvents events={data.top_events} onOpenEvent={onOpenEvent} />
      </Section>

      <Section
        heading="h2"
        title={t("tabs.usersEngagement")}
        className="page-section"
      >
        <MetricTable
          title={t("platform.usersTable")}
          rows={[
            ["totalUsers", num(users.total_users)],
            ["hosts", num(users.total_hosts)],
            ["usersPerHost", num(users.player_to_host_ratio)],
            ["new7", num(users.new_users_last_7_days)],
            ["new30", num(users.new_users_last_30_days)],
          ]}
        />
        <MetricTable
          title={t("platform.engagementTable")}
          rows={[
            ["totalParticipations", num(engagement.total_participations)],
            ["uniquePlayers", num(engagement.unique_players)],
            ["repeatPlayers", num(engagement.repeat_players_count)],
            [
              "completedParticipations",
              num(engagement.completed_participations),
            ],
            ["completionRate", pct(engagement.overall_completion_rate_pct)],
            ["tagScans", num(engagement.total_tag_scans)],
            ["avgPerEvent", num(engagement.avg_participants_per_event)],
          ]}
        />
      </Section>

      <Section
        heading="h2"
        title={t("tabs.packsTags")}
        className="page-section"
      >
        <MetricTable
          title={t("platform.packsTable")}
          rows={[
            ["totalPacks", num(inventory.total_packs)],
            ["claimedPacks", num(inventory.claimed_packs)],
            ["unclaimedPacks", num(inventory.unclaimed_packs)],
            ["claimRate", pct(inventory.pack_claim_rate_pct)],
          ]}
        />
        <MetricTable
          title={t("platform.tagsTable")}
          rows={[
            ["totalTags", num(inventory.total_tags)],
            ["printedTags", num(inventory.printed_tags)],
            ["unprintedTags", num(inventory.unprinted_tags)],
            ["unusedCodes", num(inventory.unused_rebuild_codes)],
          ]}
        />
      </Section>
    </>
  );
}

function PlatformSummary({ data }) {
  const { t } = useAnalyticsT();
  const { users, events, engagement } = data;
  const [donut, setDonut] = useState("status");

  const counts =
    donut === "status" ? events.events_by_status : events.events_by_mode;
  const segments = Object.entries(counts ?? {}).map(([key, value]) => ({
    label:
      donut === "status"
        ? t(`eventStatus.${key}`, { defaultValue: key })
        : t(isSequential(key) ? "mode.seq" : "mode.open"),
    value,
  }));

  return (
    <SummaryCard
      title={t("platform.summaryTitle")}
      stats={[
        {
          icon: Users,
          value: num(users.total_users),
          label: t("platform.totalUsers"),
        },
        {
          icon: Flag,
          value: num(events.total_events),
          label: t("platform.totalEvents"),
        },
        {
          icon: PencilLine,
          value: num(events.total_event_edits),
          label: t("platform.totalEdits"),
        },
        {
          icon: RefreshCw,
          value: num(events.total_rebuilds),
          label: t("platform.totalRebuilds"),
        },
        {
          icon: ScanLine,
          value: num(engagement.total_participations),
          label: t("platform.totalParticipations"),
        },
        {
          icon: CircleCheck,
          value: pct(engagement.overall_completion_rate_pct),
          label: t("platform.completionRate"),
        },
      ]}
      chart={
        <>
          <ChipToggle
            label={t("platform.donutLabel")}
            value={donut}
            onChange={setDonut}
            options={[
              { value: "status", label: t("platform.byStatus") },
              { value: "mode", label: t("platform.byMode") },
            ]}
          />
          <DonutChart
            label={t(
              donut === "status" ? "platform.byStatus" : "platform.byMode",
            )}
            segments={segments}
            centerValue={num(events.total_events)}
            centerLabel={t("platform.events")}
          />
        </>
      }
    />
  );
}

function TopEvents({ events, onOpenEvent }) {
  const { t, i18n } = useAnalyticsT();

  return (
    <Section title={t("platform.topEvents")}>
      {events.length === 0 ? (
        <p className="empty-note">{t("platform.noEvents")}</p>
      ) : (
        <Table>
          <thead>
            <tr>
              <th scope="col">{t("eventColumn")}</th>
              <th scope="col">{t("modeLabel")}</th>
              <th scope="col">{t("statusLabel")}</th>
              <th scope="col">{t("participants")}</th>
              <th scope="col">{t("completion")}</th>
              <th scope="col">
                <span className="sr-only">{i18n.t("admin.users.actions")}</span>
              </th>
            </tr>
          </thead>
          <tbody>
            {events.map((e) => (
              <tr key={e.event_id}>
                <th scope="row">{e.title}</th>
                <td>
                  <Chip tone={isSequential(e.mode) ? "soft" : "mint"}>
                    {t(isSequential(e.mode) ? "mode.seq" : "mode.open")}
                  </Chip>
                </td>
                <td>
                  <Chip tone="mint">
                    {t(`eventStatus.${e.status}`, { defaultValue: e.status })}
                  </Chip>
                </td>
                <td>{num(e.participants)}</td>
                <td>{pct(e.completion_rate_pct)}</td>
                <td>
                  <button
                    type="button"
                    className="open-button"
                    onClick={() =>
                      onOpenEvent({ eventId: e.event_id, title: e.title })
                    }
                    aria-label={t("platform.openEventLabel", {
                      title: e.title,
                    })}
                  >
                    {t("platform.openEvent")}
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </Table>
      )}
    </Section>
  );
}
