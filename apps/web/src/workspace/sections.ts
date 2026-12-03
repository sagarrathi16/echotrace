import { BookOpen, Flame, FlaskConical, GitCompareArrows, LayoutDashboard, ListTree, Radar, ScrollText } from 'lucide-react';
import type { WorkspaceSection } from './Shell';

/** The areas of the dashboard, in page order. The ids match the `Area` ids in App. */
export const WS_SECTIONS: readonly WorkspaceSection[] = [
  { id: 'ws-overview', label: 'Overview', Icon: LayoutDashboard },
  { id: 'ws-program', label: 'Program', Icon: FlaskConical },
  { id: 'ws-code', label: 'Code and sonar', Icon: Radar },
  { id: 'ws-flame', label: 'Flame view', Icon: Flame },
  { id: 'ws-tree', label: 'Call tree', Icon: ListTree },
  { id: 'ws-compare', label: 'Compare', Icon: GitCompareArrows },
  { id: 'ws-transcript', label: 'Transcript', Icon: ScrollText },
  { id: 'ws-guide', label: 'Guide', Icon: BookOpen },
];
