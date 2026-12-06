import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
} from "react";
import { Dialog, Select } from "radix-ui";
import { ArrowLeft, ArrowRight, Check, List, X } from "lucide-react";
import { useTranslation } from "react-i18next";
import overlayStyles from "../../../shared/ui/ConfirmDialog/ConfirmDialog.module.css";
import { getTrapType } from "../utils/tagForm";
import { PREVIEW_SCREENS, defaultScreenFor } from "./previewScreens";
import "../../../shared/ui/SortButton/SortButton.css";
import "./ScanPreviewDialog.css";

/*
  معاينة صفحات السكان في نافذة فوق صفحة التجهيز: صاحب الجولة يشوف وش بيطلع للاعب لما يمسح القطعة.
    - فوق: اسم الشاشة الحالية، وزر الإغلاق
    - بالنص: جوال فيه الشاشة (ScanPreviewFrame داخل iframe)
    - تحت: السابقة | قائمة الشاشات | التالية
  الشاشات حسب نمط الجولة (mode)، وأول شاشة حسب القطعة: الفخ يفتح على شاشة فخّه، وغيره على «مسح ناجح».
*/
// مقاس الجوال كامل مع الإطار: شاشة آيفون 16 (393×852) + إطار 12px من كل جهة (نفس CSS)
const PHONE = { width: 393 + 24, height: 852 + 24 };

