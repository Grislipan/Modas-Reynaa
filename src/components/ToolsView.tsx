'use client';

import { useState } from 'react';
import { CvuView } from './CvuView';
import { SuggestionsView } from './SuggestionsView';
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
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-2xl font-extrabold tracking-tight">Herramientas del Negocio</h2>
          <p className="text-sm mr-text-secondary">
            Analiza tu punto de equilibrio con el Modelo CVU y organiza ideas para vender más.
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => setSubTab('cvu')}
            className={`px-4 py-2.5 min-h-[42px] rounded-2xl text-xs font-bold transition cursor-pointer whitespace-nowrap ${
              subTab === 'cvu' ? 'mr-btn-primary' : 'mr-btn-secondary'
            }`}
          >
            Modelo CVU
          </button>
          <button
            type="button"
            onClick={() => setSubTab('consejos')}
            className={`px-4 py-2.5 min-h-[42px] rounded-2xl text-xs font-bold transition cursor-pointer inline-flex items-center gap-1.5 whitespace-nowrap ${
              subTab === 'consejos' ? 'mr-btn-primary' : 'mr-btn-secondary'
            }`}
          >
            Consejos
            <span className="px-1.5 py-0.5 rounded-full text-[10px] font-extrabold bg-fuchsia-600/20 text-current">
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
