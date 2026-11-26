import React, { useState } from 'react';
import { RefreshCw } from 'lucide-react';
import { supabase, resolveLoginEmail, toAuthPassword } from '../lib/supabaseClient';

const Login: React.FC = () => {
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);

    const resolvedEmail = resolveLoginEmail(identifier);
    const authPassword = toAuthPassword(password);

    const { error } = await supabase.auth.signInWithPassword({
      email: resolvedEmail,
      password: authPassword
    });
    if (error) {
      setError(error.message === 'Invalid login credentials' ? 'Usuário ou senha incorretos.' : error.message);
    }
    setLoading(false);
  };

  const handleRestoreAdmin = async () => {
    const code = window.prompt('Digite a chave mestra para restaurar o Admin para a senha padrão (123):');
    if (!code) return;
    try {
      const res = await fetch('/api/auth/restore-admin', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ master_key: code })
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Erro ao restaurar acesso');
      alert("Acesso Admin restaurado com sucesso! Entre com 'admin' (ou 'pedrobirindelli@gmail.com') e senha '123'.");
    } catch (err: any) {
      alert(err.message || 'Falha na restauração');
    }
  };

  return (
    <div className="min-h-screen flex flex-col items-center justify-center bg-slate-900 px-4">
      <div className="w-full max-w-md bg-slate-800 p-8 rounded-2xl shadow-2xl border border-slate-700">
        <div className="text-center mb-8">
          <h1 className="text-3xl font-bold text-white mb-2">TechConsult AI</h1>
          <p className="text-slate-400">Gerador de Laudos Inteligente</p>
        </div>
        
        <form onSubmit={handleLogin} className="space-y-6">
          <div>
            <label className="block text-sm font-medium text-slate-300 mb-1">Usuário ou E-mail</label>
            <input 
              type="text" 
              required 
              value={identifier}
              onChange={(e) => setIdentifier(e.target.value)}
              className="w-full bg-slate-700 border border-slate-600 rounded-lg py-2 px-4 text-white focus:ring-2 focus:ring-blue-500 focus:outline-none transition-all"
              placeholder="admin ou seu@email.com"
            />
          </div>
          
          <div>
            <label className="block text-sm font-medium text-slate-300 mb-1">Senha</label>
            <input 
              type="password" 
              required 
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full bg-slate-700 border border-slate-600 rounded-lg py-2 px-4 text-white focus:ring-2 focus:ring-blue-500 focus:outline-none transition-all"
              placeholder="••••••••"
            />
          </div>

          {error && <div className="text-red-400 text-sm bg-red-900/30 p-3 rounded-lg border border-red-900/50">{error}</div>}

          <button 
            type="submit" 
            disabled={loading}
            className="w-full bg-blue-600 hover:bg-blue-500 text-white font-semibold py-3 rounded-lg shadow-lg shadow-blue-900/20 transition-all active:scale-95 disabled:opacity-50"
          >
            {loading ? 'Entrando...' : 'Entrar'}
          </button>
        </form>
      </div>

      <button
        type="button"
        onClick={handleRestoreAdmin}
        className="mt-6 flex items-center gap-2 text-xs font-semibold text-slate-500 hover:text-slate-300 transition-colors"
      >
        <RefreshCw className="w-3 h-3" /> Ferramenta de Restauração de Acesso
      </button>
    </div>
  );
};

export default Login;
