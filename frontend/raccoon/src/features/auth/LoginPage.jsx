// /login — auth-v5 SSO flow, starting at the email-first entry (Figma A1).
import AuthFlow from "./v5/AuthFlow";

export default function LoginPage() {
  return <AuthFlow start="entry" />;
}
