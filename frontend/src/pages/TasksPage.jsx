import { CheckSquare } from 'lucide-react';
import { PhasePlaceholder } from '../components/ui/PhasePlaceholder.jsx';

export function TasksPage() {
  return (
    <PhasePlaceholder
      icon={CheckSquare}
      title="Tasks"
      phaseLabel="Phase 4"
      description="Create, prioritize, organize, and track your daily tasks with MongoDB persistence."
      plannedFeatures={[
        'Full create, edit, complete, and delete workflows',
        'Due date, due time, category, and priority levels',
        'Status tracking: Pending, In Progress, and Completed',
        'Filtering by priority/status, sorting by deadline, and search',
        'Voice-to-task creation with editable confirmation in Phase 5',
        'Strict per-user data isolation in MongoDB',
      ]}
    />
  );
}
