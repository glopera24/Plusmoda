"use client";
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";

/**
 * Fotografía de la clienta durante la sesión de Shop the Look.
 *
 * Vive sólo en la memoria de la pestaña: no se escribe en localStorage, ni en
 * cookies, ni en el servidor. Así la clienta puede probarse varios looks sin
 * volver a subirla, y desaparece al cerrar la pestaña o al pulsar «Olvidar».
 * El proveedor se monta en el layout de /shop-the-look, de modo que sobrevive
 * a la navegación entre looks.
 */
interface Sesion {
  foto: File | null;
  /** URL local (blob:) para la vista previa; no sale del navegador */
  previa: string | null;
  /** consentimiento para procesar la foto en las pruebas de esta sesión */
  consentida: boolean;
  guardar: (f: File) => void;
  consentir: (v: boolean) => void;
  olvidar: () => void;
}

const Ctx = createContext<Sesion | null>(null);

export function SesionProbadorProvider({ children }: { children: React.ReactNode }) {
  const [foto, setFoto] = useState<File | null>(null);
  const [previa, setPrevia] = useState<string | null>(null);
  const [consentida, setConsentida] = useState(false);
  const actual = useRef<string | null>(null);

  const liberar = () => {
    if (actual.current) URL.revokeObjectURL(actual.current);
    actual.current = null;
  };

  const guardar = useCallback((f: File) => {
    liberar();
    const url = URL.createObjectURL(f);
    actual.current = url;
    setFoto(f);
    setPrevia(url);
    /* Una foto nueva exige un consentimiento nuevo. */
    setConsentida(false);
  }, []);

  const olvidar = useCallback(() => {
    liberar();
    setFoto(null);
    setPrevia(null);
    setConsentida(false);
  }, []);

  useEffect(() => liberar, []);

  const valor = useMemo<Sesion>(
    () => ({ foto, previa, consentida, guardar, consentir: setConsentida, olvidar }),
    [foto, previa, consentida, guardar, olvidar],
  );
  return <Ctx.Provider value={valor}>{children}</Ctx.Provider>;
}

export function useSesionProbador(): Sesion {
  const c = useContext(Ctx);
  if (!c) throw new Error("useSesionProbador fuera de SesionProbadorProvider");
  return c;
}
