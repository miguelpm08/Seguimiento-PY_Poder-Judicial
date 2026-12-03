'use client';

import React, { useState } from 'react';
import { UsuarioSesion } from '@/types/auth';
import { ShieldCheck, Lock, User, ArrowRight, AlertCircle } from 'lucide-react';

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
    <div className="min-h-screen relative overflow-hidden bg-[#0a0b0e] text-white flex font-sans selection:bg-[#FF3B00] selection:text-white">
      {/* Fondo corporativo con marca de agua gigante ON Empresas y resplandor sutil */}
      <div className="pointer-events-none absolute inset-0 overflow-hidden">
        <div className="absolute -top-32 -left-32 w-[560px] h-[560px] rounded-full bg-[#FF3B00]/12 blur-3xl" />
        <div className="absolute -bottom-40 left-1/3 w-[520px] h-[520px] rounded-full bg-slate-500/10 blur-3xl" />
        <svg
          xmlns="http://www.w3.org/2000/svg"
          viewBox="0 0 64 64"
          fill="none"
          aria-hidden="true"
          className="absolute -left-16 top-1/2 -translate-y-1/2 w-[540px] h-[540px] opacity-[0.045]"
        >
          <circle cx="19" cy="32" r="10.5" stroke="#FFFFFF" strokeWidth="5.2" />
          <path
            d="M35.5 42.5 V22.5 C35.5 20.6 37.5 19.5 39.1 20.4 L49.5 26.4"
            stroke="#FF3B00"
            strokeWidth="5.2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path
            d="M42.5 37.6 L52.9 43.6 C54.5 44.5 56.5 43.4 56.5 41.5 V21.5"
            stroke="#FF3B00"
            strokeWidth="5.2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      </div>

      {/* Contenedor principal: Marca + Frase a la izquierda / Recuadro gris transparente a la derecha */}
      <div className="relative z-10 w-full max-w-7xl mx-auto px-6 sm:px-10 lg:px-14 py-10 flex flex-col lg:flex-row items-center justify-between gap-10 lg:gap-16">
        {/* Lado Izquierdo: Logo ON Empresas + Frase institucional */}
        <div className="flex-1 flex flex-col items-center lg:items-start text-center lg:text-left max-w-2xl">
          {/* Logo vectorial ON Empresas en fondo oscuro */}
          <div className="flex items-center gap-4 mb-6">
            <svg
              xmlns="http://www.w3.org/2000/svg"
              viewBox="0 0 64 64"
              fill="none"
              className="w-16 h-16 sm:w-20 sm:h-20 shrink-0"
              aria-label="ON Empresas"
            >
              <circle cx="19" cy="32" r="10.5" stroke="#FFFFFF" strokeWidth="5.2" />
              <path
                d="M35.5 42.5 V22.5 C35.5 20.6 37.5 19.5 39.1 20.4 L49.5 26.4"
                stroke="#FF3B00"
                strokeWidth="5.2"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              <path
                d="M42.5 37.6 L52.9 43.6 C54.5 44.5 56.5 43.4 56.5 41.5 V21.5"
                stroke="#FF3B00"
                strokeWidth="5.2"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
            <div className="text-left">
              <span className="block text-3xl sm:text-4xl font-black tracking-tight text-white leading-none">
                ON <span className="font-semibold text-slate-200">Empresas</span>
              </span>
              <span className="block text-[11px] font-bold uppercase tracking-[0.25em] text-[#FF3B00] mt-1.5">
                Los Especialistas
              </span>
            </div>
          </div>

          <h1 className="text-3xl sm:text-5xl font-extrabold tracking-tight text-white leading-[1.12]">
            Evolución Digital{' '}
            <span className="text-transparent bg-clip-text bg-gradient-to-r from-[#FF3B00] to-amber-400">
              para empresas
            </span>
          </h1>

          <p className="mt-4 text-sm sm:text-base text-slate-300 font-medium max-w-xl leading-relaxed">
            &ldquo;La tecnología de tu empresa no es un juego.&rdquo;
          </p>

          <div className="mt-6 inline-flex items-center gap-2.5 px-3.5 py-1.5 rounded-md bg-white/5 border border-white/10 text-xs text-slate-300 font-medium">
            <span className="w-2 h-2 rounded-full bg-[#FF3B00]" />
            <span>Seguimiento Dream Team • Plataforma Multi-Proyecto</span>
          </div>
        </div>

        {/* Lado Derecho: Todo dentro de un recuadro gris transparente */}
        <div className="w-full max-w-md lg:ml-auto">
          <div className="bg-neutral-500/20 border border-white/15 rounded-2xl p-7 sm:p-8 shadow-2xl">
            <div className="mb-6">
              <span className="text-[10px] font-bold uppercase tracking-widest text-[#FF3B00]">
                Acceso Institucional
              </span>
              <h2 className="text-xl font-extrabold text-white mt-1">Iniciar Sesión</h2>
              <p className="text-xs text-slate-300 mt-1">
                Ingresa con tu usuario y contraseña de Seguimiento Dream Team
              </p>
            </div>

            {error && (
              <div className="mb-5 p-3.5 rounded-lg bg-red-500/15 border border-red-400/40 flex items-start gap-2.5 text-red-200 text-xs">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-red-400" />
                <span>{error}</span>
              </div>
            )}

            <form onSubmit={handleLogin} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-200 mb-1.5">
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
                    className="w-full pl-10 pr-4 py-2.5 bg-neutral-900/75 border border-white/15 rounded-lg text-sm text-white placeholder-slate-400 focus:bg-neutral-900 focus:outline-none focus:border-[#FF3B00] transition-colors"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-200 mb-1.5">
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
                    className="w-full pl-10 pr-4 py-2.5 bg-neutral-900/75 border border-white/15 rounded-lg text-sm text-white placeholder-slate-400 focus:bg-neutral-900 focus:outline-none focus:border-[#FF3B00] transition-colors"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={isLoading}
                className="w-full mt-2 py-3 px-4 bg-[#FF3B00] hover:bg-red-600 text-white font-bold rounded-lg text-sm flex items-center justify-center gap-2 transition-colors cursor-pointer disabled:opacity-50"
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

            <div className="mt-6 pt-5 border-t border-white/10 flex items-center justify-between text-[11px] text-slate-300 font-medium">
              <span className="inline-flex items-center gap-1.5">
                <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
                <span>Acceso Seguro</span>
              </span>
              <span className="text-slate-400">© {new Date().getFullYear()} ON Empresas</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
