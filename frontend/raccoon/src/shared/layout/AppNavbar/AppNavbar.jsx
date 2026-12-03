import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useTranslation } from "react-i18next";
import Navbar from "../Navbar/Navbar";
import ProfileMenu from "../ProfileMenu/ProfileMenu";
import { useAuth } from "../../auth/AuthContext";
import { logoutUser } from "../../api/authApi";
import Mark from "../../../assets/Mark.png";
import { avatarImages } from "../../constants/avatarImages";
import {
  House,
  FlaskConical,
  ShoppingBag,
  SlidersHorizontal,
  Users,
  ChartColumn,
} from "lucide-react";

const userPages = [
  { labelKey: "nav.home", to: "/home", end: true, icon: House },
  { labelKey: "nav.packages", to: "/packages", icon: FlaskConical },
  { labelKey: "nav.store", to: "/store", icon: ShoppingBag },
];

const navigationByRole = {
  user: userPages,
  admin: [
    ...userPages,
    {
      labelKey: "nav.adminExperiences",
      to: "/admin/experiences",
      icon: SlidersHorizontal,
<<<<<<< Updated upstream
    },
    { labelKey: "nav.adminUsers", to: "/admin/users", icon: Users },
=======
      admin: true,
    },
    {
      labelKey: "nav.adminUsers",
      to: "/admin/users",
      icon: Users,
      admin: true,
    },
>>>>>>> Stashed changes
    {
      labelKey: "nav.adminAnalytics",
      to: "/admin/analytics",
      icon: ChartColumn,
<<<<<<< Updated upstream
=======
      admin: true,
>>>>>>> Stashed changes
    },
  ],
};

export default function AppNavbar({ title }) {
  const { t } = useTranslation();
  const { user, clearSession } = useAuth();
  const navigate = useNavigate();
  const [logoutError, setLogoutError] = useState("");

  const [isLoggingOut, setIsLoggingOut] = useState(false);
  const avatarId = Number(user?.avatar_id);
  const avatarSrc = avatarImages[avatarId] ?? avatarImages[1];
  const navigationItems = (
    user?.role === "admin" ? navigationByRole.admin : navigationByRole.user
  ).map(({ labelKey, ...item }) => ({ ...item, label: t(labelKey) }));

  async function handleLogout() {
    if (isLoggingOut) return;

    setIsLoggingOut(true);
    setLogoutError("");

    try {
      await logoutUser();

      clearSession();
      navigate("/login", { replace: true });
    } catch {
      setLogoutError(t("nav.logoutError"));
    } finally {
      setIsLoggingOut(false);
    }
  }

  return (
    <>
      <Navbar
        logo={Mark}
        items={navigationItems}
        title={title}
        user={{
          name: user?.name || t("profileMenu.myAccount"),
          avatarSrc,
          onLogout: handleLogout,
          isLoggingOut,
        }}
        account={
          <ProfileMenu
            accountPath="/profile" // in profile icon if press حسابي  will Route u in profile page
            name={user?.name || t("profileMenu.myAccount")}
            username={user?.username}
            avatarSrc={avatarSrc}
            onLogout={handleLogout}
            isLoggingOut={isLoggingOut}
          />
        }
      />

      {logoutError && <p role="alert">{logoutError}</p>}
    </>
  );
}
