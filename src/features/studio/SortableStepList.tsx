import {
  DndContext, KeyboardSensor, PointerSensor, closestCenter, useSensor, useSensors, type DragEndEvent, type Announcements,
} from '@dnd-kit/core';
import { SortableContext, arrayMove, sortableKeyboardCoordinates, useSortable, verticalListSortingStrategy } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { ArrowDown, ArrowUp, GripVertical, Mic, ShieldAlert, Timer, TriangleAlert } from 'lucide-react';
import type { ReactNode } from 'react';
import type { Step } from '../../data/types';
import { MediaImage } from '../../ui/MediaImage';

interface Props {
  steps: Step[];
  selectedId: string | null;
  onSelect: (id: string) => void;
  onReorder: (orderedIds: string[], movedId: string, newIndex: number) => void;
  renderEditor: (step: Step, index: number) => ReactNode;
}

const label = (s: Step | undefined) => (s?.title.trim() ? s.title : 'Untitled step');

/** Steps reorder three ways: pointer drag, keyboard drag on the handle, and Move up / Move down buttons. */
export function SortableStepList({ steps, selectedId, onSelect, onReorder, renderEditor }: Props) {
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  );
  const ids = steps.map((s) => s.id);
  const pos = (id: string | number) => ids.indexOf(String(id)) + 1;
  const byId = (id: string | number) => steps.find((s) => s.id === String(id));

  const announcements: Announcements = {
    onDragStart: ({ active }) => `Picked up step ${pos(active.id)}, ${label(byId(active.id))}.`,
    onDragOver: ({ active, over }) => (over ? `${label(byId(active.id))} is over position ${pos(over.id)} of ${steps.length}.` : `${label(byId(active.id))} is not over a position.`),
    onDragEnd: ({ active, over }) => (over ? `Moved ${label(byId(active.id))} to position ${pos(over.id)} of ${steps.length}.` : `${label(byId(active.id))} was dropped.`),
    onDragCancel: ({ active }) => `Moving cancelled. ${label(byId(active.id))} is back at position ${pos(active.id)}.`,
  };

  const onDragEnd = ({ active, over }: DragEndEvent) => {
    if (!over || active.id === over.id) return;
    const from = ids.indexOf(String(active.id));
    const to = ids.indexOf(String(over.id));
    onReorder(arrayMove(ids, from, to), String(active.id), to);
  };

  const move = (index: number, dir: -1 | 1) => {
    const to = index + dir;
    if (to < 0 || to >= ids.length) return;
    onReorder(arrayMove(ids, index, to), ids[index], to);
  };

  return (
    <DndContext
      sensors={sensors}
      collisionDetection={closestCenter}
      onDragEnd={onDragEnd}
      accessibility={{
        announcements,
        screenReaderInstructions: {
          draggable: 'To move this step, press Space or Enter. Use the up and down arrow keys to move it, then press Space or Enter to drop it, or Escape to cancel.',
        },
      }}
    >
      <SortableContext items={ids} strategy={verticalListSortingStrategy}>
        <ol className="step-list" role="list">
          {steps.map((s, i) => (
            <SortableStep key={s.id} step={s} index={i} total={steps.length} selected={s.id === selectedId} onSelect={() => onSelect(s.id)} onMove={(d) => move(i, d)}>
              {s.id === selectedId ? renderEditor(s, i) : null}
            </SortableStep>
          ))}
        </ol>
      </SortableContext>
    </DndContext>
  );
}

function SortableStep({ step, index, total, selected, onSelect, onMove, children }: {
  step: Step; index: number; total: number; selected: boolean; onSelect: () => void; onMove: (d: -1 | 1) => void; children: ReactNode;
}) {
  const { attributes, listeners, setNodeRef, setActivatorNodeRef, transform, transition, isDragging } = useSortable({ id: step.id });
  const style = { transform: CSS.Transform.toString(transform), transition };
  const missing = !step.title.trim() || !step.altText.trim();
  return (
    <li ref={setNodeRef} style={style} className={`step-row${selected ? ' selected' : ''}${isDragging ? ' dragging' : ''}`}>
      <div className="step-row-head">
        <button
          type="button"
          ref={setActivatorNodeRef}
          className="btn btn-quiet btn-sm btn-icon drag-handle"
          aria-label={`Drag to reorder step ${index + 1}, ${label(step)}`}
          {...attributes}
          {...listeners}
        >
          <GripVertical aria-hidden="true" />
        </button>
        <button type="button" className="step-row-main" onClick={onSelect} aria-expanded={selected} aria-controls={`step-editor-${step.id}`}>
          <span className="step-num" aria-hidden="true">{index + 1}</span>
          <MediaImage id={step.imageId} alt="" decorative className="step-thumb" />
          <span className="step-row-text">
            <span className="step-row-title">
              <span className="visually-hidden">Step {index + 1}: </span>
              {label(step)}
            </span>
            <span className="step-flags">
              {missing ? <span className="flag flag-warn"><TriangleAlert aria-hidden="true" />Needs details</span> : null}
              {step.audioId ? <span className="flag"><Mic aria-hidden="true" />Voice</span> : null}
              {step.timerSeconds ? <span className="flag"><Timer aria-hidden="true" />Timer</span> : null}
              {step.safetyNote ? <span className="flag"><ShieldAlert aria-hidden="true" />Safety</span> : null}
            </span>
          </span>
        </button>
        <div className="step-move">
          <button type="button" className="btn btn-quiet btn-sm btn-icon" onClick={() => onMove(-1)} disabled={index === 0} aria-label={`Move step ${index + 1} up`}>
            <ArrowUp aria-hidden="true" />
          </button>
          <button type="button" className="btn btn-quiet btn-sm btn-icon" onClick={() => onMove(1)} disabled={index === total - 1} aria-label={`Move step ${index + 1} down`}>
            <ArrowDown aria-hidden="true" />
          </button>
        </div>
      </div>
      {children}
    </li>
  );
}
