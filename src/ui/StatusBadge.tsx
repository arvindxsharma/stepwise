import { CircleCheck, CircleDashed, CircleDot } from 'lucide-react';

export type DayStatus = 'new' | 'progress' | 'done';

const LABELS: Record<DayStatus, string> = { new: 'Not started', progress: 'In progress', done: 'Done' };

export function StatusBadge({ status, detail }: { status: DayStatus; detail?: string }) {
  const Icon = status === 'done' ? CircleCheck : status === 'progress' ? CircleDot : CircleDashed;
  return (
    <span className={`status status-${status}`}>
      <Icon aria-hidden="true" strokeWidth={2.5} />
      <span>
        {LABELS[status]}
        {detail ? <span className="status-detail">, {detail}</span> : null}
      </span>
    </span>
  );
}
