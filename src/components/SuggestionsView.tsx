'use client';

import { useMemo, useState } from 'react';
import {
  AlertTriangle,
  Camera,
  Check,
  Heart,
  Lightbulb,
  Rocket,
  RotateCcw,
  Star,
  Target,
  X,
} from 'lucide-react';
import {
  BTN_DANGER_SM,
  BTN_PRIMARY,
  BTN_SECONDARY_SM,
  FIELD_INPUT,
  FIELD_SELECT,
  FIELD_TEXTAREA,
} from './ui/Primitives';
import type { IdeaFormInput } from '@/hooks/useModasReyna';
import type { AutoSuggestion, SuggestionItem } from '@/types/modas-reyna';

interface SuggestionsViewProps {
  autoSuggestions: AutoSuggestion[];
  suggestions: SuggestionItem[];
  onAddIdea: (form: IdeaFormInput) => void;
  onVoteIdea: (id: string) => void;
  onToggleIdea: (id: string) => void;
  onDeleteIdea: (id: string) => void;
}

function renderTipIcon(iconKey: AutoSuggestion['iconKey']) {
  switch (iconKey) {
    case 'target':
      return <Target className="w-4 h-4 text-[var(--accent)] shrink-0" aria-hidden="true" />;
    case 'rocket':
      return <Rocket className="w-4 h-4 text-[var(--accent)] shrink-0" aria-hidden="true" />;
    case 'star':
      return <Star className="w-4 h-4 text-[var(--accent)] shrink-0" aria-hidden="true" />;
    case 'alert':
      return <AlertTriangle className="w-4 h-4 text-[var(--warning)] shrink-0" aria-hidden="true" />;
    case 'camera':
      return <Camera className="w-4 h-4 text-[var(--accent)] shrink-0" aria-hidden="true" />;
    default:
      return <Lightbulb className="w-4 h-4 text-[var(--accent)] shrink-0" aria-hidden="true" />;
  }
}

