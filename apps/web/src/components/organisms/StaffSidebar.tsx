import { Link } from "@/components/atoms/Link";

import styles from "./StaffSidebar.module.css";

export type NavItem = {
  href: string;
  label: string;
};

type StaffSidebarProps = {
  items: readonly NavItem[];
  // The path of the open page; the item it belongs to is marked as current
  currentPath: string;
  label?: string;
};

// The item whose href is the longest prefix of the path: on /staff/loans/5
// "Phiếu mượn" (/staff/loans) is current, not "Trang chủ" (/staff)
export function findCurrentItem(
  items: readonly NavItem[],
  currentPath: string,
): NavItem | undefined {
  return items
    .filter(({ href }) => currentPath === href || currentPath.startsWith(`${href}/`))
    .reduce<NavItem | undefined>(
      (best, item) => (best === undefined || item.href.length > best.href.length ? item : best),
      undefined,
    );
}

// The menu of the staff area; screen readers hear which item is open
export function StaffSidebar({ items, currentPath, label = "Menu nhân viên" }: StaffSidebarProps) {
  const current = findCurrentItem(items, currentPath);
  return (
    <nav aria-label={label} className={styles.sidebar}>
      <ul className={styles.list}>
        {items.map((item) => (
          <li key={item.href} className={styles.item}>
            <Link
              href={item.href}
              variant="standalone"
              aria-current={item === current ? "page" : undefined}
            >
              <span className={styles.label}>{item.label}</span>
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}
