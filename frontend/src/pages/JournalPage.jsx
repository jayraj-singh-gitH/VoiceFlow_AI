import { BookOpen } from 'lucide-react';
import { PhasePlaceholder } from '../components/ui/PhasePlaceholder.jsx';

export function JournalPage() {
  return (
    <PhasePlaceholder
      icon={BookOpen}
      title="Journal"
      phaseLabel="Phase 4"
      description="Capture private thoughts, daily reflections, and meeting notes via text or voice."
      plannedFeatures={[
        'Private rich-text journal entry creation and editing',
        'Categories, tags, and chronological timestamps',
        'Fast keyword search across your own entries',
        'Voice journaling transcription in Phase 5',
        'Natural-language semantic search in Phase 6',
        'Strict user-scoped privacy guarantees',
      ]}
    />
  );
}
