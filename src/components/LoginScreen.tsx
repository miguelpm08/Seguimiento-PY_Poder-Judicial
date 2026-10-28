'use client';

import React, { useState } from 'react';
import { UsuarioSesion } from '@/types/auth';
import { ShieldCheck, Lock, User, ArrowRight, AlertCircle, Building2, Network } from 'lucide-react';

interface LoginScreenProps {
  onLoginSuccess: (usuario: UsuarioSesion) => void;
}

export default function LoginScreen({ onLoginSuccess }: LoginScreenProps) {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  // La validación ocurre en el servidor contra Supabase Auth; el navegador no conoce ninguna contraseña
  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setIsLoading(true);

    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ usuario: username.trim().toLowerCase(), password }),
      });
      const data = await res.json().catch(() => null);

      if (!res.ok || !data?.success || !data.usuario) {
        setError(data?.error || 'No se pudo iniciar sesión. Intente nuevamente.');
        setIsLoading(false);
        return;
      }

      setPassword('');
      onLoginSuccess(data.usuario);
    } catch {
      setError('No se pudo conectar con el servidor. Verifique su conexión.');
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 flex items-center justify-center p-4 font-sans selection:bg-red-600 selection:text-white">
      <div className="w-full max-w-md">
        
        {/* Logo / Cabecera ON EMPRESAS & Poder Judicial */}
        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center p-4 bg-white rounded-xl shadow-md border border-slate-200/80 mb-3">
            <img
              src="/logo-on-empresas.png"
              alt="ON Empresas"
              className="h-14 w-auto object-contain"
            />
          </div>

          <h1 className="text-xl font-black text-slate-900 tracking-tight uppercase">
            PROYECTO PODER JUDICIAL
          </h1>

          <p className="text-xs font-bold text-slate-500 uppercase tracking-widest mt-1">
            Plataforma de Sedes & Telecomunicaciones
          </p>
          <p className="text-xs text-slate-400 mt-0.5">
            ON Empresas • Conectividad & Monitoreo Nacional
          </p>
        </div>

        {/* Tarjeta Blanca con toques rojo y negro */}
        <div className="bg-white border border-slate-200 rounded-3xl p-8 shadow-xl shadow-slate-200/50">
          
          <div className="mb-6">
            <h2 className="text-base font-extrabold text-slate-900">Iniciar Sesión</h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Ingrese con sus credenciales de acceso institucional
            </p>
          </div>

          {error && (
            <div className="mb-5 p-3.5 rounded-xl bg-red-50 border border-red-200 flex items-start gap-2.5 text-red-700 text-xs animate-shake">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-red-600" />
              <span>{error}</span>
            </div>
          )}

          <form onSubmit={handleLogin} className="space-y-4">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1.5">
                Usuario
              </label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400">
                  <User className="w-4 h-4" />
                </div>
                <input
                  type="text"
                  required
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  placeholder="Ej. mpando"
                  className="w-full pl-10 pr-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm text-slate-900 placeholder-slate-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-red-500/20 focus:border-red-600 transition-all"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1.5">
                Contraseña
              </label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400">
                  <Lock className="w-4 h-4" />
                </div>
                <input
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full pl-10 pr-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm text-slate-900 placeholder-slate-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-red-500/20 focus:border-red-600 transition-all"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={isLoading}
              className="w-full mt-2 py-3 px-4 bg-red-600 hover:bg-red-700 text-white font-bold rounded-xl text-sm shadow-lg shadow-red-600/20 flex items-center justify-center gap-2 transition-all cursor-pointer disabled:opacity-50"
            >
              {isLoading ? (
                <span className="inline-block w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></span>
              ) : (
                <>
                  <span>Ingresar a la Plataforma</span>
                  <ArrowRight className="w-4 h-4" />
                </>
              )}
            </button>
          </form>

          <div className="mt-6 pt-5 border-t border-slate-100 flex items-center justify-center gap-2 text-[11px] text-slate-400 font-medium">
            <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
            <span>Acceso Seguro • Red Corporativa</span>
          </div>

        </div>

        {/* Footer */}
        <p className="text-center text-xs text-slate-400 mt-6 font-medium">
          © {new Date().getFullYear()} ON Empresas • Todos los derechos reservados
        </p>

      </div>
    </div>
  );
}
