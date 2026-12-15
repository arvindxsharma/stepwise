import { HeartHandshake } from 'lucide-react';
import { Dialog } from '../../ui/Dialog';

export function HelpDialog({ open, onClose, workerName }: { open: boolean; onClose: () => void; workerName: string }) {
  return (
    <Dialog open={open} onClose={onClose} labelledBy="help-title" describedBy="help-text" className="help-dialog">
      <div className="dialog-body help-body">
        <div className="help-mark" aria-hidden="true">
          <HeartHandshake />
        </div>
        <h2 id="help-title">{workerName} can help you.</h2>
        <div id="help-text" className="help-text">
          <p>It is OK to stop for a moment.</p>
          <p>Call {workerName}, or show this screen to someone near you.</p>
          <p>Your place is saved. Nothing is lost.</p>
        </div>
        <button className="btn btn-primary help-close" onClick={onClose} autoFocus>
          I am OK now
        </button>
      </div>
    </Dialog>
  );
}
