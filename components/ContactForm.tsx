"use client";
import { useState } from "react";
import { MessageCircle } from "lucide-react";
import { whatsappUrl } from "@/lib/site";

export function ContactForm() {
  const [f, setF] = useState({ name: "", city: "", msg: "" });
  const [err, setErr] = useState("");

  const send = (e: React.FormEvent) => {
    e.preventDefault();
    if (f.name.trim().length < 2 || f.msg.trim().length < 5) {
      setErr("Escribe tu nombre y un mensaje de al menos 5 caracteres.");
      return;
    }
    setErr("");
    const text = [`Hola PLUS MODA, soy ${f.name.trim()}${f.city.trim() ? ` de ${f.city.trim()}` : ""}.`, "", f.msg.trim()].join("\n");
    window.open(whatsappUrl(text), "_blank", "noopener,noreferrer");
  };

  return (
    <form onSubmit={send} className="space-y-4" noValidate data-testid="contact-form">
      <label className="block text-sm">Nombre
        <input value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} maxLength={80} autoComplete="name" className="mt-1 w-full border border-ink/30 bg-ivory px-3 py-3" data-testid="f-name" />
      </label>
      <label className="block text-sm">Ciudad
        <input value={f.city} onChange={(e) => setF({ ...f, city: e.target.value })} maxLength={60} autoComplete="address-level2" className="mt-1 w-full border border-ink/30 bg-ivory px-3 py-3" />
      </label>
      <label className="block text-sm">Mensaje
        <textarea value={f.msg} onChange={(e) => setF({ ...f, msg: e.target.value })} maxLength={600} rows={5} className="mt-1 w-full border border-ink/30 bg-ivory px-3 py-3" data-testid="f-msg" />
      </label>
      {err && <p role="alert" className="text-sm text-wine" data-testid="f-error">{err}</p>}
      <button type="submit" className="btn btn-wine w-full sm:w-auto" data-testid="f-send">
        <MessageCircle size={18} aria-hidden /> Enviar por WhatsApp
      </button>
      <p className="text-xs text-ink/70">Este formulario abre WhatsApp con tu mensaje escrito. No guardamos tus datos en este sitio.</p>
    </form>
  );
}
