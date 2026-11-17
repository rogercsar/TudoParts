import React, { useState, useEffect, useRef } from 'react';
import { 
  UserCircle, 
  Camera, 
  Trash2, 
  Mail, 
  Phone, 
  MapPin, 
  Building, 
  Check, 
  ArrowLeft, 
  ShieldCheck, 
  Key,
  Bell,
  Search, 
  FileText,
  BadgeCheck,
  CheckCircle2,
  Lock,
  Briefcase
} from 'lucide-react';
import { User } from '../types';
import { api } from '../services/api';
import { useDialog } from '../context/DialogContext';

interface ProfilePageProps {
  onBack: () => void;
  onToast: (msg: string) => void;
  onNavigate?: (view: string, param?: any) => void;
  backLabel?: string;
  onProfileUpdated?: (user: User) => void;
}

const DEFAULT_ADMIN_AVATAR = 'https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?auto=format&fit=crop&w=300&q=80';

export const ProfilePage: React.FC<ProfilePageProps> = ({ 
  onBack, 
  onToast, 
  backLabel = 'Voltar ao Dashboard',
  onProfileUpdated
}) => {
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [buscandoCep, setBuscandoCep] = useState(false);
  const [avatarImgError, setAvatarImgError] = useState(false);
  const { showAlert, showConfirm } = useDialog();

  // Usuário do sistema
  const [user, setUser] = useState<User>({
    id: 'usr_admin',
    nome: 'Roger César',
    email: 'admin@tudopartsecia.com.br',
    cargo: 'admin',
    ativo: true,
    criado_em: '2026-11-01T10:00:00Z',
    avatar_url: DEFAULT_ADMIN_AVATAR,
    telefone: '(65) 99911-6149',
    cpf: '',
    departamento: 'Diretoria & Operações',
    cep: '78110-400',
    endereco: 'Av. Couto Magalhães',
    numero: '2785',
    complemento: 'Sede Administrativa',
    bairro: 'Centro Norte',
    cidade: 'Várzea Grande',
    uf: 'MT',
    bio: 'Responsável pelo gerenciamento operacional, faturamento e catálogo geral da TudoParts.',
    notificacoes_email: true,
    notificacoes_pedidos: true,
    notificacoes_leads: true
  });

  // Alteração de senha
  const [senhaAtual, setSenhaAtual] = useState('');
  const [novaSenha, setNovaSenha] = useState('');
  const [confirmaNovaSenha, setConfirmaNovaSenha] = useState('');

  const fileInputRef = useRef<HTMLInputElement>(null);

  // Carregar dados do usuário do sistema
  useEffect(() => {
    const carregarPerfil = async () => {
      try {
        let localAvatar = '';
        const saved = localStorage.getItem('tudoparts_admin_profile');
        if (saved) {
          const parsed = JSON.parse(saved);
          localAvatar = parsed.avatar_url || '';
          if (parsed.nome === 'Administrador Geral') parsed.nome = 'Roger César';
          setUser(prev => ({ ...prev, ...parsed }));
        }

        // Busca do backend
        const res = await api.getUser('usr_admin');
        if (res && res.usuario) {
          setUser(prev => {
            // Se o backend tiver um /uploads/ quebrado mas o local tiver base64 válido, preserva o local
            const backendAvatar = res.usuario.avatar_url;
            const avatarFinal = (localAvatar && localAvatar.startsWith('data:image')) 
              ? localAvatar 
              : (backendAvatar || localAvatar || prev.avatar_url);

            const nomeFinal = (res.usuario.nome && res.usuario.nome !== 'Administrador Geral')
              ? res.usuario.nome
              : (prev.nome || 'Roger César');

            const combined = { ...prev, ...res.usuario, nome: nomeFinal, avatar_url: avatarFinal };
            localStorage.setItem('tudoparts_admin_profile', JSON.stringify(combined));
            return combined;
          });
        }
      } catch (err) {
        console.warn('Não foi possível carregar usuário do backend, usando dados locais.');
      } finally {
        setLoading(false);
      }
    };

    carregarPerfil();
  }, []);

  // Upload e Otimização Direta de Foto de Perfil do Operador
  const handlePhotoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith('image/')) {
      showAlert({
        title: 'Formato Não Suportado',
        message: 'Por favor, selecione um arquivo de imagem válido (JPG, PNG ou WEBP).',
        type: 'warning'
      });
      return;
    }

    if (file.size > 10 * 1024 * 1024) {
      showAlert({
        title: 'Arquivo Muito Grande',
        message: 'A imagem deve ter no máximo 10MB.',
        type: 'warning'
      });
      return;
    }

    setUploading(true);
    setAvatarImgError(false);

    const reader = new FileReader();
    reader.onload = (event) => {
      const src = event.target?.result as string;
      const img = new Image();
      img.onload = () => {
        try {
          // Otimiza e redimensiona para avatar quadrado compacto (máx 320x320)
          const canvas = document.createElement('canvas');
          const maxDim = 320;
          let width = img.width;
          let height = img.height;
          if (width > height) {
            if (width > maxDim) {
              height = Math.round((height * maxDim) / width);
              width = maxDim;
            }
          } else {
            if (height > maxDim) {
              width = Math.round((width * maxDim) / height);
              height = maxDim;
            }
          }
          canvas.width = width;
          canvas.height = height;
          const ctx = canvas.getContext('2d');
          if (ctx) {
            ctx.drawImage(img, 0, 0, width, height);
            const base64 = canvas.toDataURL('image/jpeg', 0.88);
            aplicarNovoAvatar(base64);
            return;
          }
        } catch (_) { }
        aplicarNovoAvatar(src);
      };
      img.onerror = () => {
        aplicarNovoAvatar(src);
      };
      img.src = src;
    };
    reader.onerror = () => {
      showAlert({
        title: 'Erro de Imagem',
        message: 'Falha ao processar arquivo de imagem.',
        type: 'error'
      });
      setUploading(false);
    };
    reader.readAsDataURL(file);
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const aplicarNovoAvatar = (novaUrl: string) => {
    const updated = { ...user, avatar_url: novaUrl };
    setUser(updated);
    setAvatarImgError(false);
    localStorage.setItem('tudoparts_admin_profile', JSON.stringify(updated));
    localStorage.setItem('tudoparts_admin_user_avatar', novaUrl);
    if (onProfileUpdated) onProfileUpdated(updated);
    setUploading(false);
    onToast('Foto do operador atualizada com sucesso!');

    // Persiste também no backend
    api.updateUser(user.id || 'usr_admin', { avatar_url: novaUrl }).catch((err) => {
      console.warn('Persistência remota do avatar informou:', err);
    });
  };

  const handleRemovePhoto = async () => {
    const ok = await showConfirm({
      title: 'Remover Foto de Perfil',
      message: 'Deseja realmente remover a foto do operador e retornar para o distintivo padrão?',
      confirmText: 'Sim, remover',
      isDanger: true
    });
    if (!ok) return;

    const updated = { ...user, avatar_url: '' };
    setUser(updated);
    setAvatarImgError(false);
    localStorage.setItem('tudoparts_admin_profile', JSON.stringify(updated));
    localStorage.removeItem('tudoparts_admin_user_avatar');
    if (onProfileUpdated) onProfileUpdated(updated);
    onToast('Foto removida.');

    api.updateUser(user.id || 'usr_admin', { avatar_url: '' }).catch(() => {});
  };

  // Busca de CEP automática via ViaCEP
  const handleBuscarCep = async () => {
    const cepLimpo = (user.cep || '').replace(/\D/g, '');
    if (cepLimpo.length !== 8) {
      await showAlert({
        title: 'CEP Inválido',
        message: 'Informe um CEP válido com 8 dígitos numéricos.',
        type: 'warning'
      });
      return;
    }

    setBuscandoCep(true);
    try {
      const res = await fetch(`https://viacep.com.br/ws/${cepLimpo}/json/`);
      const data = await res.json();
      if (data.erro) {
        await showAlert({
          title: 'CEP Não Localizado',
          message: 'O CEP informado não foi encontrado na base dos Correios. Por favor, preencha os dados do endereço manualmente.',
          type: 'info'
        });
        return;
      }

      setUser(prev => ({
        ...prev,
        endereco: data.logradouro || prev.endereco,
        bairro: data.bairro || prev.bairro,
        cidade: data.localidade || prev.cidade,
        uf: data.uf || prev.uf
      }));
      onToast(`Endereço preenchido: ${data.localidade} - ${data.uf}`);
    } catch {
      await showAlert({
        title: 'Falha na Consulta',
        message: 'Não foi possível buscar o CEP automaticamente. Preencha os campos manualmente.',
        type: 'warning'
      });
    } finally {
      setBuscandoCep(false);
    }
  };

  // Salvar perfil do operador
  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user.nome.trim()) {
      await showAlert({
        title: 'Campo Obrigatório',
        message: 'O nome do operador é obrigatório.',
        type: 'warning'
      });
      return;
    }
    if (!user.email.trim()) {
      await showAlert({
        title: 'Campo Obrigatório',
        message: 'O e-mail de acesso ao painel é obrigatório.',
        type: 'warning'
      });
      return;
    }

    if (novaSenha) {
      if (novaSenha.length < 4) {
        await showAlert({
          title: 'Senha Muito Curta',
          message: 'A nova senha deve ter pelo menos 4 caracteres.',
          type: 'warning'
        });
        return;
      }
      if (novaSenha !== confirmaNovaSenha) {
        await showAlert({
          title: 'Confirmação Incorreta',
          message: 'A confirmação da nova senha não confere com a senha digitada.',
          type: 'error'
        });
        return;
      }
    }

    setSaving(true);
    try {
      const payload: any = {
        ...user,
        ...(novaSenha ? { senha: novaSenha } : {})
      };

      try {
        await api.updateUser(user.id || 'usr_admin', payload);
      } catch (err) {
        console.warn('Backend update avisou:', err);
      }

      localStorage.setItem('tudoparts_admin_profile', JSON.stringify(user));
      localStorage.setItem('tudoparts_admin_user_name', user.nome);
      if (user.avatar_url) {
        localStorage.setItem('tudoparts_admin_user_avatar', user.avatar_url);
      }

      if (onProfileUpdated) {
        onProfileUpdated(user);
      }

      setSenhaAtual('');
      setNovaSenha('');
      setConfirmaNovaSenha('');
      onToast('Perfil do operador salvo com sucesso!');
    } catch (err: any) {
      await showAlert({
        title: 'Erro ao Salvar Perfil',
        message: err.message || 'Ocorreu um erro ao salvar as alterações do perfil.',
        type: 'error'
      });
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center p-20 text-slate-500 text-sm">
        Carregando dados do operador do sistema...
      </div>
    );
  }

  return (
    <div className="w-full space-y-6">
      {/* Barra de Topo com Navegação e Ação */}
      <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-slate-200">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onBack}
            className="p-2 rounded-xl bg-white border border-slate-200 text-slate-600 hover:text-slate-900 hover:border-[#d4af37] transition-all cursor-pointer shadow-sm"
            title={backLabel}
          >
            <ArrowLeft className="w-4 h-4" />
          </button>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="font-display font-extrabold text-2xl text-slate-900">
                Perfil do Usuário do Sistema
              </h1>
              <span className="px-2.5 py-0.5 rounded-full text-[10px] font-extrabold bg-emerald-50 text-emerald-700 border border-emerald-200 inline-flex items-center gap-1">
                <BadgeCheck className="w-3 h-3 text-emerald-600" />
                <span>Operador Ativo</span>
              </span>
            </div>
            <p className="text-xs text-slate-500 mt-0.5">
              Gerencie suas credenciais de operador, dados pessoais de contato, endereço e preferências do Painel Administrativo.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onBack}
            className="px-4 py-2 rounded-xl bg-white border border-slate-200 text-xs font-bold text-slate-700 hover:bg-slate-50 transition-all cursor-pointer shadow-sm"
          >
            {backLabel}
          </button>
          <button
            type="button"
            onClick={handleSave}
            disabled={saving}
            className="px-5 py-2.5 rounded-xl gold-gradient text-black font-extrabold text-xs inline-flex items-center gap-1.5 hover:brightness-110 shadow-lg shadow-[#d4af37]/20 transition-all cursor-pointer disabled:opacity-50"
          >
            <Check className="w-4 h-4" />
            <span>{saving ? 'Salvando...' : 'Salvar Alterações'}</span>
          </button>
        </div>
      </div>

      <form onSubmit={handleSave} className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* COLUNA ESQUERDA: FOTO, RESUMO E CREDENCIAIS (4 COLS) */}
        <div className="lg:col-span-4 space-y-6">
          {/* Card Foto do Operador */}
          <div className="bg-white border border-slate-200/90 rounded-3xl p-6 shadow-sm flex flex-col items-center text-center relative overflow-hidden">
            <div className="absolute top-0 inset-x-0 h-1.5 gold-gradient"></div>

            {/* Avatar */}
            <div className="relative group my-2">
              <div className="w-28 h-28 rounded-full bg-slate-100 border-4 border-white shadow-lg overflow-hidden flex items-center justify-center relative">
                {user.avatar_url && !avatarImgError ? (
                  <img
                    src={user.avatar_url}
                    alt={user.nome || 'Operador'}
                    onError={() => setAvatarImgError(true)}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <div className="w-full h-full bg-[#d4af37]/20 border border-[#d4af37]/40 text-[#f3d079] flex items-center justify-center font-bold text-3xl font-display">
                    {(user.nome || 'A').charAt(0).toUpperCase()}
                  </div>
                )}

                {uploading && (
                  <div className="absolute inset-0 bg-black/75 flex items-center justify-center text-white text-xs font-bold">
                    Processando...
                  </div>
                )}
              </div>

              {/* Botão de câmera sobreposto */}
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="absolute bottom-0 right-0 w-9 h-9 rounded-full bg-slate-900 text-white flex items-center justify-center shadow-md hover:bg-[#aa820a] transition-colors cursor-pointer border-2 border-white"
                title="Carregar foto"
              >
                <Camera className="w-4 h-4" />
              </button>
            </div>

            <input
              type="file"
              ref={fileInputRef}
              onChange={handlePhotoUpload}
              accept="image/png,image/jpeg,image/webp"
              className="hidden"
            />

            <h2 className="font-display font-extrabold text-base text-slate-900 mt-2">
              {user.nome || 'Operador do Painel'}
            </h2>
            <span className="text-xs text-slate-500">{user.email}</span>

            <div className="mt-3 inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-slate-100 text-slate-700 text-[11px] font-bold uppercase tracking-wider">
              <Briefcase className="w-3 h-3 text-[#aa820a]" />
              <span>
                {user.cargo === 'admin'
                  ? 'Administrador Geral'
                  : user.cargo === 'vendedor'
                  ? 'Consultor Comercial'
                  : 'Almoxarifado & Estoque'}
              </span>
            </div>

            {/* Ações de foto */}
            <div className="flex items-center gap-2 mt-4 pt-4 border-t border-slate-100 w-full justify-center">
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="px-3 py-1.5 rounded-xl bg-slate-100 text-slate-700 hover:bg-slate-200 text-xs font-bold transition-colors cursor-pointer inline-flex items-center gap-1"
              >
                <Camera className="w-3.5 h-3.5 text-slate-500" />
                <span>Alterar Foto</span>
              </button>
              {user.avatar_url && (
                <button
                  type="button"
                  onClick={handleRemovePhoto}
                  className="px-3 py-1.5 rounded-xl bg-rose-50 text-rose-600 hover:bg-rose-100 text-xs font-bold transition-colors cursor-pointer inline-flex items-center gap-1"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>Remover</span>
                </button>
              )}
            </div>
          </div>

          {/* Card Detalhes do Acesso */}
          <div className="bg-white border border-slate-200/90 rounded-3xl p-6 shadow-sm space-y-4">
            <h3 className="font-bold text-sm text-slate-900 flex items-center gap-2">
              <ShieldCheck className="w-4 h-4 text-[#aa820a]" />
              <span>Acesso & Sistema</span>
            </h3>

            <div className="space-y-2.5 text-xs">
              <div className="flex justify-between py-1.5 border-b border-slate-100">
                <span className="text-slate-500">ID do Operador:</span>
                <span className="font-mono font-bold text-slate-700">{user.id || 'usr_admin'}</span>
              </div>
              <div className="flex justify-between py-1.5 border-b border-slate-100">
                <span className="text-slate-500">Filial de Atuação:</span>
                <span className="font-semibold text-slate-700">Matriz Várzea Grande - MT</span>
              </div>
              <div className="flex justify-between py-1.5 border-b border-slate-100">
                <span className="text-slate-500">Departamento:</span>
                <span className="font-semibold text-slate-700">{user.departamento || 'Operações'}</span>
              </div>
              <div className="flex justify-between py-1.5">
                <span className="text-slate-500">Status da Conta:</span>
                <span className="text-emerald-700 font-bold">Ativa & Habilitada</span>
              </div>
            </div>
          </div>

          {/* Card Segurança / Senha */}
          <div className="bg-white border border-slate-200/90 rounded-3xl p-6 shadow-sm space-y-4">
            <h3 className="font-bold text-sm text-slate-900 flex items-center gap-2">
              <Key className="w-4 h-4 text-[#aa820a]" />
              <span>Alterar Senha de Acesso</span>
            </h3>

            <div className="space-y-3 text-xs">
              <div>
                <label className="block text-slate-700 font-bold mb-1">Nova Senha</label>
                <div className="relative">
                  <input
                    type="password"
                    placeholder="Mínimo 4 caracteres"
                    value={novaSenha}
                    onChange={(e) => setNovaSenha(e.target.value)}
                    className="w-full h-10 px-3 pr-8 bg-slate-50 border border-slate-200 rounded-xl text-slate-900 outline-none focus:border-[#d4af37] focus:bg-white"
                  />
                  <Lock className="w-4 h-4 text-slate-400 absolute right-3 top-3 pointer-events-none" />
                </div>
              </div>

              <div>
                <label className="block text-slate-700 font-bold mb-1">Confirmar Nova Senha</label>
                <div className="relative">
                  <input
                    type="password"
                    placeholder="Repita a nova senha"
                    value={confirmaNovaSenha}
                    onChange={(e) => setConfirmaNovaSenha(e.target.value)}
                    className="w-full h-10 px-3 pr-8 bg-slate-50 border border-slate-200 rounded-xl text-slate-900 outline-none focus:border-[#d4af37] focus:bg-white"
                  />
                  <Lock className="w-4 h-4 text-slate-400 absolute right-3 top-3 pointer-events-none" />
                </div>
              </div>

              <p className="text-[11px] text-slate-500">
                Deixe os campos em branco se não desejar alterar sua senha de acesso.
              </p>
            </div>
          </div>
        </div>

        {/* COLUNA DIREITA: DADOS PESSOAIS, ENDEREÇO E NOTIFICAÇÕES (8 COLS) */}
        <div className="lg:col-span-8 space-y-6">
          {/* Card 1: Dados Pessoais & Corporativos */}
          <div className="bg-white border border-slate-200/90 rounded-3xl p-6 sm:p-8 shadow-sm space-y-5">
            <div className="flex items-center gap-2.5 pb-3 border-b border-slate-100">
              <UserCircle className="w-5 h-5 text-[#aa820a]" />
              <div>
                <h3 className="font-display font-extrabold text-base text-slate-900">
                  Identificação do Operador
                </h3>
                <p className="text-xs text-slate-500">
                  Dados de identificação utilizados nos relatórios, pedidos emitidos e logs do sistema.
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
              <div className="sm:col-span-2">
                <label className="block text-slate-700 font-bold mb-1">Nome Completo *</label>
                <input
                  type="text"
                  required
                  value={user.nome}
                  onChange={(e) => setUser({ ...user, nome: e.target.value })}
                  placeholder="Ex: Carlos Alberto Ferreira"
                  className="w-full h-11 px-3.5 bg-slate-50 border border-slate-200 rounded-xl text-slate-900 outline-none focus:border-[#d4af37] focus:bg-white text-sm"
                />
              </div>

              <div>
                <label className="block text-slate-700 font-bold mb-1">E-mail Corporativo (Login) *</label>
                <div className="relative">
                  <input
                    type="email"
                    required
                    value={user.email}
                    onChange={(e) => setUser({ ...user, email: e.target.value })}
                    placeholder="admin@tudopartsecia.com.br"
                    className="w-full h-10 px-3 pl-9 bg-slate-50 border border-slate-200 rounded-xl text-slate-900 outline-none focus:border-[#d4af37] focus:bg-white"
                  />
                  <Mail className="w-4 h-4 text-slate-400 absolute left-3 top-3 pointer-events-none" />
                </div>
              </div>

              <div>
                <label className="block text-slate-700 font-bold mb-1">WhatsApp / Telefone de Contato</label>
                <div className="relative">
                  <input
                    type="text"
                    value={user.telefone || ''}
                    onChange={(e) => setUser({ ...user, telefone: e.target.value })}
                    placeholder="(65) 99911-6149"
                    className="w-full h-10 px-3 pl-9 bg-slate-50 border border-slate-200 rounded-xl text-slate-900 outline-none focus:border-[#d4af37] focus:bg-white"
                  />
                  <Phone className="w-4 h-4 text-slate-400 absolute left-3 top-3 pointer-events-none" />
                </div>
              </div>

              <div>
                <label className="block text-slate-700 font-bold mb-1">CPF do Operador</label>
                <input
                  type="text"
                  value={user.cpf || ''}
                  onChange={(e) => setUser({ ...user, cpf: e.target.value })}
                  placeholder="000.000.000-00"
                  className="w-full h-10 px-3 bg-slate-50 border border-slate-200 rounded-xl text-slate-900 outline-none focus:border-[#d4af37] focus:bg-white"
                />
              </div>

              <div>
                <label className="block text-slate-700 font-bold mb-1">Departamento / Setor</label>
                <select
                  value={user.departamento || 'Diretoria & Operações'}
                  onChange={(e) => setUser({ ...user, departamento: e.target.value })}
                  className="w-full h-10 px-3 bg-slate-50 border border-slate-200 rounded-xl text-slate-900 outline-none focus:border-[#d4af37] focus:bg-white font-semibold"
                >
                  <option value="Diretoria & Operações">Diretoria & Operações</option>
                  <option value="Comercial & Vendas">Comercial & Vendas</option>
                  <option value="Expedição, Logística & Fretes">Expedição, Logística & Fretes</option>
                  <option value="Almoxarifado & Estoque">Almoxarifado & Estoque</option>
                  <option value="Financeiro & Fiscal">Financeiro & Fiscal</option>
                  <option value="TI & Suporte Técnico">TI & Suporte Técnico</option>
                </select>
              </div>

              <div className="sm:col-span-2">
                <label className="block text-slate-700 font-bold mb-1">Cargo / Função no Sistema</label>
                <select
                  value={user.cargo}
                  onChange={(e: any) => setUser({ ...user, cargo: e.target.value })}
                  className="w-full h-10 px-3 bg-slate-50 border border-slate-200 rounded-xl text-slate-900 outline-none focus:border-[#d4af37] focus:bg-white font-semibold"
                >
                  <option value="admin">Administrador Geral (Acesso Irrestrito)</option>
                  <option value="vendedor">Consultor Comercial / Vendedor (Leads, Pedidos e Catálogo)</option>
                  <option value="estoque">Almoxarifado / Estoque (Separação, Expedição e Saldo)</option>
                </select>
              </div>

              <div className="sm:col-span-2">
                <label className="block text-slate-700 font-bold mb-1">Anotações / Descrição da Função</label>
                <textarea
                  rows={2}
                  value={user.bio || ''}
                  onChange={(e) => setUser({ ...user, bio: e.target.value })}
                  placeholder="Informações adicionais sobre o operador..."
                  className="w-full p-3 bg-slate-50 border border-slate-200 rounded-xl text-slate-900 outline-none focus:border-[#d4af37] focus:bg-white resize-none"
                />
              </div>
            </div>
          </div>

          {/* Card 2: Endereço do Operador / Base de Trabalho */}
          <div className="bg-white border border-slate-200/90 rounded-3xl p-6 sm:p-8 shadow-sm space-y-5">
            <div className="flex items-center gap-2.5 pb-3 border-b border-slate-100">
              <MapPin className="w-5 h-5 text-[#aa820a]" />
              <div>
                <h3 className="font-display font-extrabold text-base text-slate-900">
                  Endereço do Usuário / Base Operacional
                </h3>
                <p className="text-xs text-slate-500">
                  Endereço pessoal ou local de lotação para fins de registro interno da empresa.
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 text-xs">
              <div className="sm:col-span-4">
                <label className="block text-slate-700 font-bold mb-1">CEP</label>
                <div className="flex gap-1.5">
                  <input
                    type="text"
                    value={user.cep || ''}
                    onChange={(e) => setUser({ ...user, cep: e.target.value })}
                    onBlur={handleBuscarCep}
                    placeholder="78110-400"
                    className="w-full h-10 px-3 bg-slate-50 border border-slate-200 rounded-xl text-slate-900 outline-none focus:border-[#d4af37] focus:bg-white"
                  />
                  <button
                    type="button"
                    onClick={handleBuscarCep}
                    disabled={buscandoCep}
                    className="px-3 rounded-xl bg-slate-900 text-white text-xs font-bold hover:bg-[#aa820a] transition-colors cursor-pointer flex items-center justify-center flex-shrink-0"
                    title="Buscar dados no ViaCEP"
                  >
                    <Search className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>

              <div className="sm:col-span-8">
                <label className="block text-slate-700 font-bold mb-1">Logradouro / Endereço</label>
                <input
                  type="text"
                  value={user.endereco || ''}
                  onChange={(e) => setUser({ ...user, endereco: e.target.value })}
                  placeholder="Ex: Av. Couto Magalhães"
                  className="w-full h-10 px-3 bg-slate-50 border border-slate-200 rounded-xl text-slate-900 outline-none focus:border-[#d4af37] focus:bg-white"
                />
              </div>

              <div className="sm:col-span-3">
                <label className="block text-slate-700 font-bold mb-1">Número</label>
                <input
                  type="text"
                  value={user.numero || ''}
                  onChange={(e) => setUser({ ...user, numero: e.target.value })}
                  placeholder="2785"
                  className="w-full h-10 px-3 bg-slate-50 border border-slate-200 rounded-xl text-slate-900 outline-none focus:border-[#d4af37] focus:bg-white"
                />
              </div>

              <div className="sm:col-span-4">
                <label className="block text-slate-700 font-bold mb-1">Complemento</label>
                <input
                  type="text"
                  value={user.complemento || ''}
                  onChange={(e) => setUser({ ...user, complemento: e.target.value })}
                  placeholder="Apto, Sala, Galpão..."
                  className="w-full h-10 px-3 bg-slate-50 border border-slate-200 rounded-xl text-slate-900 outline-none focus:border-[#d4af37] focus:bg-white"
                />
              </div>

              <div className="sm:col-span-5">
                <label className="block text-slate-700 font-bold mb-1">Bairro</label>
                <input
                  type="text"
                  value={user.bairro || ''}
                  onChange={(e) => setUser({ ...user, bairro: e.target.value })}
                  placeholder="Centro Norte"
                  className="w-full h-10 px-3 bg-slate-50 border border-slate-200 rounded-xl text-slate-900 outline-none focus:border-[#d4af37] focus:bg-white"
                />
              </div>

              <div className="sm:col-span-8">
                <label className="block text-slate-700 font-bold mb-1">Cidade</label>
                <input
                  type="text"
                  value={user.cidade || ''}
                  onChange={(e) => setUser({ ...user, cidade: e.target.value })}
                  placeholder="Várzea Grande"
                  className="w-full h-10 px-3 bg-slate-50 border border-slate-200 rounded-xl text-slate-900 outline-none focus:border-[#d4af37] focus:bg-white"
                />
              </div>

              <div className="sm:col-span-4">
                <label className="block text-slate-700 font-bold mb-1">UF</label>
                <input
                  type="text"
                  maxLength={2}
                  value={user.uf || ''}
                  onChange={(e) => setUser({ ...user, uf: e.target.value.toUpperCase() })}
                  placeholder="MT"
                  className="w-full h-10 px-3 bg-slate-50 border border-slate-200 rounded-xl text-slate-900 outline-none focus:border-[#d4af37] focus:bg-white uppercase font-bold text-center"
                />
              </div>
            </div>
          </div>

          {/* Card 3: Preferências de Alertas & Notificações do Painel */}
          <div className="bg-white border border-slate-200/90 rounded-3xl p-6 sm:p-8 shadow-sm space-y-4">
            <div className="flex items-center gap-2.5 pb-3 border-b border-slate-100">
              <Bell className="w-5 h-5 text-[#aa820a]" />
              <div>
                <h3 className="font-display font-extrabold text-base text-slate-900">
                  Alertas & Notificações Operacionais
                </h3>
                <p className="text-xs text-slate-500">
                  Configure quais avisos de rotina este operador deve receber ativamente no painel.
                </p>
              </div>
            </div>

            <div className="space-y-3">
              <label className="flex items-start gap-3 p-3 rounded-2xl bg-slate-50 border border-slate-200/80 cursor-pointer hover:bg-slate-100/70 transition-colors">
                <input
                  type="checkbox"
                  checked={user.notificacoes_pedidos !== false}
                  onChange={(e) => setUser({ ...user, notificacoes_pedidos: e.target.checked })}
                  className="mt-0.5 w-4 h-4 text-[#d4af37] rounded focus:ring-0 cursor-pointer"
                />
                <div>
                  <b className="text-xs text-slate-900 block font-bold">
                    Notificações de Novos Pedidos & DAVs
                  </b>
                  <span className="text-[11px] text-slate-500 block">
                    Alerta em tempo real quando uma nova compra for finalizada pelo cliente na loja virtual ou televendas.
                  </span>
                </div>
              </label>

              <label className="flex items-start gap-3 p-3 rounded-2xl bg-slate-50 border border-slate-200/80 cursor-pointer hover:bg-slate-100/70 transition-colors">
                <input
                  type="checkbox"
                  checked={user.notificacoes_leads !== false}
                  onChange={(e) => setUser({ ...user, notificacoes_leads: e.target.checked })}
                  className="mt-0.5 w-4 h-4 text-[#d4af37] rounded focus:ring-0 cursor-pointer"
                />
                <div>
                  <b className="text-xs text-slate-900 block font-bold">
                    Alertas de Novos Leads & Pré-Cadastros
                  </b>
                  <span className="text-[11px] text-slate-500 block">
                    Avisa quando um cliente preencher o formulário para visualizar preços de atacado.
                  </span>
                </div>
              </label>

              <label className="flex items-start gap-3 p-3 rounded-2xl bg-slate-50 border border-slate-200/80 cursor-pointer hover:bg-slate-100/70 transition-colors">
                <input
                  type="checkbox"
                  checked={user.notificacoes_email !== false}
                  onChange={(e) => setUser({ ...user, notificacoes_email: e.target.checked })}
                  className="mt-0.5 w-4 h-4 text-[#d4af37] rounded focus:ring-0 cursor-pointer"
                />
                <div>
                  <b className="text-xs text-slate-900 block font-bold">
                    Resumo Diário por E-mail
                  </b>
                  <span className="text-[11px] text-slate-500 block">
                    Receber no e-mail corporativo o fechamento diário de pedidos e estoque com saldo crítico.
                  </span>
                </div>
              </label>
            </div>
          </div>

          {/* Botão Salvar Flutuante / Final */}
          <div className="flex items-center justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={onBack}
              className="px-5 py-2.5 rounded-xl bg-slate-100 text-slate-700 font-bold hover:bg-slate-200 cursor-pointer text-xs transition-colors"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={saving}
              className="px-6 py-2.5 rounded-xl gold-gradient text-black font-extrabold text-xs inline-flex items-center gap-1.5 hover:brightness-110 shadow-lg shadow-[#d4af37]/20 transition-all cursor-pointer disabled:opacity-50"
            >
              <Check className="w-4 h-4" />
              <span>{saving ? 'Gravando Alterações...' : 'Salvar Perfil do Operador'}</span>
            </button>
          </div>
        </div>
      </form>
    </div>
  );
};
