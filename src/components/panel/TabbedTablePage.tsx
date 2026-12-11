import { PageHeading } from "@/components/ui/Card";
import { DataTable, type TableColumn } from "@/components/ui/Table";
import { SubNavTabs } from "@/components/ui/SubNavTabs";

export interface TableTab {
  slug: string;
  label: string;
  badge?: string;
  columns: (TableColumn | string)[];
  rows: Record<string, string>[];
  note?: string;
  searchable?: boolean;
  searchPlaceholder?: string;
  renderRowActions?: (row: Record<string, string>, index: number) => React.ReactNode;
  onRowClick?: (row: Record<string, string>, index: number) => void;
  activeRowKey?: string;
  rowKey?: (row: Record<string, string>, index: number) => string;
  emptyMessage?: string;
  extra?: React.ReactNode;
}

export function TabbedTablePage({
  title,
  subtitle,
  basePath,
  tabs,
  activeSlug,
  headerActions,
}: {
  title: string;
  subtitle?: string;
  basePath: string;
  tabs: TableTab[];
  activeSlug?: string;
  headerActions?: React.ReactNode;
}) {
  const active = tabs.find((t) => t.slug === activeSlug) ?? tabs[0];

  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-start justify-between gap-4">
        <PageHeading title={title} subtitle={subtitle} />
        {headerActions}
      </div>
      {tabs.length > 1 ? (
        <SubNavTabs
          basePath={basePath}
          items={tabs.map((t) => ({ slug: t.slug, label: t.label, badge: t.badge }))}
        />
      ) : null}
      {active.note ? (
        <p className="rounded-lg bg-warning-bg-strong px-3 py-2 text-xs font-medium text-warning-text">
          {active.note}
        </p>
      ) : null}
      {active.extra}
      <DataTable
        columns={active.columns}
        rows={active.rows}
        searchable={active.searchable}
        searchPlaceholder={active.searchPlaceholder}
        renderRowActions={active.renderRowActions}
        onRowClick={active.onRowClick}
        activeRowKey={active.activeRowKey}
        rowKey={active.rowKey}
        emptyMessage={active.emptyMessage}
      />
    </div>
  );
}
