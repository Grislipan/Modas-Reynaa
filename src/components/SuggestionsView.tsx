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
      return <Target className="w-5 h-5" aria-hidden="true" />;
    case 'rocket':
      return <Rocket className="w-5 h-5" aria-hidden="true" />;
    case 'star':
      return <Star className="w-5 h-5" aria-hidden="true" />;
    case 'alert':
      return <AlertTriangle className="w-5 h-5" aria-hidden="true" />;
    case 'camera':
      return <Camera className="w-5 h-5" aria-hidden="true" />;
    default:
      return <Lightbulb className="w-5 h-5" aria-hidden="true" />;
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
        <h2 className="text-2xl font-extrabold tracking-tight">
          Consejos e Ideas para Vender Más
        </h2>
        <p className="text-sm mr-text-secondary">
          Diagnóstico automático de tu tienda y espacio para guardar tus estrategias.
        </p>
      </div>

      <div className="p-6 rounded-3xl mr-card space-y-4">
        <div>
          <h3 className="text-base font-extrabold">Diagnóstico inteligente de tu boutique</h3>
          <p className="text-xs mr-text-secondary">
            Se actualiza solo cuando registras ventas, cambias precios o sumas gastos.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {autoSuggestions.map((tip) => (
            <div key={tip.title} className="p-4 rounded-2xl mr-subtle flex gap-3">
              <div className="w-10 h-10 rounded-xl mr-badge-brand flex items-center justify-center shrink-0">
                {renderTipIcon(tip.iconKey)}
              </div>
              <div className="space-y-1">
                <h4 className="text-sm font-extrabold">{tip.title}</h4>
                <p className="text-xs sm:text-sm mr-text-secondary leading-relaxed">{tip.body}</p>
              </div>
            </div>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-5 p-6 rounded-3xl mr-card space-y-4">
          <h3 className="text-base font-extrabold">Anotar nueva idea o mejora</h3>
          <form onSubmit={handleSubmit} className="space-y-3">
            <div>
              <label htmlFor="sug-title" className="block text-xs font-bold mr-text-secondary mb-1">
                Idea concreta
              </label>
              <input
                id="sug-title"
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Ej. Armar combos de 2 playeras con descuento"
                className="w-full px-3.5 py-2.5 rounded-xl mr-input text-sm"
              />
            </div>
            <div>
              <label htmlFor="sug-cat" className="block text-xs font-bold mr-text-secondary mb-1">
                Categoría
              </label>
              <select
                id="sug-cat"
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl mr-input text-sm font-semibold"
              >
                <option value="Ventas y Promos">Ventas y Promos</option>
                <option value="Proveedores y Costos">Proveedores y Costos</option>
                <option value="Redes Sociales">Redes Sociales</option>
                <option value="Atención a Clientes">Atención a Clientes</option>
              </select>
            </div>
            <div>
              <label htmlFor="sug-notes" className="block text-xs font-bold mr-text-secondary mb-1">
                Detalles (opcional)
              </label>
              <textarea
                id="sug-notes"
                rows={3}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="¿Cómo ayudaría a subir tus ganancias?"
                className="w-full px-3.5 py-2.5 rounded-xl mr-input text-sm"
              />
            </div>
            <button
              type="submit"
              className="w-full py-3 min-h-[44px] rounded-2xl mr-btn-primary text-sm font-bold cursor-pointer"
            >
              Guardar Idea
            </button>
          </form>
        </div>

        <div className="lg:col-span-7 p-6 rounded-3xl mr-card space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-base font-extrabold">Lista de ideas del negocio</h3>
            <span className="text-xs font-bold mr-text-secondary">{sortedIdeas.length} ideas</span>
          </div>

          {sortedIdeas.length === 0 ? (
            <p className="py-6 text-center text-xs mr-text-secondary">
              Aún no has guardado ideas. ¡Anota la primera a la izquierda!
            </p>
          ) : (
            <div className="space-y-3">
              {sortedIdeas.map((item) => (
                <div
                  key={item.id}
                  className={`p-4 rounded-2xl mr-subtle flex items-start justify-between gap-3 ${
                    item.done ? 'opacity-70' : ''
                  }`}
                >
                  <div className="space-y-1 min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="px-2.5 py-0.5 rounded-full text-[10px] font-extrabold mr-badge-brand">
                        {item.category}
                      </span>
                      {item.done && (
                        <span className="px-2 py-0.5 rounded-full text-[10px] font-extrabold bg-emerald-100 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300">
                          Aplicada
                        </span>
                      )}
                    </div>
                    <p
                      className={`text-sm font-bold ${
                        item.done ? 'line-through mr-text-secondary' : ''
                      }`}
                    >
                      {item.title}
                    </p>
                    {item.notes && <p className="text-xs mr-text-secondary">{item.notes}</p>}
                  </div>

                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => onVoteIdea(item.id)}
                      aria-label={`Dar voto a idea ${item.title}`}
                      className="px-2.5 py-1.5 min-h-[36px] rounded-xl mr-btn-secondary text-xs font-bold inline-flex items-center gap-1 cursor-pointer"
                    >
                      <Heart className="w-3.5 h-3.5 text-pink-500 fill-pink-500" aria-hidden="true" />
                      <span>{item.votes}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => onToggleIdea(item.id)}
                      aria-label={item.done ? 'Reabrir idea' : 'Marcar como aplicada'}
                      className="w-9 h-9 rounded-xl mr-btn-secondary text-xs font-bold flex items-center justify-center cursor-pointer"
                    >
                      {item.done ? (
                        <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                      ) : (
                        <Check className="w-4 h-4" aria-hidden="true" />
                      )}
                    </button>
                    <button
                      type="button"
                      onClick={() => onDeleteIdea(item.id)}
                      aria-label={`Eliminar idea ${item.title}`}
                      className="w-9 h-9 rounded-xl mr-text-secondary hover:text-rose-600 flex items-center justify-center cursor-pointer"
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
