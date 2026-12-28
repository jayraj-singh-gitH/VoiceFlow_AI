import { Mic } from 'lucide-react';
import { PhasePlaceholder } from '../components/ui/PhasePlaceholder.jsx';

export function VoiceAssistantPage() {
  return (
    <PhasePlaceholder
      icon={Mic}
      title="AI Voice Assistant"
      phaseLabel="Phase 5"
      description="Turn natural spoken commands into structured tasks, reminders, and journal entries."
      plannedFeatures={[
        'Browser microphone capture with recording timer & waveform',
        'Backend Whisper-compatible speech-to-text transcription',
        'LLM intent extraction supporting multiple tasks per command',
        'Timezone-aware date parsing without inventing missing details',
        'Editable confirmation review before anything is saved',
      ]}
    />
  );
}
