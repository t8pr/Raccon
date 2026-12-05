// Auth-v5 illustration (Figma: Auth/Shell · Illustration): the Raccon box with
// character coins and an NFC tag floating around it. Two compositions:
// "panel" for the laptop side panel (610×860) and "strip" for the phone top strip (390×250).
// Characters come from the existing avatar PNGs.
import { useId } from "react";
import { avatarImages } from "../../../shared/constants/avatarImages";
import RacconMark from "./RacconMark";

const INK = "#1B1442";
const NFC_PATHS = (
  <>
    <rect x="17.4" y="9.01" width="78" height="78" rx="16.6" transform="rotate(12 17.4 9.01)" fill="#362984" stroke={INK} strokeWidth="2" />
    <rect x="19.25" y="1.48" width="77.5" height="77.5" rx="16.35" transform="rotate(12 19.25 1.48)" fill="#fff" stroke={INK} strokeWidth="2.5" />
    <path d="M45.17 35.15C50.15 41.36 47.59 53.41 40.51 57.06" strokeWidth="4" strokeLinecap="round" stroke="#4333A5" />
    <path d="M54.99 27.42C64.23 38.96 59.48 61.34 46.34 68.12" strokeWidth="4" strokeLinecap="round" stroke="#4333A5" />
    <path d="M64.81 19.7C78.32 36.56 71.37 69.26 52.17 79.17" strokeWidth="4" strokeLinecap="round" stroke="#4333A5" />
    <circle cx="38.15" cy="45.11" r="4" fill="#337558" />
  </>
);

// One coin: dark base peeking out below, face, dashed inner ring, character.
function Coin({ cx, cy, r, rot, face, avatar }) {
  const img = r * 1.3;
  return (
    <g transform={`rotate(${rot} ${cx} ${cy})`}>
      <circle cx={cx - r * 0.02} cy={cy + r * 0.118} r={r} fill="#362984" stroke={INK} strokeWidth="2" />
      <circle cx={cx} cy={cy} r={r} fill={face} stroke={INK} strokeWidth="2.5" />
      <circle cx={cx} cy={cy} r={r * 0.8} fill="none" stroke={INK} strokeOpacity="0.25" strokeWidth="1.5" strokeDasharray="4 4" />
      <image href={avatarImages[avatar]} x={cx - img / 2} y={cy - img / 2} width={img} height={img} />
    </g>
  );
}

function Shadow({ cx, cy, rx, ry, filter }) {
  return <ellipse cx={cx} cy={cy} rx={rx} ry={ry} fill={INK} fillOpacity="0.1" filter={filter} />;
}

// avatar ids: 1 Dehem · 2 Ghamda · 3 Mento · 4 Sakhr
function PanelScene({ blur }) {
  return (
    <>
      <Shadow cx={276.5} cy={620.6} rx={102} ry={18.36} filter={blur} />
      {/* box */}
      <path d="M268 447.2L353 494.8L268 542.4L183 494.8Z" fill="#4333A5" stroke={INK} strokeWidth="2.5" strokeLinejoin="round" />
      <path d="M183 494.8L268 542.4V618.9L183 571.3Z" fill="#4333A5" stroke={INK} strokeWidth="2.5" strokeLinejoin="round" />
      <path d="M268 542.4L353 494.8V571.3L268 618.9Z" fill="#362984" stroke={INK} strokeWidth="2.5" strokeLinejoin="round" />
      <g transform="translate(271.15 488.2) rotate(45.95) translate(-20.06 -15.3)">
        <RacconMark color="#fff" width="40.12" height="30.6" />
      </g>

      <Shadow cx={183} cy={418.7} rx={36.8} ry={6.62} filter={blur} />
      <Coin cx={174.3} cy={368.5} r={46} rot={10} face="#C6ECDB" avatar={3} />

      <Shadow cx={439.2} cy={531.6} rx={32} ry={5.76} filter={blur} />
      <Coin cx={446.6} cy={472.4} r={40} rot={-12} face="#fff" avatar={4} />

      <Shadow cx={353.8} cy={300.5} rx={27.2} ry={4.9} filter={blur} />
      <Coin cx={357.2} cy={254.3} r={34} rot={-6} face="#C6ECDB" avatar={2} />

      <Shadow cx={418.2} cy={691.6} rx={40} ry={7.2} filter={blur} />
      <g transform="translate(359.9 602)">{NFC_PATHS}</g>

      <Shadow cx={109.8} cy={777.1} rx={24} ry={4.32} filter={blur} />
      <Coin cx={106.5} cy={742.6} r={30} rot={6} face="#fff" avatar={1} />
    </>
  );
}

function StripScene({ blur }) {
  return (
    <>
      <Shadow cx={175} cy={237.5} rx={63} ry={11.5} filter={blur} />
      {/* box: same as the laptop panel — purple lid with the white mark on top */}
      <path d="M169.95 131.25L222.65 160.76L169.95 190.27L117.25 160.76Z" fill="#4333A5" stroke={INK} strokeWidth="2.5" strokeLinejoin="round" />
      <path d="M117.25 160.76L169.95 190.27V237.7L117.25 208.2Z" fill="#4333A5" stroke={INK} strokeWidth="2.5" strokeLinejoin="round" />
      <path d="M169.95 190.27L222.65 160.76V208.2L169.95 237.7Z" fill="#362984" stroke={INK} strokeWidth="2.5" strokeLinejoin="round" />
      <g transform="translate(171.9 156.7) rotate(45.95) translate(-12.44 -9.49)">
        <RacconMark color="#fff" width="24.88" height="18.97" />
      </g>

      <Shadow cx={117} cy={141} rx={23} ry={4} filter={blur} />
      <Coin cx={116.5} cy={104} r={24.4} rot={10} face="#C6ECDB" avatar={3} />

      <Shadow cx={281} cy={170.5} rx={20} ry={3.5} filter={blur} />
      <Coin cx={281} cy={139} r={21} rot={-12} face="#fff" avatar={4} />

      <Shadow cx={226} cy={101} rx={17} ry={3} filter={blur} />
      <Coin cx={226} cy={75} r={18} rot={-6} face="#C6ECDB" avatar={2} />

      <Shadow cx={267} cy={230.5} rx={25} ry={4.5} filter={blur} />
      <g transform="translate(242 175) scale(0.52)">{NFC_PATHS}</g>

      <Shadow cx={70} cy={238.5} rx={15} ry={2.5} filter={blur} />
      <Coin cx={70} cy={213} r={16} rot={6} face="#fff" avatar={1} />
    </>
  );
}

export default function AuthIllustration({ variant = "panel", className = "" }) {
  const id = useId().replace(/:/g, "");
  const blurId = `auth5-blur-${id}`;
  const isStrip = variant === "strip";
  return (
    <svg
      className={className}
      viewBox={isStrip ? "0 0 390 250" : "0 0 610 860"}
      preserveAspectRatio={isStrip ? "xMidYMax meet" : "xMidYMid slice"}
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
      focusable="false"
    >
      <defs>
        <filter id={blurId} x="-50%" y="-200%" width="200%" height="500%">
          <feGaussianBlur stdDeviation={isStrip ? 3 : 5} />
        </filter>
      </defs>
      {isStrip ? <StripScene blur={`url(#${blurId})`} /> : <PanelScene blur={`url(#${blurId})`} />}
    </svg>
  );
}
