import { useState } from "react";
import { Link, NavLink } from "react-router-dom";
import { Dialog, VisuallyHidden } from "radix-ui";
import { LogOut, Menu, X } from "lucide-react";
import { useTranslation } from "react-i18next";
import LanguageSwitcher from "../../ui/LanguageSwitcher/LanguageSwitcher";
import overlayStyles from "../../ui/ConfirmDialog/ConfirmDialog.module.css";

export default function MobileMenu({ items, user }) {
  const { t, i18n } = useTranslation();
  const [open, setOpen] = useState(false);
  const close = () => setOpen(false);
  const userLinks = items.filter((item) => !item.admin);
  const adminLinks = items.filter((item) => item.admin);

  const renderLink = ({ to, end, label, icon: Icon }) => (
    <NavLink
      key={to}
      to={to}
      end={end}
      onClick={close}
      className={({ isActive }) =>
        `mobile-menu__link${isActive ? " mobile-menu__link--active" : ""}`
      }
    >
      {Icon && <Icon size={26} strokeWidth={1.6} aria-hidden="true" />}
      {label}
    </NavLink>
  );

  return (
    <Dialog.Root open={open} onOpenChange={setOpen}>
      <Dialog.Trigger
        className="mobile-menu__burger"
        aria-label={t("nav.openMenu")}
      >
        <Menu size={28} aria-hidden="true" />
      </Dialog.Trigger>

      <Dialog.Portal>
        <Dialog.Overlay className={overlayStyles.overlay} />
        <Dialog.Content
          className="mobile-menu"
          dir={i18n.dir()}
          aria-describedby={undefined}
        >
          <VisuallyHidden.Root asChild>
            <Dialog.Title>{t("nav.menuTitle")}</Dialog.Title>
          </VisuallyHidden.Root>

          <Dialog.Close
            className="mobile-menu__close"
            aria-label={t("nav.closeMenu")}
          >
            <X size={30} aria-hidden="true" />
          </Dialog.Close>

          {/* الصورة والاسم: يودّي للملف الشخصي */}
          <Link to="/profile" onClick={close} className="mobile-menu__profile">
            <img src={user.avatarSrc} alt="" />
            <span>
              <strong>
                <bdi>{user.name}</bdi>
              </strong>
              <small>{t("nav.viewProfile")}</small>
            </span>
          </Link>

          <hr className="mobile-menu__divider" />
          <nav className="mobile-menu__links" aria-label={t("nav.mainNav")}>
            {userLinks.map(renderLink)}
          </nav>

          {adminLinks.length > 0 && (
            <>
              <hr className="mobile-menu__divider" />
              <nav
                className="mobile-menu__links"
                aria-label={t("nav.adminNav")}
              >
                {adminLinks.map(renderLink)}
              </nav>
            </>
          )}

          {/* اللغة وتسجيل الخروج: كانت في قائمة الحساب، وهي مخفية في الجوال */}
          <div className="mobile-menu__footer">
            <LanguageSwitcher />
            <button
              type="button"
              className="mobile-menu__link mobile-menu__link--danger"
              disabled={user.isLoggingOut}
              onClick={user.onLogout}
            >
              <LogOut size={24} strokeWidth={1.6} aria-hidden="true" />
              {user.isLoggingOut
                ? t("profileMenu.loggingOut")
                : t("profileMenu.logout")}
            </button>
          </div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
