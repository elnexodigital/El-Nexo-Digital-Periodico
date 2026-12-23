import React, { useState } from 'react';
import { Download, Share, PlusSquare, X, Monitor, Smartphone, MoreVertical } from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall.ts';

export const PWAInstallButton: React.FC = () => {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showGuide, setShowGuide] = useState(false);

  if (isInstalled) {
    return null;
  }

  const isInIframe = typeof window !== 'undefined' && window.self !== window.top;

  const handleClick = async () => {
    if (isInstallable) {
      await install();
      return;
    }
    setShowGuide(true);
  };

  return (
    <>
      <button
        onClick={handleClick}
        className="flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-emerald-500/20 hover:bg-emerald-500/30 border border-emerald-500/40 text-emerald-300 hover:text-emerald-100 text-[10px] font-mono uppercase font-bold transition-colors cursor-pointer"
        title="Instalar El Nexo Digital en el escritorio o celular"
      >
        <Download size={12} />
        <span className="hidden sm:inline">Instalar App</span>
        <span className="sm:hidden">Instalar</span>
      </button>

      {showGuide && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4"
          onClick={() => setShowGuide(false)}
        >
          <div
            className="w-full max-w-md rounded-2xl bg-stone-900 border border-emerald-500/40 p-5 sm:p-6 shadow-2xl text-stone-100 space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <img
                  src="/pwa-192x192.png"
                  alt="El Nexo Digital"
                  className="w-12 h-12 rounded-xl border border-white/10 shadow"
                />
                <div>
                  <h3 className="text-base font-serif font-bold text-amber-200 leading-tight">
                    Instalar El Nexo Digital
                  </h3>
                  <p className="text-[11px] text-stone-400">
                    Dejala con tu logo en el escritorio o celular
                  </p>
                </div>
              </div>
              <button
                onClick={() => setShowGuide(false)}
                className="p-1.5 rounded-lg bg-stone-800 text-stone-400 hover:text-white transition-colors"
                aria-label="Cerrar"
              >
                <X size={16} />
              </button>
            </div>

            {isInIframe && (
              <div className="p-3 rounded-xl bg-amber-950/40 border border-amber-500/30 text-[11px] text-amber-200/95 leading-relaxed">
                Estás viendo la app dentro de una vista previa integrada. El botón de instalación directa de 1 clic se activa al abrir la <strong className="text-amber-300">URL publicada</strong> en una pestaña propia del navegador.
              </div>
            )}

            {isIOS ? (
              <div className="space-y-3 text-xs text-stone-300 leading-relaxed">
                <p className="flex items-start gap-2.5">
                  <span className="w-5 h-5 rounded-full bg-emerald-500/20 text-emerald-300 font-mono text-[10px] font-bold flex items-center justify-center shrink-0 mt-0.5">
                    1
                  </span>
                  <span>
                    Tocá <Share size={13} className="inline mx-0.5 text-amber-300" /> <strong className="text-stone-100">Compartir</strong> en la barra de Safari.
                  </span>
                </p>
                <p className="flex items-start gap-2.5">
                  <span className="w-5 h-5 rounded-full bg-emerald-500/20 text-emerald-300 font-mono text-[10px] font-bold flex items-center justify-center shrink-0 mt-0.5">
                    2
                  </span>
                  <span>
                    Elegí <PlusSquare size={13} className="inline mx-0.5 text-amber-300" /> <strong className="text-stone-100">Agregar a inicio</strong> y confirmá.
                  </span>
                </p>
              </div>
            ) : (
              <div className="space-y-3 text-xs text-stone-300 leading-relaxed">
                <div className="p-3 rounded-xl bg-stone-950/70 border border-white/5 space-y-1.5">
                  <div className="flex items-center gap-2 text-emerald-300 font-bold text-[11px] font-mono uppercase">
                    <Monitor size={13} />
                    <span>En PC / Mac (Chrome o Edge)</span>
                  </div>
                  <p>
                    Hacé clic en el ícono de <strong className="text-stone-100">Instalar</strong> a la derecha de la barra de direcciones, o abrí el menú <MoreVertical size={12} className="inline text-amber-300" /> → <strong className="text-stone-100">Guardar y compartir</strong> → <strong className="text-stone-100">Instalar El Nexo Digital</strong>.
                  </p>
                </div>

                <div className="p-3 rounded-xl bg-stone-950/70 border border-white/5 space-y-1.5">
                  <div className="flex items-center gap-2 text-emerald-300 font-bold text-[11px] font-mono uppercase">
                    <Smartphone size={13} />
                    <span>En celular Android (Chrome)</span>
                  </div>
                  <p>
                    Tocá el menú <MoreVertical size={12} className="inline text-amber-300" /> arriba a la derecha → <strong className="text-stone-100">Instalar app</strong> o <strong className="text-stone-100">Agregar a la pantalla principal</strong>.
                  </p>
                </div>
              </div>
            )}

            <button
              onClick={() => setShowGuide(false)}
              className="w-full rounded-xl bg-amber-400 hover:bg-amber-300 text-stone-950 font-bold text-xs uppercase tracking-wider py-2.5 transition-colors"
            >
              Entendido
            </button>
          </div>
        </div>
      )}
    </>
  );
};

export default PWAInstallButton;
