import { useCallback, useRef, useState } from 'react';
import { AlertTriangle } from 'lucide-react';
import { Modal } from './ui.jsx';
import { ConfirmContext } from '../context/confirmContext.js';

export default function ConfirmProvider({ children }) {
  const [dialog, setDialog] = useState(null);
  const resultRef = useRef(false);

  const confirm = useCallback((options) => new Promise((resolve) => {
    resultRef.current = false;
    setDialog({ confirmLabel: 'Eliminar', danger: true, ...options, resolve });
  }), []);

  const handleClose = useCallback(() => {
    setDialog((current) => {
      current?.resolve(resultRef.current);
      return null;
    });
  }, []);

  return (
    <ConfirmContext.Provider value={confirm}>
      {children}
      {dialog && (
        <Modal
          title={dialog.title}
          onClose={handleClose}
          width={420}
          footer={(close) => (
            <>
              <button type="button" className="btn btn-soft" onClick={close}>Cancelar</button>
              <button
                type="button"
                autoFocus
                className={`btn ${dialog.danger ? 'btn-danger' : 'btn-primary'} push-right`}
                onClick={() => { resultRef.current = true; close(); }}
              >
                {dialog.confirmLabel}
              </button>
            </>
          )}
        >
          <div className="confirm-body">
            {dialog.danger && <span className="confirm-icon"><AlertTriangle size={20} /></span>}
            <div>
              <p>{dialog.message}</p>
              {dialog.danger && <small>Esta acción no se puede deshacer.</small>}
            </div>
          </div>
        </Modal>
      )}
    </ConfirmContext.Provider>
  );
}
