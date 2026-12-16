import { FilterTabs } from "./AdminUI";

const TABS = [
  { key: "program", label: "Program", href: "/admin/stats" },
  { key: "members", label: "New vs existing", href: "/admin/stats/members" },
] as const;

export function StatsTabs({ current }: { current: (typeof TABS)[number]["key"] }) {
  return (
    <FilterTabs
      label="Stats views"
      items={TABS.map((tab) => ({ label: tab.label, href: tab.href, current: tab.key === current }))}
    />
  );
}