export default function ScanPreviewDialog({
  open,
  onOpenChange,
  eventId,
  mode,
  tag,
}) {
  const { t, i18n } = useTranslation();

  return (
    <Dialog.Root open={open} onOpenChange={onOpenChange}>
      <Dialog.Portal>
        <Dialog.Overlay className={overlayStyles.overlay} />
        <Dialog.Content
          className="scan-preview"
          dir={i18n.dir()}
          aria-describedby={undefined}
        >
          <Dialog.Close
            className="scan-preview__close"
            aria-label={t("customization.preview.close")}
          >
            <X size={28} aria-hidden="true" />
          </Dialog.Close>
          {/* المحتوى ينبني من جديد كل ما تنفتح النافذة، فيرجع لأول شاشة */}
          <PreviewBody eventId={eventId} mode={mode} tag={tag} />
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}

function PreviewBody({ eventId, mode, tag }) {
  const { t, i18n } = useTranslation();
  const screens = PREVIEW_SCREENS[mode];
  const [screen, setScreen] = useState(() => {
    const first = defaultScreenFor(getTrapType(tag));
    return screens.includes(first) ? first : "found";
  });
  const index = screens.indexOf(screen);
  const screenName = (id) => t(`customization.preview.screens.${id}`);

  const tagQuery = tag ? `&tag=${encodeURIComponent(tag.tag_id)}` : "";
  const frameUrl = `/customization/${eventId}/preview/frame?mode=${mode}&s=${screen}${tagQuery}`;

  /*
    السرعة: الـ iframe يتحمّل مرة وحدة بس. لما تتغيّر الشاشة ما نغيّر src (هذا يعيد تحميل
    الموقع كامل داخله)، نغيّر رابطه من داخل ونبلّغ الراوتر اللي فيه (popstate)، فيبدّل الشاشة فورًا.
  */
  const [initialSrc] = useState(frameUrl);
  const frameRef = useRef(null);
  const frameUrlRef = useRef(frameUrl);
  const loadedRef = useRef(false);
  frameUrlRef.current = frameUrl;

  const syncFrame = useCallback(() => {
    const win = frameRef.current?.contentWindow;
    if (!loadedRef.current || !win) return; // لسا يتحمّل: onLoad بيستدعيها
    const url = frameUrlRef.current;
    if (win.location.pathname + win.location.search === url) return;
    win.history.replaceState(null, "", url);
    win.dispatchEvent(new PopStateEvent("popstate"));
  }, []);

  useEffect(() => {
    syncFrame();
  }, [frameUrl, syncFrame]);

  /*
    الجوال بمقاس آيفون 16 الحقيقي (393×852)، فالشاشة جوّا تترتب بالضبط مثل جوال اللاعب.
    نصغّره كله بنفس النسبة (zoom) عشان يدخل في المساحة اللي بين العنوان والأزرار بدون سكرول.
  */
  const stageRef = useRef(null);
  const [scale, setScale] = useState(1);
  useLayoutEffect(() => {
    const stage = stageRef.current;
    if (!stage) return undefined;
    const fit = () => {
      const { width, height } = stage.getBoundingClientRect();
      if (width && height) {
        setScale(Math.min(1, width / PHONE.width, height / PHONE.height));
      }
    };
    fit(); // قبل أول رسم، فما يطلع الجوال كبير لحظة
    // يتحسب من جديد لما يتغير حجم الشاشة
    window.addEventListener("resize", fit);
    const observer =
      typeof ResizeObserver === "undefined" ? null : new ResizeObserver(fit);
    observer?.observe(stage);
    return () => {
      window.removeEventListener("resize", fit);
      observer?.disconnect();
    };
  }, []);

  return (
    <>
      <Dialog.Title className="scan-preview__title">
        {screenName(screen)}
      </Dialog.Title>

      {/* الجوال: للعرض بس (pointer-events: none في CSS)، فما ينضغط فيه زر يطلب من الخادم */}
      <div className="scan-preview__stage" ref={stageRef}>
        <div
          className="scan-preview__fit"
          style={{ width: PHONE.width * scale, height: PHONE.height * scale }}
        >
          <div
            className="scan-preview__phone"
            style={{ transform: `scale(${scale})` }}
          >
            <iframe
              title={t("customization.preview.frameTitle")}
              ref={frameRef}
              src={initialSrc}
              onLoad={() => {
                loadedRef.current = true;
                syncFrame(); // لو اخترت شاشة ثانية وهو لسا يتحمّل
              }}
              tabIndex={-1}
            />
          </div>
        </div>
      </div>

      {/* الأزرار من اليسار لليمين حتى بالعربي: نبدأ من «مسح ناجح» والسهم اليمين يودّي للي بعدها */}
      <div className="scan-preview__nav" dir="ltr">
        <button
          type="button"
          className="scan-preview__nav-button"
          aria-label={t("customization.preview.prev")}
          disabled={index <= 0}
          onClick={() => setScreen(screens[index - 1])}
        >
          <ArrowLeft size={22} aria-hidden="true" />
        </button>

        {/* قائمة الشاشات (نفس قائمة زر الترتيب) */}
        <Select.Root dir={i18n.dir()} value={screen} onValueChange={setScreen}>
          <Select.Trigger
            className="scan-preview__nav-button"
            aria-label={`${t("customization.preview.screenLabel")}: ${screenName(screen)}`}
          >
            <List size={22} aria-hidden="true" />
          </Select.Trigger>
          <Select.Portal>
            <Select.Content
              className="sort-menu scan-preview__menu"
              position="popper"
              side="top"
              align="center"
              sideOffset={8}
              collisionPadding={16}
            >
              <Select.Viewport className="sort-menu__list">
                {screens.map((id) => (
                  <Select.Item key={id} value={id} className="sort-menu__item">
                    <Select.ItemText>{screenName(id)}</Select.ItemText>
                    <Select.ItemIndicator className="sort-menu__check">
                      <Check size={20} strokeWidth={2.5} aria-hidden="true" />
                    </Select.ItemIndicator>
                  </Select.Item>
                ))}
              </Select.Viewport>
            </Select.Content>
          </Select.Portal>
        </Select.Root>

        <button
          type="button"
          className="scan-preview__nav-button"
          aria-label={t("customization.preview.next")}
          disabled={index >= screens.length - 1}
          onClick={() => setScreen(screens[index + 1])}
        >
          <ArrowRight size={22} aria-hidden="true" />
        </button>
      </div>
    </>
  );
}
