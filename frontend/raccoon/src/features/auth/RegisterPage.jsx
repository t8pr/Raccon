// /register — auth-v5 SSO flow, starting at "Register 1 · About you" (Figma C1).
import AuthFlow from "./v5/AuthFlow";

export default function RegisterPage() {
  return <AuthFlow start="register" />;
}
