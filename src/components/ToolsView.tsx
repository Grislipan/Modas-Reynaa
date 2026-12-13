'use client';

import { useState } from 'react';
import { CvuView } from './CvuView';
import { SuggestionsView } from './SuggestionsView';
import { BTN_PRIMARY_SM, BTN_SECONDARY_SM } from './ui/Primitives';
import type { IdeaFormInput } from '@/hooks/useModasReyna';
import type {
  AutoSuggestion,
  CvuInputs,
  CvuInterpretation,
  CvuResult,
  CvuScenario,
  SuggestionItem,
  ThemeMode,
  ToolsSubTab,
} from '@/types/modas-reyna';

interface ToolsViewProps {
  inputs: CvuInputs;
  cvu: CvuResult;
  interpretations: CvuInterpretation;
  scenarios: CvuScenario[];
  theme: ThemeMode;
  fmt: (v: number) => string;
  onManualChange: (patch: Partial<CvuInputs>) => void;
  onSyncReal: () => void;
  onCopyAnalysis: () => void;
  onApplyScenario: (key: CvuScenario['key']) => void;
  autoSuggestions: AutoSuggestion[];
  suggestions: SuggestionItem[];
  pendingIdeasCount: number;
  onAddIdea: (form: IdeaFormInput) => void;
  onVoteIdea: (id: string) => void;
  onToggleIdea: (id: string) => void;
  onDeleteIdea: (id: string) => void;
}

export function ToolsView({
  inputs,
  cvu,
  interpretations,
  scenarios,
  theme,
  fmt,
  onManualChange,
  onSyncReal,
  onCopyAnalysis,
  onApplyScenario,
  autoSuggestions,
  suggestions,
  pendingIdeasCount,
  onAddIdea,
  onVoteIdea,
  onToggleIdea,
  onDeleteIdea,
}: ToolsViewProps) {
  const [subTab, setSubTab] = useState<ToolsSubTab>('cvu');

  return (
    <div className="space-y-6 reyna-animate-view">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div>
          <h2 className="reyna-display text-2xl sm:text-3xl font-bold text-[var(--text-primary)]">
            Herramientas del Negocio
          </h2>
          <p className="text-sm text-[var(--text-muted)] max-w-prose leading-relaxed mt-1">
            Analiza tu punto de equilibrio con el Modelo CVU y organiza ideas para vender más.
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            aria-pressed={subTab === 'cvu'}
            className={`${subTab === 'cvu' ? BTN_PRIMARY_SM : BTN_SECONDARY_SM} min-h-[40px] px-4 whitespace-nowrap hover:opacity-95 active:opacity-90 focus-visible:ring-2 focus-visible:ring-[var(--focus)] disabled:opacity-50`}
            onClick={() => setSubTab('cvu')}
          >
            Modelo CVU
          </button>
          <button
            type="button"
            aria-pressed={subTab === 'consejos'}
            className={`${subTab === 'consejos' ? BTN_PRIMARY_SM : BTN_SECONDARY_SM} min-h-[40px] px-4 whitespace-nowrap hover:opacity-95 active:opacity-90 focus-visible:ring-2 focus-visible:ring-[var(--focus)] disabled:opacity-50`}
            onClick={() => setSubTab('consejos')}
          >
            <span>Consejos</span>
            <span
              className={`px-1.5 py-0.5 rounded-full text-xs font-semibold tabular-nums ${
                subTab === 'consejos'
                  ? 'bg-[var(--accent-foreground)]/20 text-[var(--accent-foreground)]'
                  : 'bg-[var(--accent-soft)] text-[var(--accent-soft-text)]'
              }`}
            >
              {pendingIdeasCount}
            </span>
          </button>
        </div>
      </div>

      {subTab === 'cvu' && (
        <CvuView
          inputs={inputs}
          cvu={cvu}
          interpretations={interpretations}
          scenarios={scenarios}
          theme={theme}
          fmt={fmt}
          onManualChange={onManualChange}
          onSyncReal={onSyncReal}
          onCopyAnalysis={onCopyAnalysis}
          onApplyScenario={onApplyScenario}
        />
      )}

      {subTab === 'consejos' && (
        <SuggestionsView
          autoSuggestions={autoSuggestions}
          suggestions={suggestions}
          onAddIdea={onAddIdea}
          onVoteIdea={onVoteIdea}
          onToggleIdea={onToggleIdea}
          onDeleteIdea={onDeleteIdea}
        />
      )}
    </div>
  );
}
