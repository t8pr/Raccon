// الجولات (events): باقات المستخدم، تفاصيل الجولة، حفظ القطع، حالة الجولة.
import { API_URL, authRequest, refreshAccessToken } from "./apiClient";
import { fetchEventSource } from "@microsoft/fetch-event-source";
import { getToken } from "../auth/tokenStore";

const eventPath = (eventId, suffix = "") =>
  `/events/${encodeURIComponent(eventId)}${suffix}`;

export function getMyEvents({ signal } = {}) {
  return authRequest(
    "/events",
    { method: "GET", signal },
    "api.loadEventsFailed",
  );
}

export function renameEvent(eventId, title) {
  return authRequest(
    eventPath(eventId),
    { method: "PATCH", json: { title } },
    "api.renameEventFailed",
  );
}

export function getEventDetails(eventId) {
  return authRequest(
    eventPath(eventId),
    { method: "GET" },
    "api.loadEventFailed",
  );
}

export async function generateEventContent(eventId, brief, onProgress) {
  if (!API_URL) throw new Error("Missing API URL");

  const url = `${API_URL}${eventPath(eventId, "/generate-content")}`;

  async function openStream(token) {
    let savedEvent;

    await fetchEventSource(url, {
      method: "POST",
      credentials: "include",
      headers: {
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
        "Content-Type": "application/json",
      },
      body: JSON.stringify(brief),
      openWhenHidden: true,

      async onopen(response) {
        if (!response.ok) {
          const body = await response.json().catch(() => ({}));
          throw Object.assign(new Error("Generation request failed"), {
            status: response.status,
            detail: body.detail,
          });
        }

        if (!response.headers.get("content-type")?.startsWith("text/event-stream")) {
          throw new Error("Expected a generation stream");
        }
      },

      onmessage(message) {
        if (!message.data) return;
        const data = JSON.parse(message.data);

        if (message.event === "started" || message.event === "tag_generated") {
          onProgress?.({ type: message.event, ...data });
        } else if (message.event === "completed") {
          savedEvent = data;
        } else if (message.event === "error") {
          throw new Error("Generation failed");
        }
      },

      onclose() {
        if (!savedEvent) {
          throw new Error("Generation stream closed before completion");
        }
      },

      onerror(error) {
        throw error;
      },
    });

    return savedEvent;
  }

  try {
    return await openStream(getToken());
  } catch (error) {
    if (error.status !== 401) throw error;
    return openStream(await refreshAccessToken());
  }
}

export function submitAiFeedback(eventId, feedbackToken, helpful) {
  return authRequest(
    eventPath(eventId, "/ai-feedback"),
    { method: "POST", json: { feedback_token: feedbackToken, helpful } },
    "customization.aiEvent.rating.failed",
  );
}

// أول حفظ لإعدادات القطع
export function saveTagSetup(eventId, tagsConfig) {
  return authRequest(
    eventPath(eventId, "/setup"),
    { method: "PUT", json: { tags_config: tagsConfig } },
    "api.saveTagsFailed",
  );
}

// تعديل القطع بعد الحفظ (محدود بعدد مرات)
export function saveTagEdits(eventId, tagsConfig) {
  return authRequest(
    eventPath(eventId, "/edit"),
    { method: "PUT", json: { tags_config: tagsConfig } },
    "api.editTagsFailed",
  );
}

export function updateEventStatus(eventId, status) {
  return authRequest(
    eventPath(eventId),
    { method: "PATCH", json: { status } },
    "api.updateRoundFailed",
  );
}

export function resetEvent(eventId) {
  return authRequest(
    eventPath(eventId, "/reset"),
    { method: "POST", detailAsMessage: true },
    "api.resetRoundFailed",
  );
}

// شحن التعديلات بكود: الجولة ترجع مسودة والتعديلات تتصفّر (ويُمسح تقدّم اللاعبين)
export function rebuildEvent(eventId, code) {
  return authRequest(
    eventPath(eventId, "/rebuild"),
    { method: "POST", json: { code } },
    "api.rebuildRoundFailed",
  );
}

// FormData: المتصفح يضبط Content-Type بنفسه، فلا نستخدم json
export function uploadHintImage(file) {
  const formData = new FormData();
  formData.append("file", file);

  return authRequest(
    "/events/upload-image",
    { method: "POST", body: formData, detailAsMessage: true },
    "api.uploadImageFailed",
  );
}
