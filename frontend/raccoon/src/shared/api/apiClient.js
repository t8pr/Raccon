// كل طلبات الخادم تمرّ من هنا: العنوان، التوكن، قراءة JSON، ومعالجة الخطأ.
// ملفات الـAPI تستخدم دالتين فقط:
//   apiRequest  → طلب عام بلا توكن (تسجيل، دخول، معاينة باكج)
//   authRequest → طلب يحتاج دخول؛ يضيف التوكن تلقائيًا من tokenStore
import { clearToken, getToken, setToken } from "../auth/tokenStore";
import i18n from "../../i18n";

// مُصدَّر لأن البث المباشر (SSE) يبني رابطه بنفسه
export const API_URL = process.env.REACT_APP_API_URL?.replace(/\/+$/, "");

/*
  options مثل fetch، مع إضافتين:
    json            كائن يُرسل كـ JSON (يضبط Content-Type و body)
    detailAsMessage إذا رجّع الخادم detail نصيًا، يصير هو رسالة الخطأ
*/
export async function apiRequest(
  path,
  { json, detailAsMessage = false, headers, ...options } = {},
  errorMessage = "api.requestFailed",
) {
  if (!API_URL) {
    throw new Error(i18n.t("api.missingApiUrl"));
  }

  const request = {
    credentials: "include",
    ...options,
    headers: { ...headers },
  };

  if (json !== undefined) {
    request.headers["Content-Type"] = "application/json";
    request.body = JSON.stringify(json);
  }

  const response = await fetch(`${API_URL}${path}`, request);
  const contentType = response.headers?.get?.("content-type") || "";
  const data = contentType.includes("text/plain")
    ? await response.text()
    : await response.json().catch(() => ({}));

  if (!response.ok) {
    const useDetail = detailAsMessage && typeof data.detail === "string";
    // errorMessage مفتاح ترجمة (api.*)؛ نترجمه هنا حسب اللغة الحالية
    const error = new Error(useDetail ? data.detail : i18n.t(errorMessage));
    // الصفحات تعتمد على status لتمييز نوع الخطأ.
    error.status = response.status;
    // التسجيل وشاشات المسح تقرأ detail من الباك إند.
    error.detail = data.detail;
    throw error;
  }

  return data;
}

// نفس apiRequest لكن يضيف توكن المستخدم الحالي.
// token اختياري: يُمرَّر فقط قبل حفظ الجلسة (مثل جلب الحساب مباشرة بعد الدخول).
let refreshPromise = null;

export async function refreshAccessToken() {
  if (!refreshPromise) {
    refreshPromise = apiRequest(
      "/auth/refresh",
      { method: "POST" },
      "api.sessionExpired",
    )
      .then((data) => {
        if (!data?.access_token) {
          throw new Error("Missing access_token");
        }
        setToken(data.access_token);
        return data.access_token;
      })
      .catch((err) => {
        if (err?.status === 401 || err?.status === 403) {
          clearToken();
        }
        throw err;
      })
      .finally(() => {
        refreshPromise = null;
      });
  }
  return refreshPromise;
}

export async function authRequest(
  path,
  { token, headers, _retried = false, ...options } = {},
  errorMessage,
) {
  const accessToken = token ?? getToken();

  try {
    return await apiRequest(
      path,
      {
        ...options,
        headers: accessToken
          ? { ...headers, Authorization: `Bearer ${accessToken}` }
          : headers,
      },
      errorMessage,
    );
  } catch (error) {
    if (error?.status === 401 && !token && !_retried) {
      const newToken = await refreshAccessToken();
      return authRequest(
        path,
        {
          ...options,
          headers,
          token: newToken,
          _retried: true,
        },
        errorMessage,
      );
    }
    throw error;
  }
  
}
