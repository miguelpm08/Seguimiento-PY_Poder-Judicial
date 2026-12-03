'use client';

import React, { useState } from 'react';
import { UsuarioSesion } from '@/types/auth';
import { AlertCircle, Info } from 'lucide-react';

interface LoginScreenProps {
  onLoginSuccess: (usuario: UsuarioSesion) => void;
}

const REMEMBERED_USER_KEY = 'on_remembered_user';

export default function LoginScreen({ onLoginSuccess }: LoginScreenProps) {
  const [username, setUsername] = useState(() => {
    if (typeof window === 'undefined') return '';
    return localStorage.getItem(REMEMBERED_USER_KEY) || '';
  });
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(() => {
    if (typeof window === 'undefined') return false;
    return Boolean(localStorage.getItem(REMEMBERED_USER_KEY));
  });
  const [error, setError] = useState('');
  const [infoMsg, setInfoMsg] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  // La validación ocurre en el servidor contra Supabase Auth; el navegador no conoce ninguna contraseña
  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setInfoMsg('');
    setIsLoading(true);

    // Si el usuario ingresa su correo interno completo, extraemos el nombre de usuario
    const normalizedUser = username.trim().toLowerCase().replace(/@sedes-pj\.local$/, '');

    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ usuario: normalizedUser, password }),
      });
      const data = await res.json().catch(() => null);

      if (!res.ok || !data?.success || !data.usuario) {
        setError(data?.error || 'No se pudo iniciar sesión. Intente nuevamente.');
        setIsLoading(false);
        return;
      }

      if (typeof window !== 'undefined') {
        if (rememberMe) {
          localStorage.setItem(REMEMBERED_USER_KEY, normalizedUser);
        } else {
          localStorage.removeItem(REMEMBERED_USER_KEY);
        }
      }

      setPassword('');
      onLoginSuccess(data.usuario);
    } catch {
      setError('No se pudo conectar con el servidor. Verifique su conexión.');
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen w-full bg-white flex flex-col lg:flex-row font-sans selection:bg-[#ff3600] selection:text-white">
      {/* Panel Izquierdo: Bienvenida ON Empresas (66% en escritorio) */}
      <section className="relative bg-[#1c2227] w-full lg:w-[66%] flex flex-col justify-center px-8 py-12 sm:px-14 lg:pl-24 xl:pl-32 lg:pr-16 lg:min-h-screen">
        {/* Marca arriba */}
        <div className="lg:absolute lg:top-12 lg:left-24 xl:left-32 mb-10 lg:mb-0">
          <p className="font-semibold text-[24px] xl:text-[28px] leading-[1.5] tracking-[3px] text-[#ff2929] uppercase">
            ON EMPRESAS
          </p>
        </div>

        {/* Mensaje de bienvenida — centrado verticalmente en lo alto */}
        <div className="flex flex-col gap-[30px] items-start my-6 lg:my-0 max-w-[820px]">
          <div className="bg-[#3a3f47] px-[14px] py-[8px] rounded-full">
            <p className="font-semibold text-[11px] xl:text-[12px] leading-[1.5] tracking-[0.96px] text-white uppercase whitespace-nowrap">
              QUÉ BUENO TENERTE AQUÍ
            </p>
          </div>

          <h1 className="flex flex-col font-medium text-[44px] sm:text-[60px] xl:text-[72px] leading-[1.12] tracking-[-2.4px]">
            <span className="text-white">Tu espacio.</span>
            <span className="text-white">Tu ritmo.</span>
            <span className="text-[#ff3600]">Tu próximo paso.</span>
          </h1>

          <p className="font-normal text-[18px] sm:text-[20px] xl:text-[22px] leading-[1.5] text-[#d7dadf]">
            Inicia sesión y continúa justo
            <br />
            donde lo dejaste.
          </p>
        </div>

        {/* Separador inferior */}
        <div className="w-full mt-12 lg:mt-0 lg:absolute lg:bottom-12 lg:left-24 xl:left-32 lg:right-16 lg:w-auto">
          <div className="bg-[#535961] h-px w-full" />
        </div>
      </section>

      {/* Panel Derecho: Acceso a tu cuenta (blanco, 34% en escritorio) */}
      <section className="bg-white w-full lg:w-[34%] lg:min-w-[420px] shrink-0 flex flex-col justify-between px-8 py-10 lg:py-[48px] lg:min-h-screen">
        {/* Enlace superior: Crear cuenta */}
        <div className="flex items-center justify-end gap-[8px] text-[13px] leading-[1.5] whitespace-nowrap">
          <span className="text-[#626870]">¿Aún no tienes cuenta?</span>
          <button
            type="button"
            onClick={() => {
              setError('');
              setInfoMsg(
                'Las cuentas se gestionan de forma interna. Solicita tu usuario al administrador de la plataforma.'
              );
            }}
            className="font-semibold text-[#c82b00] hover:underline cursor-pointer"
          >
            Crear cuenta
          </button>
        </div>

        {/* Área central del formulario */}
        <div className="flex-1 flex flex-col items-center justify-center py-10">
          <div className="w-full max-w-[400px] flex flex-col gap-[32px]">
            {/* Encabezado */}
            <div className="flex flex-col gap-[10px]">
              <h2 className="font-semibold text-[32px] leading-[1.2] tracking-[-0.96px] text-[#1c2227]">
                Bienvenido de nuevo
              </h2>
              <p className="font-normal text-[15px] leading-[1.5] text-[#626870]">
                Ingresa tus datos para acceder a tu cuenta.
              </p>
            </div>

            {error && (
              <div className="p-3.5 rounded-[8px] bg-red-50 border border-red-200 flex items-start gap-2.5 text-red-700 text-[13px]">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-red-600" />
                <span>{error}</span>
              </div>
            )}

            {infoMsg && (
              <div className="p-3.5 rounded-[8px] bg-slate-50 border border-[#d6dbe5] flex items-start gap-2.5 text-[#535961] text-[13px]">
                <Info className="w-4 h-4 shrink-0 mt-0.5 text-[#c82b00]" />
                <span>{infoMsg}</span>
              </div>
            )}

            {/* Formulario */}
            <form onSubmit={handleLogin} className="flex flex-col gap-[32px]">
              <div className="flex flex-col gap-[22px]">
                {/* Campo Usuario */}
                <div className="flex flex-col gap-[8px]">
                  <label
                    htmlFor="login-usuario"
                    className="font-medium text-[14px] leading-[1.5] text-[#1c2227]"
                  >
                    Usuario
                  </label>
                  <input
                    id="login-usuario"
                    type="text"
                    required
                    autoComplete="username"
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    placeholder="Ej. mpando"
                    className="w-full h-[54px] px-[16px] bg-white border border-[#d6dbe5] rounded-[8px] text-[15px] text-[#1c2227] placeholder-[#626870] focus:outline-none focus:border-[#1c2227] transition-colors"
                  />
                </div>

                {/* Campo Contraseña */}
                <div className="flex flex-col gap-[8px]">
                  <label
                    htmlFor="login-password"
                    className="font-medium text-[14px] leading-[1.5] text-[#1c2227]"
                  >
                    Contraseña
                  </label>
                  <div className="flex items-center gap-[12px] h-[54px] px-[16px] bg-white border border-[#d6dbe5] rounded-[8px] focus-within:border-[#1c2227] transition-colors">
                    <input
                      id="login-password"
                      type={showPassword ? 'text' : 'password'}
                      required
                      autoComplete="current-password"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="Ingresa tu contraseña"
                      className="flex-1 min-w-0 bg-transparent text-[15px] text-[#1c2227] placeholder-[#626870] focus:outline-none"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((v) => !v)}
                      className="font-medium text-[12px] text-[#c82b00] hover:underline whitespace-nowrap cursor-pointer"
                    >
                      {showPassword ? 'Ocultar' : 'Mostrar'}
                    </button>
                  </div>
                </div>

                {/* Opciones de acceso */}
                <div className="flex items-center justify-between gap-2">
                  <label className="inline-flex items-center gap-[8px] cursor-pointer select-none">
                    <input
                      type="checkbox"
                      checked={rememberMe}
                      onChange={(e) => setRememberMe(e.target.checked)}
                      className="size-[16px] rounded-[4px] border border-[#a5adbc] accent-[#ff3600] cursor-pointer"
                    />
                    <span className="text-[13px] leading-[1.5] text-[#535961]">Recordarme</span>
                  </label>

                  <button
                    type="button"
                    onClick={() => {
                      setError('');
                      setInfoMsg(
                        'Para restablecer tu contraseña, solicítalo al administrador desde Configuración → Usuarios.'
                      );
                    }}
                    className="font-medium text-[13px] leading-[1.5] text-[#c82b00] hover:underline cursor-pointer"
                  >
                    ¿Olvidaste tu contraseña?
                  </button>
                </div>
              </div>

              {/* Acciones */}
              <div className="flex flex-col gap-[24px]">
                <button
                  type="submit"
                  disabled={isLoading}
                  className="w-full h-[54px] bg-[#ff3600] hover:bg-[#e63100] disabled:opacity-50 rounded-[8px] flex items-center justify-center font-semibold text-[15px] leading-[1.5] text-[#111] transition-colors cursor-pointer"
                >
                  {isLoading ? (
                    <span className="inline-block w-5 h-5 border-2 border-[#111] border-t-transparent rounded-full animate-spin" />
                  ) : (
                    <span>Iniciar sesión</span>
                  )}
                </button>

                <div className="flex items-center justify-center gap-[5px] text-[13px] leading-[1.5]">
                  <span className="text-[#626870]">¿Necesitas ayuda?</span>
                  <button
                    type="button"
                    onClick={() => {
                      setError('');
                      setInfoMsg(
                        'Contacta al equipo de Gestión de Proyectos ON Empresas para soporte de acceso.'
                      );
                    }}
                    className="font-medium text-[#c82b00] hover:underline cursor-pointer"
                  >
                    Contáctanos
                  </button>
                </div>
              </div>
            </form>
          </div>
        </div>

        {/* Enlaces legales */}
        <div className="flex items-center justify-center gap-[24px] text-[12px] leading-[1.5] text-[#626870]">
          <span>Privacidad</span>
          <span>Términos de uso</span>
        </div>
      </section>
    </div>
  );
}