export function SuggestionsView({
  autoSuggestions,
  suggestions,
  onAddIdea,
  onVoteIdea,
  onToggleIdea,
  onDeleteIdea,
}: SuggestionsViewProps) {
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState('Ventas y Promos');
  const [notes, setNotes] = useState('');

  const sortedIdeas = useMemo(
    () =>
      [...suggestions].sort((a, b) => Number(a.done) - Number(b.done) || b.votes - a.votes),
    [suggestions]
  );

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!title.trim()) return;
    onAddIdea({ title, category, notes });
    setTitle('');
    setNotes('');
  }

  return (
    <section className="space-y-6">
      <div>
        <h2 className="reyna-display text-2xl sm:text-3xl font-bold text-[var(--text-primary)]">
          Consejos e Ideas para Vender Más
        </h2>
        <p className="text-sm text-[var(--text-muted)] max-w-prose leading-relaxed mt-1">
          Diagnóstico automático de tu tienda y espacio para guardar tus estrategias.
        </p>
      </div>

      <div className="p-6 rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-1)] space-y-4">
        <div>
          <h3 className="text-base font-medium">Diagnóstico automático de tu boutique</h3>
          <p className="text-xs text-[var(--text-muted)] max-w-prose leading-relaxed">
            Se actualiza solo cuando registras ventas, cambias precios o sumas gastos.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {autoSuggestions.map((tip) => (
            <div
              key={tip.title}
              className="p-4 rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-elevated)] space-y-1.5"
            >
              <div className="flex items-center gap-2">
                {renderTipIcon(tip.iconKey)}
                <h4 className="text-sm font-semibold">{tip.title}</h4>
              </div>
              <p className="text-xs sm:text-sm text-[var(--text-muted)] max-w-prose leading-relaxed">
                {tip.body}
              </p>
            </div>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-5 p-6 rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-1)] space-y-4">
          <h3 className="text-base font-medium">Anotar nueva idea o mejora</h3>
          <form onSubmit={handleSubmit} className="space-y-3">
            <div>
              <label htmlFor="sug-title" className="block text-xs font-medium text-[var(--text-muted)] mb-1">
                Idea concreta
              </label>
              <input
                id="sug-title"
                type="text"
                required
                value={title}
                aria-label="Idea concreta"
                placeholder="Ej. Armar combos de 2 playeras con descuento"
                className={`${FIELD_INPUT} hover:opacity-95 active:opacity-90 focus-visible:ring-2 focus-visible:ring-[var(--focus)] disabled:opacity-50`}
                onChange={(e) => setTitle(e.target.value)}
              />
            </div>
            <div>
              <label htmlFor="sug-cat" className="block text-xs font-medium text-[var(--text-muted)] mb-1">
                Categoría
              </label>
              <select
                id="sug-cat"
                value={category}
                aria-label="Categoría de la idea"
                className={`${FIELD_SELECT} hover:opacity-95 active:opacity-90 focus-visible:ring-2 focus-visible:ring-[var(--focus)] disabled:opacity-50`}
                onChange={(e) => setCategory(e.target.value)}
              >
                <option value="Ventas y Promos">Ventas y Promos</option>
                <option value="Proveedores y Costos">Proveedores y Costos</option>
                <option value="Redes Sociales">Redes Sociales</option>
                <option value="Atención a Clientes">Atención a Clientes</option>
              </select>
            </div>
            <div>
              <label htmlFor="sug-notes" className="block text-xs font-medium text-[var(--text-muted)] mb-1">
                Detalles (opcional)
              </label>
              <textarea
                id="sug-notes"
                rows={3}
                value={notes}
                aria-label="Detalles de la idea"
                placeholder="¿Cómo ayudaría a subir tus ganancias?"
                className={`${FIELD_TEXTAREA} hover:opacity-95 active:opacity-90 focus-visible:ring-2 focus-visible:ring-[var(--focus)] disabled:opacity-50`}
                onChange={(e) => setNotes(e.target.value)}
              />
            </div>
            <button type="submit" className={`${BTN_PRIMARY} w-full hover:opacity-95 active:opacity-90 focus-visible:ring-2 focus-visible:ring-[var(--focus)] disabled:opacity-50`}>
              Guardar Idea
            </button>
          </form>
        </div>

        <div className="lg:col-span-7 p-6 rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-1)] space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-base font-medium">Lista de ideas del negocio</h3>
            <span className="text-xs font-medium text-[var(--text-muted)] tabular-nums">
              {sortedIdeas.length} ideas
            </span>
          </div>

          {sortedIdeas.length === 0 ? (
            <p className="py-6 text-center text-xs text-[var(--text-muted)] max-w-prose mx-auto leading-relaxed">
              Aún no has guardado ideas. Anota la primera en el formulario de la izquierda.
            </p>
          ) : (
            <div className="divide-y divide-[var(--border-subtle)] border-y border-[var(--border-subtle)]">
              {sortedIdeas.map((item) => (
                <div
                  key={item.id}
                  className={`py-3.5 flex items-start justify-between gap-3 ${
                    item.done ? 'opacity-70' : ''
                  }`}
                >
                  <div className="space-y-1 min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="px-2.5 py-0.5 rounded-full text-xs font-medium bg-[var(--accent-soft)] text-[var(--accent-soft-text)]">
                        {item.category}
                      </span>
                      {item.done && (
                        <span className="px-2.5 py-0.5 rounded-full text-xs font-medium bg-[var(--success-soft)] text-[var(--success)]">
                          Aplicada
                        </span>
                      )}
                    </div>
                    <p
                      className={`text-sm font-semibold max-w-prose leading-snug ${
                        item.done ? 'line-through text-[var(--text-muted)]' : ''
                      }`}
                    >
                      {item.title}
                    </p>
                    {item.notes && (
                      <p className="text-xs text-[var(--text-muted)] max-w-prose leading-relaxed">
                        {item.notes}
                      </p>
                    )}
                  </div>

                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      aria-label={`Dar voto a idea ${item.title}`}
                      className={`${BTN_SECONDARY_SM} tabular-nums hover:opacity-95 active:opacity-90 focus-visible:ring-2 focus-visible:ring-[var(--focus)] disabled:opacity-50`}
                      onClick={() => onVoteIdea(item.id)}
                    >
                      <Heart
                        className="w-3.5 h-3.5 text-[var(--accent)] fill-[var(--accent)]"
                        aria-hidden="true"
                      />
                      <span>{item.votes}</span>
                    </button>
                    <button
                      type="button"
                      aria-label={item.done ? 'Reabrir idea' : 'Marcar como aplicada'}
                      className={`${BTN_SECONDARY_SM} w-9 px-0 hover:opacity-95 active:opacity-90 focus-visible:ring-2 focus-visible:ring-[var(--focus)] disabled:opacity-50`}
                      onClick={() => onToggleIdea(item.id)}
                    >
                      {item.done ? (
                        <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                      ) : (
                        <Check className="w-4 h-4" aria-hidden="true" />
                      )}
                    </button>
                    <button
                      type="button"
                      aria-label={`Eliminar idea ${item.title}`}
                      className={`${BTN_DANGER_SM} w-9 px-0 hover:opacity-95 active:opacity-90 focus-visible:ring-2 focus-visible:ring-[var(--focus)] disabled:opacity-50`}
                      onClick={() => onDeleteIdea(item.id)}
                    >
                      <X className="w-4 h-4" aria-hidden="true" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
