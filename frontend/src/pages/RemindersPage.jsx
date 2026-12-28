import { Bell } from 'lucide-react';
import { PhasePlaceholder } from '../components/ui/PhasePlaceholder.jsx';

export function RemindersPage() {
  return (
    <PhasePlaceholder
      icon={Bell}
      title="Reminders"
      phaseLabel="Phase 4"
      description="Schedule time-sensitive reminders backed by server-side status tracking."
      plannedFeatures={[
        'Create reminders with exact dates and times',
        'Upcoming and overdue reminder classification',
        'Mark reminders completed or reschedule them',
        'Backend scheduled polling (not dependent on browser timers)',
        'Natural-language reminder creation via AI in Phase 5',
      ]}
    />
  );
}
