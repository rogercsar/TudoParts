import React, { useState, useEffect } from 'react';
import {
  X,
  User,
  Building2,
  Lock,
  Mail,
  Phone,
  MapPin,
  Eye,
  EyeOff,
  CheckCircle2,
  AlertCircle,
  Sparkles,
  ArrowRight
} from 'lucide-react';
import { useCustomerAuth } from '../../context/CustomerAuthContext';

interface CustomerAuthModalProps {
  onSuccessToast?: (msg: string) => void;
}

export const CustomerAuthModal: React.FC<CustomerAuthModalProps> = ({ onSuccessToast }) => {
  const { authModalOpen, closeAuthModal, initialTab, login, register } = useCustomerAuth();

  const [activeTab, setActiveTab] = useState<'login' | 'register'>('login');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  // Form Login
  const [loginIdentificador, setLoginIdentificador] = useState('');
  const [loginSenha, setLoginSenha] = useState('');

  // Form Cadastro
  const [regTipoPessoa, setRegTipoPessoa] = useState<'PJ' | 'PF'>('PJ');
  const [regNome, setRegNome] = useState('');
  const [regNomeFantasia, setRegNomeFantasia] = useState('');
  const [regDocumento, setRegDocumento] = useState('');
  const [regInscricaoEstadual, setRegInscricaoEstadual] = useState('');
  const [regEmail, setRegEmail] = useState('');
  const [regSenha, setRegSenha] = useState('');
  const [regTelefone, setRegTelefone] = useState('');
  const [regWhatsapp, setRegWhatsapp] = useState('');
  const [regSegmento, setRegSegmento] = useState('Agronegócio / Frotista');
  const [regCep, setRegCep] = useState('');
  const [regEndereco, setRegEndereco] = useState('');
  const [regNumero, setRegNumero] = useState('');
  const [regComplemento, setRegComplemento] = useState('');
  const [regBairro, setRegBairro] = useState('');
  const [regCidade, setRegCidade] = useState('Cuiabá');
  const [regUf, setRegUf] = useState('MT');
  const [buscandoCep, setBuscandoCep] = useState(false);

  useEffect(() => {
    if (authModalOpen) {
      setActiveTab(initialTab);
      setErrorMessage(null);
    }
  }, [authModalOpen, initialTab]);

  if (!authModalOpen) return null;

  const handleBuscarCep = async () => {
    const limpo = regCep.replace(/\D/g, '');
    if (limpo.length !== 8) {
      setErrorMessage('Informe um CEP válido com 8 dígitos.');
      return;
    }
    setBuscandoCep(true);
    setErrorMessage(null);
    try {
      const res = await fetch(`https://viacep.com.br/ws/${limpo}/json/`);
      const data = await res.json();
      if (!data.erro) {
        setRegEndereco(data.logradouro || '');
        setRegBairro(data.bairro || '');
        setRegCidade(data.localidade || 'Cuiabá');
        setRegUf(data.uf || 'MT');
      } else {
        setErrorMessage('CEP não encontrado na base dos Correios.');
      }
    } catch {
      setErrorMessage('Não foi possível consultar o CEP automaticamente.');
    } finally {
      setBuscandoCep(false);
    }
  };

  const handleLoginSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);
    setLoading(true);
    try {
      const res = await login(loginIdentificador, loginSenha);
      if (onSuccessToast) {
        onSuccessToast(res.mensagem || `Bem-vindo, ${res.cliente.nome}!`);
      }
    } catch (err: any) {
      setErrorMessage(err.message || 'Falha ao autenticar. Verifique seus dados.');
    } finally {
      setLoading(false);
    }
  };

  const handleRegisterSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);

    if (regSenha.length < 4) {
      setErrorMessage('A senha deve conter ao menos 4 caracteres.');
      return;
    }

    setLoading(true);
    try {
      const payload = {
        tipo_pessoa: regTipoPessoa,
        nome: regNome,
        razao_social: regTipoPessoa === 'PJ' ? regNome : undefined,
        nome_fantasia: regNomeFantasia,
        documento: regDocumento,
        inscricao_estadual: regInscricaoEstadual,
        email: regEmail,
        senha: regSenha,
        telefone: regTelefone,
        whatsapp: regWhatsapp || regTelefone,
        segmento: regSegmento,
        cep: regCep,
        endereco: regEndereco,
        numero: regNumero,
        complemento: regComplemento,
        bairro: regBairro,
        cidade: regCidade,
        uf: regUf,
      };

      const res = await register(payload);
      if (onSuccessToast) {
        onSuccessToast(res.mensagem || 'Cadastro realizado com sucesso!');
      }
    } catch (err: any) {
      setErrorMessage(err.message || 'Falha ao realizar cadastro.');
    } finally {
      setLoading(false);
    }
  };

  const handleFillDemoClient = () => {
    setLoginIdentificador('compras@horizontesul.com.br');
    setLoginSenha('123456');
    setErrorMessage(null);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/70 backdrop-blur-sm animate-in fade-in duration-200">
      <div className="bg-white border border-slate-200 rounded-3xl w-full max-w-lg max-h-[92vh] flex flex-col shadow-2xl overflow-hidden">
        {/* Topo / Header do Modal */}
        <div className="bg-[#121417] text-white p-5 sm:p-6 border-b border-[#242932] relative">
          <button
            onClick={closeAuthModal}
            className="absolute top-5 right-5 w-8 h-8 rounded-full bg-[#1b1f26] text-slate-400 hover:text-white flex items-center justify-center transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>

          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-[#d4af37]/20 border border-[#d4af37]/40 flex items-center justify-center text-[#f3d079]">
              <Lock className="w-5 h-5" />
            </div>
            <div>
              <h2 className="font-display font-extrabold text-lg text-white">
                {activeTab === 'login' ? 'Acessar Conta do E-commerce' : 'Criar Conta de Cliente'}
              </h2>
              <p className="text-xs text-slate-400">
                TudoParts · Peças & Componentes Industriais
              </p>
            </div>
          </div>

          {/* Abas Alternáveis */}
          <div className="flex rounded-xl bg-[#171a1f] p-1 mt-4 border border-[#242932]">
            <button
              type="button"
              onClick={() => {
                setActiveTab('login');
                setErrorMessage(null);
              }}
              className={`flex-1 py-2 text-xs font-bold rounded-lg transition-all cursor-pointer ${
                activeTab === 'login'
                  ? 'gold-gradient text-black shadow-md shadow-[#d4af37]/20'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              Já sou Cliente (Entrar)
            </button>
            <button
              type="button"
              onClick={() => {
                setActiveTab('register');
                setErrorMessage(null);
              }}
              className={`flex-1 py-2 text-xs font-bold rounded-lg transition-all cursor-pointer ${
                activeTab === 'register'
                  ? 'gold-gradient text-black shadow-md shadow-[#d4af37]/20'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              Criar Nova Conta (Cadastro)
            </button>
          </div>
        </div>

        {/* Corpo do Modal com Scroll */}
        <div className="p-5 sm:p-6 overflow-y-auto flex-1 text-slate-800 text-xs">
          {errorMessage && (
            <div className="mb-4 p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 flex items-start gap-2">
              <AlertCircle className="w-4 h-4 text-rose-500 mt-0.5 flex-shrink-0" />
              <span>{errorMessage}</span>
            </div>
          )}

          {/* ================= ABA LOGIN ================= */}
          {activeTab === 'login' && (
            <form onSubmit={handleLoginSubmit} className="space-y-4">
              <div>
                <label className="block text-slate-700 font-bold mb-1">
                  E-mail ou Documento (CPF / CNPJ) *
                </label>
                <div className="relative">
                  <User className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
                  <input
                    type="text"
                    required
                    value={loginIdentificador}
                    onChange={(e) => setLoginIdentificador(e.target.value)}
                    placeholder="compras@empresa.com.br ou CNPJ / CPF"
                    className="w-full h-10 pl-9 pr-3 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-900 outline-none focus:border-[#d4af37] focus:bg-white transition-all"
                  />
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="text-slate-700 font-bold">Sua Senha de Acesso *</label>
                  <span className="text-[11px] text-[#aa820a] hover:underline cursor-pointer">
                    Esqueceu a senha?
                  </span>
                </div>
                <div className="relative">
                  <Lock className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
                  <input
                    type={showPassword ? 'text' : 'password'}
                    required
                    value={loginSenha}
                    onChange={(e) => setLoginSenha(e.target.value)}
                    placeholder="Digite sua senha cadastrada"
                    className="w-full h-10 pl-9 pr-10 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-900 outline-none focus:border-[#d4af37] focus:bg-white transition-all"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-3 top-2.5 text-slate-400 hover:text-slate-700 cursor-pointer"
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              {/* Botão de Preenchimento Rápido para Demonstração */}
              <div className="p-3 bg-amber-50/80 border border-amber-200/80 rounded-2xl flex items-center justify-between">
                <div>
                  <b className="text-[11px] text-amber-900 block font-bold flex items-center gap-1">
                    <Sparkles className="w-3 h-3 text-[#aa820a]" /> Teste de Demonstração
                  </b>
                  <span className="text-[10px] text-amber-800">
                    Cliente PJ: compras@horizontesul.com.br (Senha: 123456)
                  </span>
                </div>
                <button
                  type="button"
                  onClick={handleFillDemoClient}
                  className="px-2.5 py-1 rounded-lg bg-white border border-amber-300 text-amber-900 font-bold text-[10px] hover:bg-amber-100 cursor-pointer shadow-sm"
                >
                  Preencher
                </button>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full h-11 rounded-xl gold-gradient text-black font-extrabold text-xs inline-flex items-center justify-center gap-2 hover:brightness-110 shadow-lg shadow-[#d4af37]/20 cursor-pointer transition-all disabled:opacity-50"
              >
                {loading ? 'Validando Acesso...' : 'Entrar na Conta'}
                <ArrowRight className="w-4 h-4" />
              </button>

              <div className="text-center pt-2">
                <span className="text-slate-500 text-[11px]">Ainda não possui uma conta? </span>
                <button
                  type="button"
                  onClick={() => {
                    setActiveTab('register');
                    setErrorMessage(null);
                  }}
                  className="text-[#aa820a] font-bold hover:underline cursor-pointer text-[11px]"
                >
                  Criar conta grátis agora
                </button>
              </div>
            </form>
          )}

          {/* ================= ABA CADASTRO ================= */}
          {activeTab === 'register' && (
            <form onSubmit={handleRegisterSubmit} className="space-y-3.5">
              {/* Seletor PF / PJ */}
              <div className="flex items-center gap-4 p-2.5 bg-slate-50 border border-slate-200 rounded-2xl">
                <span className="font-bold text-slate-700">Tipo:</span>
                <label className="flex items-center gap-1.5 cursor-pointer font-bold text-slate-800">
                  <input
                    type="radio"
                    name="reg_tipo_pessoa"
                    value="PJ"
                    checked={regTipoPessoa === 'PJ'}
                    onChange={() => setRegTipoPessoa('PJ')}
                    className="accent-[#d4af37]"
                  />
                  <span>Pessoa Jurídica (Empresa / CNPJ)</span>
                </label>
                <label className="flex items-center gap-1.5 cursor-pointer font-bold text-slate-800 ml-2">
                  <input
                    type="radio"
                    name="reg_tipo_pessoa"
                    value="PF"
                    checked={regTipoPessoa === 'PF'}
                    onChange={() => setRegTipoPessoa('PF')}
                    className="accent-[#d4af37]"
                  />
                  <span>Pessoa Física (Produtor / CPF)</span>
                </label>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="sm:col-span-2">
                  <label className="block text-slate-700 font-bold mb-1">
                    {regTipoPessoa === 'PJ' ? 'Razão Social / Nome da Empresa *' : 'Nome Completo *'}
                  </label>
                  <input
                    type="text"
                    required
                    value={regNome}
                    onChange={(e) => setRegNome(e.target.value)}
                    placeholder={regTipoPessoa === 'PJ' ? 'Ex: Agropecuária Primavera Ltda' : 'Ex: Carlos Alberto Souza'}
                    className="w-full h-10 px-3 bg-slate-50 border border-slate-200 rounded-xl text-slate-900 outline-none focus:border-[#d4af37] focus:bg-white"
                  />
                </div>

                {regTipoPessoa === 'PJ' && (
                  <div>
                    <label className="block text-slate-700 font-bold mb-1">Nome Fantasia</label>
                    <input
                      type="text"
                      value={regNomeFantasia}
                      onChange={(e) => setRegNomeFantasia(e.target.value)}
                      placeholder="Ex: Fazenda Primavera"
                      className="w-full h-10 px-3 bg-slate-50 border border-slate-200 rounded-xl text-slate-900 outline-none focus:border-[#d4af37] focus:bg-white"
                    />
                  </div>
                )}

                <div>
                  <label className="block text-slate-700 font-bold mb-1">
                    {regTipoPessoa === 'PJ' ? 'CNPJ *' : 'CPF *'}
                  </label>
                  <input
                    type="text"
                    required
                    value={regDocumento}
                    onChange={(e) => setRegDocumento(e.target.value)}
                    placeholder={regTipoPessoa === 'PJ' ? '00.000.000/0001-00' : '000.000.000-00'}
                    className="w-full h-10 px-3 bg-slate-50 border border-slate-200 rounded-xl text-slate-900 outline-none focus:border-[#d4af37] focus:bg-white font-mono"
                  />
                </div>

                {regTipoPessoa === 'PJ' && (
                  <div>
                    <label className="block text-slate-700 font-bold mb-1">Inscrição Estadual</label>
                    <input
                      type="text"
                      value={regInscricaoEstadual}
                      onChange={(e) => setRegInscricaoEstadual(e.target.value)}
                      placeholder="13.000.000-0 ou ISENTO"
                      className="w-full h-10 px-3 bg-slate-50 border border-slate-200 rounded-xl text-slate-900 outline-none focus:border-[#d4af37] focus:bg-white font-mono"
                    />
                  </div>
                )}

                <div>
                  <label className="block text-slate-700 font-bold mb-1">E-mail para Acesso e NF-e *</label>
                  <input
                    type="email"
                    required
                    value={regEmail}
                    onChange={(e) => setRegEmail(e.target.value)}
                    placeholder="compras@empresa.com.br"
                    className="w-full h-10 px-3 bg-slate-50 border border-slate-200 rounded-xl text-slate-900 outline-none focus:border-[#d4af37] focus:bg-white"
                  />
                </div>

                <div>
                  <label className="block text-slate-700 font-bold mb-1">Criar Senha de Acesso *</label>
                  <div className="relative">
                    <input
                      type={showPassword ? 'text' : 'password'}
                      required
                      value={regSenha}
                      onChange={(e) => setRegSenha(e.target.value)}
                      placeholder="Mínimo 4 dígitos"
                      className="w-full h-10 pl-3 pr-10 bg-slate-50 border border-slate-200 rounded-xl text-slate-900 outline-none focus:border-[#d4af37] focus:bg-white"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      className="absolute right-3 top-2.5 text-slate-400 hover:text-slate-700 cursor-pointer"
                    >
                      {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>

                <div>
                  <label className="block text-slate-700 font-bold mb-1">WhatsApp Comercial *</label>
                  <input
                    type="text"
                    required
                    value={regWhatsapp}
                    onChange={(e) => setRegWhatsapp(e.target.value)}
                    placeholder="(65) 99999-0000"
                    className="w-full h-10 px-3 bg-slate-50 border border-slate-200 rounded-xl text-slate-900 outline-none focus:border-[#d4af37] focus:bg-white"
                  />
                </div>

                <div>
                  <label className="block text-slate-700 font-bold mb-1">Segmento / Atividade</label>
                  <select
                    value={regSegmento}
                    onChange={(e) => setRegSegmento(e.target.value)}
                    className="w-full h-10 px-3 bg-slate-50 border border-slate-200 rounded-xl text-slate-900 outline-none focus:border-[#d4af37] focus:bg-white"
                  >
                    <option value="Agronegócio / Frotista">Agronegócio / Fazenda</option>
                    <option value="Construção & Obras">Construção & Terraplanagem</option>
                    <option value="Oficina Mecânica">Oficina Mecânica / Auto Peças</option>
                    <option value="Locação de Equipamentos">Locação de Máquinas</option>
                    <option value="Mineração & Pedreira">Mineração & Pedreira</option>
                    <option value="Outro">Outro</option>
                  </select>
                </div>
              </div>

              {/* Endereço & CEP */}
              <div className="pt-2 border-t border-slate-100">
                <span className="font-bold text-slate-800 text-[11px] uppercase tracking-wider block mb-2 flex items-center gap-1">
                  <MapPin className="w-3.5 h-3.5 text-[#aa820a]" /> Endereço de Entrega & Faturamento
                </span>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                  <div>
                    <label className="block text-slate-700 font-bold mb-1">CEP</label>
                    <div className="flex gap-1.5">
                      <input
                        type="text"
                        value={regCep}
                        onChange={(e) => setRegCep(e.target.value)}
                        placeholder="78000-000"
                        className="w-full h-10 px-3 bg-slate-50 border border-slate-200 rounded-xl text-slate-900 outline-none focus:border-[#d4af37] focus:bg-white font-mono"
                      />
                      <button
                        type="button"
                        onClick={handleBuscarCep}
                        disabled={buscandoCep}
                        className="px-2.5 h-10 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-[11px] whitespace-nowrap cursor-pointer transition-colors"
                      >
                        {buscandoCep ? '...' : 'Buscar'}
                      </button>
                    </div>
                  </div>

                  <div className="sm:col-span-2">
                    <label className="block text-slate-700 font-bold mb-1">Logradouro / Rua</label>
                    <input
                      type="text"
                      value={regEndereco}
                      onChange={(e) => setRegEndereco(e.target.value)}
                      placeholder="Av. Fernando Corrêa"
                      className="w-full h-10 px-3 bg-slate-50 border border-slate-200 rounded-xl text-slate-900 outline-none focus:border-[#d4af37] focus:bg-white"
                    />
                  </div>

                  <div>
                    <label className="block text-slate-700 font-bold mb-1">Número</label>
                    <input
                      type="text"
                      value={regNumero}
                      onChange={(e) => setRegNumero(e.target.value)}
                      placeholder="120"
                      className="w-full h-10 px-3 bg-slate-50 border border-slate-200 rounded-xl text-slate-900 outline-none focus:border-[#d4af37] focus:bg-white"
                    />
                  </div>

                  <div>
                    <label className="block text-slate-700 font-bold mb-1">Bairro</label>
                    <input
                      type="text"
                      value={regBairro}
                      onChange={(e) => setRegBairro(e.target.value)}
                      placeholder="Distrito Industrial"
                      className="w-full h-10 px-3 bg-slate-50 border border-slate-200 rounded-xl text-slate-900 outline-none focus:border-[#d4af37] focus:bg-white"
                    />
                  </div>

                  <div>
                    <label className="block text-slate-700 font-bold mb-1">Cidade / UF</label>
                    <input
                      type="text"
                      value={`${regCidade}/${regUf}`}
                      onChange={(e) => {
                        const partes = e.target.value.split('/');
                        setRegCidade(partes[0] || 'Cuiabá');
                        if (partes[1]) setRegUf(partes[1].toUpperCase());
                      }}
                      placeholder="Cuiabá/MT"
                      className="w-full h-10 px-3 bg-slate-50 border border-slate-200 rounded-xl text-slate-900 outline-none focus:border-[#d4af37] focus:bg-white"
                    />
                  </div>
                </div>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full h-11 rounded-xl gold-gradient text-black font-extrabold text-xs inline-flex items-center justify-center gap-2 hover:brightness-110 shadow-lg shadow-[#d4af37]/20 cursor-pointer transition-all disabled:opacity-50 mt-2"
              >
                {loading ? 'Cadastrando...' : 'Finalizar Cadastro & Acessar Loja'}
                <CheckCircle2 className="w-4 h-4" />
              </button>

              <div className="text-center pt-1">
                <span className="text-slate-500 text-[11px]">Já possui cadastro? </span>
                <button
                  type="button"
                  onClick={() => {
                    setActiveTab('login');
                    setErrorMessage(null);
                  }}
                  className="text-[#aa820a] font-bold hover:underline cursor-pointer text-[11px]"
                >
                  Entrar na minha conta
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
};

