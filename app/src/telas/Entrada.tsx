import { useState } from "react";
import { entrar, type Conta } from "../api";
import { msg } from "../usarNuvem";
import { Aviso, Botao, Logo } from "../ui";

export function Entrada({ aoEntrar }: { aoEntrar: (c: Conta) => void }) {
  const [email, setEmail] = useState(""), [senha, setSenha] = useState(""), [erro, setErro] = useState(""), [ocupado, setOcupado] = useState(false), [mostrarSenha, setMostrarSenha] = useState(false);
  const ir = async () => { setOcupado(true); setErro(""); try { aoEntrar(await entrar(email, senha)); } catch (e) { setErro(msg(e)); } finally { setOcupado(false); } };
  return (
    <main className="mx-auto grid min-h-dvh w-full max-w-sm grid-cols-[minmax(0,1fr)] content-center gap-4 px-6 py-10 text-center">
      <div className="mx-auto"><Logo t={112} vivo /></div>
      <div>
        <h1 className="text-3xl font-black">Vetorial Drive</h1>
        <p className="mt-2 text-sm text-suave">Seus documentos e ROMs na nuvem, disponíveis nos apps da Vetorial Tech. Entre com o seu Vetorial ID.</p>
      </div>
      <input className="campo" type="email" autoComplete="email" placeholder="E-mail" aria-label="E-mail" value={email} onChange={(e) => setEmail(e.target.value)} />
      <div className="flex gap-2">
        <input className="campo min-w-0 flex-1" type={mostrarSenha ? "text" : "password"} autoComplete="current-password" placeholder="Sua senha do Vetorial ID" aria-label="Senha" value={senha} onChange={(e) => setSenha(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter" && email && senha) void ir(); }} />
        <button type="button" onClick={() => setMostrarSenha((v) => !v)} aria-pressed={mostrarSenha} className="min-h-12 shrink-0 rounded-xl border border-borda px-3 text-sm font-medium text-texto hover:bg-white/5">{mostrarSenha ? "Ocultar" : "Mostrar"}</button>
      </div>
      {erro && <Aviso tom="erro">{erro}</Aviso>}
      <Botao variante="primario" disabled={ocupado || !email || !senha} onClick={() => void ir()}>{ocupado ? "Entrando…" : "Entrar"}</Botao>
    </main>
  );
}
