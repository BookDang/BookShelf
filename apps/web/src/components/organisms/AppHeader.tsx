import type { ReactNode } from "react";

import { Badge } from "@/components/atoms/Badge";
import { Button } from "@/components/atoms/Button";
import { Link } from "@/components/atoms/Link";

import styles from "./AppHeader.module.css";

export type AppHeaderUser = {
  name: string;
  // Already in Vietnamese, e.g. "Thủ thư"; the header does not know roles
  roleLabel?: string;
};

type AppHeaderProps = {
  homeHref: string;
  user?: AppHeaderUser;
  onSignOut?: () => void;
  isSigningOut?: boolean;
  // Extra content between the name of the app and the user, e.g. a search box
  children?: ReactNode;
};

// The bar at the top of every signed-in page (staff and member areas)
export function AppHeader({
  homeHref,
  user,
  onSignOut,
  isSigningOut = false,
  children,
}: AppHeaderProps) {
  return (
    <header className={styles.header}>
      <Link href={homeHref} variant="standalone">
        <span className={styles.brand}>BookShelf</span>
      </Link>
      {children && <div className={styles.middle}>{children}</div>}
      {user && (
        <div className={styles.user}>
          <span className={styles.name}>{user.name}</span>
          {user.roleLabel && <Badge>{user.roleLabel}</Badge>}
          {onSignOut && (
            <Button variant="ghost" size="sm" onPress={onSignOut} isPending={isSigningOut}>
              Đăng xuất
            </Button>
          )}
        </div>
      )}
    </header>
  );
}
