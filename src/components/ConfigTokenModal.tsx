'use client';

import React, { useState } from 'react';
import { X, Key, CheckCircle, AlertCircle, ExternalLink, ShieldAlert, Sparkles, RefreshCw } from 'lucide-react';
import { DEFAULT_CONFIG } from '../lib/sharepoint';

interface ConfigTokenModalProps {
  isOpen: boolean;
  onClose: () => void;
  token: string;
  onSaveToken: (newToken: string) => void;
  onTestConnection: (tokenToTest: string) => Promise<{ success: boolean; message: string }>;
}

export default function ConfigTokenModal({
  isOpen,
  onClose,
  token,
  onSaveToken,
  onTestConnection,
}: ConfigTokenModalProps) {
  const [inputToken, setInputToken] = useState(token);
  const [testing, setTesting] = useState(false);
  const [testResult, setTestResult] = useState<{ success: boolean; message: string } | null>(null);

  if (!isOpen) return null;

  const handleTest = async () => {
    setTesting(true);
    setTestResult(null);
    try {
      const res = await onTestConnection(inputToken);
      setTestResult(res);
      if (res.success) {
        onSaveToken(inputToken);
      }
    } catch (e: any) {
      setTestResult({ success: false, message: e.message || 'Error al validar token' });
    } finally {
      setTesting(false);
    }
  };

  const handleSave = () => {
    onSaveToken(inputToken);
    onClose();
  };

  const handleClear = () => {
    setInputToken('');
    onSaveToken('');
    setTestResult(null);
  };

  return (
    <div
      onClick={onClose}
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs animate-fadeIn cursor-pointer"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="bg-white border border-slate-200 rounded-2xl w-full max-w-xl max-h-[90vh] flex flex-col shadow-2xl overflow-hidden text-xs cursor-default"
      >
        
        {/* Cabecera */}
        <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between bg-slate-50">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-red-600 text-white font-extrabold flex items-center justify-center shadow-xs">
              ON
            </div>
            <div>
              <h3 className="text-base font-extrabold text-slate-900">
                Conexión con SharePoint Online
              </h3>
              <p className="text-xs text-slate-500">
                Lista: <strong className="text-red-600 font-mono">BD_Poder_Judicial</strong> (Sitio PROYECTOMIGUEL)
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-200/60 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Contenido */}
        <div className="overflow-y-auto p-6 space-y-5">
          
          {/* Instrucciones Rápidas para la Demo */}
          <div className="p-4 rounded-xl bg-red-50/50 border border-red-200 space-y-2">
            <div className="flex items-center gap-1.5 text-red-700 font-bold">
              <Sparkles className="w-4 h-4 text-red-600" />
              <span>¿Cómo obtener tu token para la presentación en vivo?</span>
            </div>
            <ol className="list-decimal list-inside space-y-1 text-slate-700 pl-1 leading-relaxed">
              <li>
                Abre tu pestaña de{' '}
                <a
                  href="https://developer.microsoft.com/graph/graph-explorer"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-red-600 font-bold underline inline-flex items-center gap-0.5"
                >
                  Graph Explorer <ExternalLink className="w-3 h-3" />
                </a>.
              </li>
              <li>Inicia sesión con tu cuenta corporativa (<strong className="text-slate-900">mpando@optical-infra.pe</strong>).</li>
              <li>
                En la fila de pestañas, haz clic en el icono de copiar al lado de{' '}
                <strong className="text-slate-900">"Access token"</strong>.
              </li>
              <li>Pega el texto que empieza con <code className="text-red-700 font-bold font-mono">eyJ...</code> en el recuadro inferior.</li>
            </ol>
          </div>

          {/* Campo de Token */}
          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label className="font-bold text-slate-700">
                Token de Acceso (Graph Explorer Bearer Token)
              </label>
              {inputToken && (
                <button
                  type="button"
                  onClick={handleClear}
                  className="text-[11px] font-bold text-red-600 hover:underline cursor-pointer"
                >
                  Restablecer a Datos de Muestra
                </button>
              )}
            </div>
            <textarea
              rows={4}
              value={inputToken}
              onChange={(e) => {
                setInputToken(e.target.value.trim());
                setTestResult(null);
              }}
              placeholder="Pega aquí tu token eyJhbGciOiJSUzI1NiIs..."
              className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl font-mono text-slate-800 placeholder-slate-400 focus:bg-white focus:ring-2 focus:ring-red-500/20 focus:border-red-600 outline-none resize-none"
            />
          </div>

          {/* Resultado de Prueba */}
          {testResult && (
            <div
              className={`p-3 rounded-xl border flex items-center gap-2.5 ${
                testResult.success
                  ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                  : 'bg-red-50 border-red-200 text-red-800'
              }`}
            >
              {testResult.success ? (
                <CheckCircle className="w-4 h-4 shrink-0 text-emerald-600" />
              ) : (
                <AlertCircle className="w-4 h-4 shrink-0 text-red-600" />
              )}
              <span className="font-semibold">{testResult.message}</span>
            </div>
          )}

          {/* Modo Permanente Información */}
          <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 text-slate-600 flex items-start gap-2.5">
            <ShieldAlert className="w-4 h-4 text-slate-500 shrink-0 mt-0.5" />
            <div>
              <span className="font-bold text-slate-900">Modo Permanente (Para Vercel)</span>
              <p className="mt-0.5 text-[11px] text-slate-500 leading-normal">
                Cuando gerencia apruebe la plataforma y TI entregue el App Registration, solo configuras las variables en Vercel para funcionamiento autónomo permanente.
              </p>
            </div>
          </div>

        </div>

        {/* Botones */}
        <div className="p-4 border-t border-slate-200 flex items-center justify-between bg-slate-50">
          <button
            type="button"
            onClick={handleTest}
            disabled={testing || !inputToken}
            className="px-4 py-2 rounded-xl font-bold bg-white hover:bg-slate-100 text-red-600 border border-red-200 flex items-center gap-1.5 transition-colors cursor-pointer disabled:opacity-40 shadow-xs"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${testing ? 'animate-spin' : ''}`} />
            <span>{testing ? 'Verificando con SharePoint...' : 'Probar Conexión'}</span>
          </button>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl font-semibold text-slate-600 hover:bg-slate-200/60 transition-colors"
            >
              Cerrar
            </button>
            <button
              type="button"
              onClick={handleSave}
              className="px-5 py-2 bg-red-600 hover:bg-red-700 text-white font-bold rounded-xl shadow-md shadow-red-600/20 cursor-pointer transition-all"
            >
              Guardar y Usar
            </button>
          </div>
        </div>

      </div>
    </div>
  );
}
