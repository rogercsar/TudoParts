import React, { createContext, useContext, useState, useCallback, useRef } from 'react';
import { 
  AlertTriangle, 
  CheckCircle2, 
  AlertCircle, 
  Info, 
  Trash2, 
  X 
} from 'lucide-react';

export type DialogType = 'info' | 'warning' | 'error' | 'success' | 'danger';

export interface AlertOptions {
  title?: string;
  message: string;
  type?: DialogType;
  buttonText?: string;
}

export interface ConfirmOptions {
  title?: string;
  message: string;
  type?: DialogType;
  confirmText?: string;
  cancelText?: string;
  isDanger?: boolean;
}

export interface ToastOptions {
  message: string;
  type?: 'success' | 'error' | 'warning' | 'info';
  duration?: number;
}

interface DialogContextType {
  showAlert: (options: AlertOptions | string) => Promise<void>;
  showConfirm: (options: ConfirmOptions | string) => Promise<boolean>;
  showToast: (options: ToastOptions | string) => void;
}

const DialogContext = createContext<DialogContextType | undefined>(undefined);

export const DialogProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  // Estado do Diálogo (Alerta / Confirmação)
  const [dialogState, setDialogState] = useState<{
    isOpen: boolean;
    isConfirm: boolean;
    title: string;
    message: string;
    type: DialogType;
    confirmText: string;
    cancelText: string;
    isDanger: boolean;
  }>({
    isOpen: false,
    isConfirm: false,
    title: '',
    message: '',
    type: 'info',
    confirmText: 'Entendido',
    cancelText: 'Cancelar',
    isDanger: false,
  });

  const resolverRef = useRef<((value: boolean) => void) | null>(null);

  // Estado do Toast customizado
  const [toast, setToast] = useState<{
    message: string;
    type: 'success' | 'error' | 'warning' | 'info';
  } | null>(null);
  const toastTimeoutRef = useRef<any>(null);

  const showAlert = useCallback((options: AlertOptions | string): Promise<void> => {
    return new Promise((resolve) => {
      resolverRef.current = () => resolve();
      const opts: AlertOptions = typeof options === 'string' ? { message: options } : options;
      setDialogState({
        isOpen: true,
        isConfirm: false,
        title: opts.title || (opts.type === 'error' ? 'Atenção' : opts.type === 'warning' ? 'Aviso Importante' : 'Notificação'),
        message: opts.message,
        type: opts.type || 'info',
        confirmText: opts.buttonText || 'Entendido',
        cancelText: 'Fechar',
        isDanger: opts.type === 'danger' || opts.type === 'error',
      });
    });
  }, []);

  const showConfirm = useCallback((options: ConfirmOptions | string): Promise<boolean> => {
    return new Promise((resolve) => {
      resolverRef.current = (val: boolean) => resolve(val);
      const opts: ConfirmOptions = typeof options === 'string' ? { message: options } : options;
      const isDanger = opts.isDanger || opts.type === 'danger';
      setDialogState({
        isOpen: true,
        isConfirm: true,
        title: opts.title || (isDanger ? 'Confirmar Exclusão' : 'Confirmação'),
        message: opts.message,
        type: opts.type || (isDanger ? 'danger' : 'warning'),
        confirmText: opts.confirmText || (isDanger ? 'Sim, Remover' : 'Confirmar'),
        cancelText: opts.cancelText || 'Cancelar',
        isDanger: Boolean(isDanger),
      });
    });
  }, []);

  const handleCloseDialog = (confirmed: boolean) => {
    setDialogState(prev => ({ ...prev, isOpen: false }));
    if (resolverRef.current) {
      resolverRef.current(confirmed);
      resolverRef.current = null;
    }
  };

  const showToast = useCallback((options: ToastOptions | string) => {
    if (toastTimeoutRef.current) {
      clearTimeout(toastTimeoutRef.current);
    }
    const opts: ToastOptions = typeof options === 'string' 
      ? { message: options, type: 'success' } 
      : { type: 'success', ...options };

    setToast({
      message: opts.message,
      type: opts.type || 'success'
    });

    toastTimeoutRef.current = setTimeout(() => {
      setToast(null);
    }, opts.duration || 4000);
  }, []);

  // Ícone por tipo
  const renderIcon = () => {
    switch (dialogState.type) {
      case 'danger':
        return (
          <div className="w-12 h-12 rounded-2xl bg-rose-500/15 border border-rose-500/30 text-rose-400 flex items-center justify-center flex-shrink-0">
            <Trash2 className="w-6 h-6" />
          </div>
        );
      case 'error':
        return (
          <div className="w-12 h-12 rounded-2xl bg-rose-500/15 border border-rose-500/30 text-rose-400 flex items-center justify-center flex-shrink-0">
            <AlertCircle className="w-6 h-6" />
          </div>
        );
      case 'warning':
        return (
          <div className="w-12 h-12 rounded-2xl bg-amber-500/15 border border-amber-500/30 text-amber-400 flex items-center justify-center flex-shrink-0">
            <AlertTriangle className="w-6 h-6" />
          </div>
        );
      case 'success':
        return (
          <div className="w-12 h-12 rounded-2xl bg-emerald-500/15 border border-emerald-500/30 text-emerald-400 flex items-center justify-center flex-shrink-0">
            <CheckCircle2 className="w-6 h-6" />
          </div>
        );
      case 'info':
      default:
        return (
          <div className="w-12 h-12 rounded-2xl bg-[#d4af37]/15 border border-[#d4af37]/40 text-[#f3d079] flex items-center justify-center flex-shrink-0">
            <Info className="w-6 h-6" />
          </div>
        );
    }
  };

  return (
    <DialogContext.Provider value={{ showAlert, showConfirm, showToast }}>
      {children}

      {/* JANELA MODAL DE ALERTA E CONFIRMAÇÃO COM IDENTIDADE TUDOPARTS */}
      {dialogState.isOpen && (
        <div 
          className="fixed inset-0 z-[9999] flex items-center justify-center p-4 bg-black/80 backdrop-blur-md animate-in fade-in duration-200"
          onClick={() => {
            if (!dialogState.isConfirm) handleCloseDialog(false);
          }}
        >
          <div 
            className="bg-[#111317] border border-[#d4af37]/40 rounded-3xl p-6 sm:p-7 max-w-md w-full shadow-2xl relative overflow-hidden animate-in zoom-in-95 duration-200 text-left"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Faixa decorativa superior dourada */}
            <div className={`absolute top-0 inset-x-0 h-1.5 ${dialogState.isDanger ? 'bg-gradient-to-r from-rose-600 via-rose-500 to-rose-700' : 'gold-gradient'}`}></div>

            {/* Botão fechar (X) */}
            <button
              onClick={() => handleCloseDialog(false)}
              className="absolute top-4 right-4 p-1.5 rounded-full text-slate-400 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
              title="Fechar"
            >
              <X className="w-4 h-4" />
            </button>

            <div className="flex items-start gap-4 mb-4 mt-1">
              {renderIcon()}
              <div className="flex-1 min-w-0 pr-4">
                <h3 className="font-display font-extrabold text-base sm:text-lg text-white leading-tight">
                  {dialogState.title}
                </h3>
                <p className="text-xs text-slate-400 mt-0.5">TudoParts & Cia</p>
              </div>
            </div>

            {/* Mensagem */}
            <div className="text-xs sm:text-sm text-slate-300 leading-relaxed whitespace-pre-line bg-[#16191f]/80 p-4 rounded-2xl border border-white/5 mb-6 max-h-60 overflow-y-auto">
              {dialogState.message}
            </div>

            {/* Botões de Ação */}
            <div className="flex items-center justify-end gap-3 pt-3 border-t border-[#242932]">
              {dialogState.isConfirm && (
                <button
                  type="button"
                  onClick={() => handleCloseDialog(false)}
                  className="px-4 py-2.5 rounded-xl border border-slate-700/80 bg-slate-800/40 text-slate-300 hover:bg-slate-800 hover:text-white text-xs font-bold transition-all cursor-pointer"
                >
                  {dialogState.cancelText}
                </button>
              )}

              <button
                type="button"
                autoFocus
                onClick={() => handleCloseDialog(true)}
                className={`px-5 py-2.5 rounded-xl text-xs font-extrabold transition-all cursor-pointer shadow-lg ${
                  dialogState.isDanger
                    ? 'bg-rose-600 hover:bg-rose-500 text-white shadow-rose-950/40'
                    : 'gold-gradient text-black hover:brightness-105 shadow-[#d4af37]/20'
                }`}
              >
                {dialogState.confirmText}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* TOAST FLUTUANTE CUSTOMIZADO */}
      {toast && (
        <div className="fixed bottom-6 left-1/2 -translate-x-1/2 z-[9998] flex items-center gap-3 px-5 py-3 rounded-2xl bg-[#111317] border border-[#d4af37]/50 shadow-2xl text-white text-xs sm:text-sm font-bold animate-in fade-in slide-in-from-bottom-4 duration-200">
          <div className="w-5 h-5 rounded-full bg-[#d4af37] text-black flex items-center justify-center flex-shrink-0">
            {toast.type === 'error' ? (
              <AlertCircle className="w-3.5 h-3.5 text-rose-950" />
            ) : toast.type === 'warning' ? (
              <AlertTriangle className="w-3.5 h-3.5 text-amber-950" />
            ) : (
              <CheckCircle2 className="w-3.5 h-3.5 text-black" />
            )}
          </div>
          <span>{toast.message}</span>
        </div>
      )}
    </DialogContext.Provider>
  );
};

export const useDialog = () => {
  const context = useContext(DialogContext);
  if (!context) {
    throw new Error('useDialog deve ser utilizado dentro de um DialogProvider');
  }
  return context;
};

