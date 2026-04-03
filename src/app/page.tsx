import Link from "next/link";
import { MonitorPlay, Smartphone, Clapperboard } from "lucide-react";

export default function Home() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-black p-4">
      <div className="grid gap-6 w-full max-w-sm">
        <h1 className="text-center font-bold text-4xl tracking-tighter text-zinc-100 mb-4">
          BRAVE TV
        </h1>
        
        <Link 
          href="/studio"
          className="group relative flex items-center justify-between p-6 overflow-hidden rounded-2xl border border-zinc-800 bg-zinc-900 transition-all hover:border-zinc-700 hover:bg-zinc-800/80 shadow-2xl"
        >
          <div className="flex flex-col">
            <span className="font-bold text-white tracking-tight text-lg">Studio / Admin</span>
            <span className="text-sm text-zinc-500">Cadastre WODs e Alertas</span>
          </div>
          <div className="bg-black p-3 rounded-full border border-zinc-800 group-hover:bg-zinc-800 transition-colors">
            <Clapperboard className="h-6 w-6 text-zinc-400 group-hover:text-white transition-colors" />
          </div>
        </Link>
        
        <hr className="border-zinc-900 my-2" />

        <Link 
          href="/tv"
          className="group relative flex items-center justify-between p-6 overflow-hidden rounded-2xl border border-zinc-900 bg-black transition-all hover:border-zinc-800 hover:bg-zinc-900"
        >
          <div className="flex flex-col">
            <span className="font-semibold text-zinc-300">Display TV</span>
            <span className="text-sm text-zinc-600">Modo Leitura (Academia)</span>
          </div>
          <MonitorPlay className="h-6 w-6 text-zinc-500 group-hover:text-white transition-colors" />
        </Link>

        <Link 
          href="/coach"
          className="group relative flex items-center justify-between p-6 overflow-hidden rounded-2xl border border-zinc-900 bg-black transition-all hover:border-zinc-800 hover:bg-zinc-900"
        >
          <div className="flex flex-col">
            <span className="font-semibold text-zinc-300">Coach App</span>
            <span className="text-sm text-zinc-600">Controle Remoto de Bolso</span>
          </div>
          <Smartphone className="h-6 w-6 text-zinc-500 group-hover:text-white transition-colors" />
        </Link>
      </div>
    </div>
  );
}
