import React, { useState, useEffect } from 'react';
import { supabase } from '../lib/supabaseClient';
import { ShieldCheck, UserPlus, Users, Loader2, KeyRound, Mail, User, Trash2, RefreshCw } from 'lucide-react';

export function AdminPanel() {
  const [users, setUsers] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [creating, setCreating] = useState(false);
  const [success, setSuccess] = useState('');
  const [actionLoading, setActionLoading] = useState<string | null>(null);

  const [error, setError] = useState('');

  const [formData, setFormData] = useState({
    name: '',
    email: '',
    password: '123'
  });

  useEffect(() => {
    fetchUsers();
  }, []);

  const fetchUsers = async () => {
    try {
      const { data: session } = await supabase.auth.getSession();
      if (!session.session?.access_token) return;

      const response = await fetch('/api/admin/users', {
        headers: {
          'Authorization': `Bearer ${session.session.access_token}`
        }
      });

      if (!response.ok) {
        throw new Error('Falha ao buscar usuários do servidor');
      }

      const data = await response.json();
      setUsers(data.users || data || []);
    } catch (err: any) {
      console.error('Erro ao buscar usuários:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleCreateUser = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSuccess('');
    setCreating(true);

    try {
      const { data: session } = await supabase.auth.getSession();
      if (!session.session?.access_token) throw new Error('Não autenticado');

      const response = await fetch('/api/admin/users', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${session.session.access_token}`
        },
        body: JSON.stringify(formData)
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.error || 'Erro ao criar usuário');
      }

      setSuccess(`Usuário ${formData.name} criado com sucesso com senha "${formData.password}"! Ele terá que alterar a senha no primeiro acesso.`);
      setFormData({ name: '', email: '', password: '123' });
      fetchUsers();
    } catch (err: any) {
      setError(err.message);
    } finally {
      setCreating(false);
    }
  };

  const handleDeleteUser = async (userId: string, email: string) => {
    if (!window.confirm(`Tem certeza que deseja EXCLUIR permanentemente o usuário ${email}?`)) return;
    
    setActionLoading(userId);
    setError('');
    setSuccess('');
    
    try {
      const { data: session } = await supabase.auth.getSession();
      if (!session.session?.access_token) throw new Error('Não autenticado');

      const response = await fetch(`/api/admin/users/${userId}`, {
        method: 'DELETE',
        headers: {
          'Authorization': `Bearer ${session.session.access_token}`
        }
      });

      if (!response.ok) {
        const result = await response.json();
        throw new Error(result.error || 'Erro ao excluir usuário');
      }

      setSuccess(`Usuário ${email} foi excluído.`);
      setUsers(prev => prev.filter(u => u.id !== userId));
    } catch (err: any) {
      setError(err.message);
    } finally {
      setActionLoading(null);
    }
  };

  const executePasswordReset = async (userId: string, email: string, newPass: string, forceChangeOnLogin: boolean) => {
    setActionLoading(userId);
    setError('');
    setSuccess('');
    
    try {
      const { data: session } = await supabase.auth.getSession();
      if (!session.session?.access_token) throw new Error('Não autenticado');

      const response = await fetch(`/api/admin/users/${userId}/reset`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${session.session.access_token}`
        },
        body: JSON.stringify({ password: newPass, must_change_password: forceChangeOnLogin })
      });

      if (!response.ok) {
        const result = await response.json();
        throw new Error(result.error || 'Erro ao resetar senha');
      }

      setSuccess(`Senha de ${email} resetada com sucesso para "${newPass}".`);
      setUsers(prev => prev.map(u => {
        if (u.id === userId) {
          return {
            ...u,
            user_metadata: {
              ...u.user_metadata,
              raw_password: newPass,
              must_change_password: email.toLowerCase() === 'pedrobirindelli@gmail.com' ? false : forceChangeOnLogin
            }
          };
        }
        return u;
      }));
    } catch (err: any) {
      setError(err.message);
    } finally {
      setActionLoading(null);
    }
  };

  const handleForceReset123 = async (userId: string, email: string) => {
    if (!window.confirm(`Deseja forçar o reset da senha de ${email} para a senha padrão "123"?`)) return;
    await executePasswordReset(userId, email, '123', true);
  };

  const handleResetPassword = async (userId: string, email: string) => {
    const newPass = prompt(`Digite a nova senha para ${email}:`, '123');
    if (!newPass) return;
    
    if (!window.confirm(`Deseja alterar a senha de ${email} para "${newPass}"?`)) return;
    await executePasswordReset(userId, email, newPass, newPass === '123');
  };

  const handleResetAllTokens = async () => {
    if (!window.confirm(`Tem certeza que deseja zerar a contagem de tokens de TODOS os usuários?`)) return;
    
    setActionLoading('reset-tokens');
    setError('');
    setSuccess('');
    
    try {
      const { data: session } = await supabase.auth.getSession();
      if (!session.session?.access_token) throw new Error('Não autenticado');

      const response = await fetch(`/api/admin/users/reset-tokens`, {
        method: 'PUT',
        headers: {
          'Authorization': `Bearer ${session.session.access_token}`
        }
      });

      if (!response.ok) {
        const result = await response.json();
        throw new Error(result.error || 'Erro ao zerar tokens');
      }

      setSuccess(`Tokens zerados com sucesso para todos os usuários.`);
      fetchUsers();
    } catch (err: any) {
      setError(err.message);
    } finally {
      setActionLoading(null);
    }
  };

  return (
    <div className="max-w-6xl mx-auto p-6 space-y-8 animate-fade-in text-slate-800">
      <div className="flex items-center gap-4 border-b border-slate-200 pb-6">
        <div className="w-12 h-12 bg-indigo-50 text-indigo-600 rounded-xl flex items-center justify-center border border-indigo-100">
          <ShieldCheck className="w-6 h-6" />
        </div>
        <div>
          <h1 className="text-2xl font-bold text-slate-800">Painel do Administrador</h1>
          <p className="text-slate-500">Gerencie o acesso da sua equipe ao sistema de laudos.</p>
        </div>
      </div>


      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        
        {/* Formulário de Criação */}
        <div className="lg:col-span-1">
          <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm">
            <h2 className="text-lg font-semibold text-slate-800 mb-6 flex items-center gap-2">
              <UserPlus className="w-5 h-5 text-indigo-500" />
              Novo Usuário
            </h2>

            {error && (
              <div className="mb-4 bg-red-50 border border-red-200 text-red-600 p-3 rounded-lg text-sm font-medium">
                {error}
              </div>
            )}
            
            {success && (
              <div className="mb-4 bg-emerald-50 border border-emerald-200 text-emerald-700 p-3 rounded-lg text-sm font-medium">
                {success}
              </div>
            )}

            <form onSubmit={handleCreateUser} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1.5">Nome Completo</label>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                    <User className="h-4 w-4 text-slate-400" />
                  </div>
                  <input
                    type="text"
                    value={formData.name}
                    onChange={(e) => setFormData({...formData, name: e.target.value})}
                    required
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl py-2 pl-10 pr-3 text-sm text-slate-800 placeholder-slate-400 focus:ring-2 focus:ring-indigo-500/50 outline-none transition-all"
                    placeholder="João Silva"
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1.5">Usuário ou E-mail</label>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                    <Mail className="h-4 w-4 text-slate-400" />
                  </div>
                  <input
                    type="text"
                    value={formData.email}
                    onChange={(e) => setFormData({...formData, email: e.target.value})}
                    required
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl py-2 pl-10 pr-3 text-sm text-slate-800 placeholder-slate-400 focus:ring-2 focus:ring-indigo-500/50 outline-none transition-all"
                    placeholder="joao ou joao@exemplo.com"
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1.5">Senha Padrão (Provisória)</label>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                    <KeyRound className="h-4 w-4 text-slate-400" />
                  </div>
                  <input
                    type="text"
                    value={formData.password}
                    onChange={(e) => setFormData({...formData, password: e.target.value})}
                    required
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl py-2 pl-10 pr-3 text-sm text-slate-800 placeholder-slate-400 focus:ring-2 focus:ring-indigo-500/50 outline-none transition-all"
                    placeholder="Padrão: 123"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={creating}
                className="w-full mt-2 bg-indigo-600 hover:bg-indigo-700 text-white font-medium py-2 px-4 rounded-xl shadow-sm flex items-center justify-center gap-2 transition-all disabled:opacity-70 text-sm"
              >
                {creating ? <Loader2 className="w-4 h-4 animate-spin" /> : <UserPlus className="w-4 h-4" />}
                Cadastrar Usuário
              </button>
            </form>
          </div>
        </div>

        {/* Lista de Usuários */}
        <div className="lg:col-span-2">
          <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm h-full flex flex-col">
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-lg font-semibold text-slate-800 flex items-center gap-2">
                <Users className="w-5 h-5 text-blue-500" />
                Usuários Cadastrados
              </h2>
              <div className="flex gap-2 items-center">
                <div className="bg-indigo-50 border border-indigo-100 rounded-lg px-4 py-1.5 flex items-center gap-2 text-indigo-700">
                  <span className="text-xs uppercase font-bold tracking-wider opacity-70">Total Gasto:</span>
                  <span className="font-mono font-semibold">⚡ {users.reduce((acc, user) => acc + (user.user_metadata?.total_tokens_used || 0), 0).toLocaleString()} tokens</span>
                </div>
                <button
                  onClick={handleResetAllTokens}
                  disabled={actionLoading === 'reset-tokens'}
                  className="text-xs text-amber-700 hover:text-amber-800 bg-amber-50 hover:bg-amber-100 py-1.5 px-3 rounded-lg transition-colors border border-amber-200 flex items-center gap-1"
                  title="Zerar contagem de tokens para todos os usuários"
                >
                  {actionLoading === 'reset-tokens' ? <Loader2 className="w-3 h-3 animate-spin" /> : <RefreshCw className="w-3 h-3" />}
                  Zerar Todos
                </button>
                <button 
                  onClick={fetchUsers} 
                  disabled={loading}
                  className="text-xs text-slate-500 hover:text-slate-800 bg-slate-100 hover:bg-slate-200 py-1.5 px-3 rounded-lg transition-colors border border-slate-200"
                >
                  Atualizar Lista
                </button>
              </div>
            </div>

            <div className="flex-1 overflow-auto rounded-xl border border-slate-200 bg-white">
              {loading ? (
                <div className="flex flex-col items-center justify-center h-48 text-slate-500">
                  <Loader2 className="w-8 h-8 animate-spin mb-3 text-indigo-500" />
                  <p>Carregando usuários do Supabase...</p>
                </div>
              ) : users.length === 0 ? (
                <div className="flex flex-col items-center justify-center h-48 text-slate-400">
                  <Users className="w-10 h-10 mb-3 opacity-50" />
                  <p>Nenhum usuário encontrado (além de você).</p>
                </div>
              ) : (
                <table className="w-full text-left text-sm text-slate-600">
                  <thead className="text-xs text-slate-500 uppercase bg-slate-50 sticky top-0 border-b border-slate-200">
                    <tr>
                      <th className="px-4 py-3 font-medium">Nome</th>
                      <th className="px-4 py-3 font-medium">E-mail</th>
                      <th className="px-4 py-3 font-medium">Senha</th>
                      <th className="px-4 py-3 font-medium text-center">Status</th>
                      <th className="px-4 py-3 font-medium text-right">Ações</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {users.map((user) => (
                      <tr key={user.id} className="hover:bg-slate-50 transition-colors">
                        <td className="px-4 py-3 text-slate-800 font-medium">
                          <div className="flex items-center gap-2">
                            <span>{user.user_metadata?.name || 'Sem Nome'}</span>
                            {user.email === 'pedrobirindelli@gmail.com' && (
                              <span className="inline-flex items-center rounded-md bg-indigo-50 px-2 py-0.5 text-xs font-medium text-indigo-700 ring-1 ring-inset ring-indigo-600/20">
                                Admin
                              </span>
                            )}
                          </div>
                          <div className="text-xs text-slate-500 mt-0.5 font-mono">
                            ⚡ {user.user_metadata?.total_tokens_used?.toLocaleString() || 0} tokens
                          </div>
                        </td>
                        <td className="px-4 py-3">{user.email}</td>
                        <td className="px-4 py-3 text-slate-700 font-mono text-sm">
                          {user.user_metadata?.raw_password || '********'}
                        </td>
                        <td className="px-4 py-3 text-center">
                          {user.email_confirmed_at ? (
                            <span className="inline-flex items-center rounded-md bg-emerald-50 px-2 py-0.5 text-xs font-medium text-emerald-700 ring-1 ring-inset ring-emerald-600/20">
                              Confirmado
                            </span>
                          ) : (
                            <span className="inline-flex items-center rounded-md bg-amber-50 px-2 py-0.5 text-xs font-medium text-amber-700 ring-1 ring-inset ring-amber-600/20">
                              Pendente
                            </span>
                          )}
                        </td>
                        <td className="px-4 py-3 text-right">
                          <div className="flex items-center justify-end gap-2">
                            <button
                              onClick={() => handleForceReset123(user.id, user.email)}
                              disabled={actionLoading === user.id}
                              className="px-2.5 py-1 text-xs font-semibold text-amber-700 bg-amber-50 hover:bg-amber-100 rounded-lg transition-colors border border-amber-200"
                              title="Resetar senha para 123"
                            >
                              {actionLoading === user.id ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : 'Resetar 123'}
                            </button>
                            <button
                              onClick={() => handleResetPassword(user.id, user.email)}
                              disabled={actionLoading === user.id}
                              className="p-1.5 text-indigo-600 hover:bg-indigo-50 rounded-lg transition-colors border border-transparent hover:border-indigo-200"
                              title="Definir Senha Personalizada"
                            >
                              {actionLoading === user.id ? <Loader2 className="w-4 h-4 animate-spin" /> : <KeyRound className="w-4 h-4" />}
                            </button>
                            {user.email !== 'pedrobirindelli@gmail.com' && (
                              <button
                                onClick={() => handleDeleteUser(user.id, user.email)}
                                disabled={actionLoading === user.id}
                                className="p-1.5 text-red-600 hover:bg-red-50 rounded-lg transition-colors border border-transparent hover:border-red-200"
                                title="Excluir Usuário"
                              >
                                {actionLoading === user.id ? <Loader2 className="w-4 h-4 animate-spin" /> : <Trash2 className="w-4 h-4" />}
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>
            
            <div className="mt-4 pt-4 border-t border-slate-200 text-xs text-slate-400">
              * O backend requer que o SUPABASE_SERVICE_ROLE_KEY esteja configurado no Coolify.
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
