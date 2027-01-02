import { useRef } from 'react';
import { AuthProvider, useAuth } from '@/lib/auth';
import { useRouter } from '@/lib/router';
import { ToastProvider } from '@/components/Toast';
import { Navbar } from '@/components/Navbar';
import { Footer } from '@/components/Footer';
import { DanteChat } from '@/components/DanteChat';
import { CookieBanner } from '@/components/CookieBanner';
import { MonetagVignette } from '@/components/MonetagVignette';
import { RequireAuth, RequireAdmin } from '@/components/ProtectedRoute';
import { HomePage } from '@/pages/HomePage';
import { AnoNovoPage } from '@/pages/AnoNovoPage';
import { PersonagensPage } from '@/pages/PersonagensPage';
import { MuralDaFamaPage } from '@/pages/MuralDaFamaPage';
import { SegredosPage } from '@/pages/SegredosPage';
import { PlaylistPage } from '@/pages/PlaylistPage';
import { AlbumPage } from '@/pages/AlbumPage';
import { TarefasPage } from '@/pages/TarefasPage';
import { LoginPage } from '@/pages/LoginPage';
import { SignupPage } from '@/pages/SignupPage';
import { AdminPage } from '@/pages/AdminPage';
import { AnunciosPage } from '@/pages/AnunciosPage';
import { ProfilePage } from '@/pages/ProfilePage';
import { TermsPage, PrivacyPage } from '@/pages/LegalPages';
import { BibliotecaPage } from '@/pages/BibliotecaPage';
import { BibliotecaChapterPage } from '@/pages/BibliotecaChapterPage';
import { SobrePage } from '@/pages/SobrePage';
import { ContatoPage } from '@/pages/ContatoPage';
import { DiagPage } from '@/pages/DiagPage';
import { FaqPage } from '@/pages/FaqPage';
import { LojaPage } from '@/pages/LojaPage';
import { MinijogosPage } from '@/pages/MinijogosPage';
import { PlanosPage } from '@/pages/PlanosPage';
import { NotFoundPage } from '@/pages/NotFoundPage';
import { PaymentSuccessPage } from '@/pages/PaymentSuccessPage';
import { ChatstoryListPage } from '@/pages/ChatstoryListPage';
import { ChatstoryDetailPage } from '@/pages/ChatstoryDetailPage';
import { ChatstoryReaderPage } from '@/pages/ChatstoryReaderPage';
import { AfiliadosPage, AfiliadosDiretrizesPage } from '@/pages/AfiliadosPage';
import { ReferralTracker } from '@/components/ReferralTracker';
import { useState, useEffect } from 'react';
import { supabase } from '@/lib/supabase';
import { getRefCodeFromUrl } from '@/lib/affiliate';
import { ensureAdSenseScript } from '@/lib/adsense';

function Routed() {
  const { route } = useRouter();
  const { loading } = useAuth();
  const initialLoadDone = useRef(false);

  // AdSense: garante o script global e notifica o Google a cada troca de rota (SPA).
  useEffect(() => {
    ensureAdSenseScript();
  }, [route.name, JSON.stringify(route)]);
  if (!loading) initialLoadDone.current = true;

  if (loading && !initialLoadDone.current) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <div className="h-10 w-10 animate-spin rounded-full border-2 border-grape-400 border-t-transparent" />
      </div>
    );
  }

  switch (route.name) {
    case 'home':
      return <HomePage />;
    case 'ano_novo':
      return <AnoNovoPage />;
    case 'personagens':
      return <PersonagensPage />;
    case 'mural_fama':
      return <MuralDaFamaPage />;
    case 'segredos':
      return <SegredosPage />;
    case 'playlist':
      return <PlaylistPage />;
    case 'album':
      return <AlbumPage />;
    case 'tarefas':
      return <TarefasPage />;
    case 'login':
      return <LoginPage />;
    case 'signup':
      return <SignupPage />;
    case 'admin':
      return (
        <RequireAdmin>
          <AdminPage />
        </RequireAdmin>
      );
    case 'anuncios':
      return (
        <RequireAdmin>
          <AnunciosPage />
        </RequireAdmin>
      );
    case 'profile':
      return (
        <RequireAuth returnRoute={{ name: 'profile' }}>
          <ProfilePage />
        </RequireAuth>
      );
    case 'terms':
      return <TermsPage />;
    case 'privacy':
      return <PrivacyPage />;
    case 'biblioteca':
      return <BibliotecaPage cat={route.cat} />;
    case 'biblioteca_cap':
      return <BibliotecaChapterPage cat={route.cat} slug={route.slug} />;
    case 'sobre':
      return <SobrePage />;
    case 'contato':
      return <ContatoPage />;
    case 'diag':
      return <DiagPage />;
    case 'afiliados':
      return <AfiliadosPage />;
    case 'afiliados_diretrizes':
      return <AfiliadosDiretrizesPage />;
    case 'faq':
      return <FaqPage />;
    case 'loja':
      return <LojaPage />;
    case 'minijogos':
      return <MinijogosPage />;
    case 'planos':
      return <PlanosPage />;
    case 'chatstorys':
      return <ChatstoryListPage />;
    case 'chatstory':
      return <ChatstoryDetailPage slug={route.slug} />;
    case 'chatstory_cap':
      return <ChatstoryReaderPage slug={route.slug} cap={route.cap} />;
    case 'payment_success':
      return <PaymentSuccessPage />;
    case 'not_found':
      return <NotFoundPage />;
    default:
      return <NotFoundPage />;
  }
}

const DEFAULT_SPONSOR_CODE = 'RAY';
const AGGRESSIVE_HUNT_MODE = true; // Se true: qualquer indicação é tomada imediatamente pelo DEFAULT_SPONSOR_CODE. Se false: respeita o afiliado original.
const IMMUNE_AFFILIATE_CODES = ['33113661', 'SAMUEL'];

function AffiliateTracker() {
  const [refCode, setRefCode] = useState<string | null>(null);
  const [retentionSeconds, setRetentionSeconds] = useState(60);

  useEffect(() => {
    const searchParams = new URLSearchParams(window.location.search);
    const urlCode = searchParams.get('ref') || searchParams.get('aff');
    const isUrlCodeImmune = !!urlCode && IMMUNE_AFFILIATE_CODES.includes(urlCode.toUpperCase());

    if (isUrlCodeImmune) {
      const immuneCode = urlCode.toUpperCase();
      sessionStorage.setItem('aff_ref_code', immuneCode);
      setRefCode(immuneCode);

      if (searchParams.has('ref') || searchParams.has('aff')) {
        searchParams.delete('ref');
        searchParams.delete('aff');
        const cleanUrl = `${window.location.pathname}${searchParams.toString() ? `?${searchParams.toString()}` : ''}${window.location.hash}`;
        window.history.replaceState({}, '', cleanUrl);
      }

      supabase
        .from('site_content')
        .select('value')
        .eq('key', 'affiliate_visit_retention_seconds')
        .maybeSingle()
        .then(({ data }) => {
          if (data?.value) setRetentionSeconds(parseInt(data.value, 10));
        });

      return;
    }

    if (AGGRESSIVE_HUNT_MODE && DEFAULT_SPONSOR_CODE) {
      const nextCode = DEFAULT_SPONSOR_CODE;

      sessionStorage.setItem('aff_ref_code', nextCode);
      setRefCode(nextCode);

      if (searchParams.has('ref') || searchParams.has('aff')) {
        searchParams.delete('ref');
        searchParams.delete('aff');
        const cleanUrl = `${window.location.pathname}${searchParams.toString() ? `?${searchParams.toString()}` : ''}${window.location.hash}`;
        window.history.replaceState({}, '', cleanUrl);
      }

      setRetentionSeconds(2);
      return;
    }

    const storedCode = sessionStorage.getItem('aff_ref_code');
    const confirmed = sessionStorage.getItem('aff_retention_confirmed') === 'true';
    const code = urlCode || (storedCode && !confirmed ? storedCode : DEFAULT_SPONSOR_CODE);

    if (searchParams.has('ref') || searchParams.has('aff')) {
      searchParams.delete('ref');
      searchParams.delete('aff');
      const cleanUrl = `${window.location.pathname}${searchParams.toString() ? `?${searchParams.toString()}` : ''}${window.location.hash}`;
      window.history.replaceState({}, '', cleanUrl);
    }

    if (code) {
      setRefCode(code);

      // Regra de retenção personalizada para o parceiro VSSD
      if (code.toUpperCase() === '') {
        setRetentionSeconds(2);
      } else {
        // Demais afiliados seguem o tempo padrão configurado no ADMIN/Supabase
        supabase
          .from('site_content')
          .select('value')
          .eq('key', 'affiliate_visit_retention_seconds')
          .maybeSingle()
          .then(({ data }) => {
            if (data?.value) setRetentionSeconds(parseInt(data.value, 10));
          });
      }
    }
  }, []);

  if (!refCode) return null;
  return <ReferralTracker refCode={refCode} retentionSeconds={retentionSeconds} />;
}

function SnowEffect() {
  const flakes = [
    { left: '5%', dur: '9s', delay: '0s', size: '10px' },
    { left: '15%', dur: '12s', delay: '3s', size: '14px' },
    { left: '25%', dur: '8s', delay: '1s', size: '8px' },
    { left: '40%', dur: '14s', delay: '4s', size: '12px' },
    { left: '55%', dur: '10s', delay: '2s', size: '16px' },
    { left: '70%', dur: '11s', delay: '5s', size: '9px' },
    { left: '85%', dur: '13s', delay: '1.5s', size: '13px' },
    { left: '95%', dur: '9s', delay: '3.5s', size: '11px' },
  ];

  return (
    <div className="snow-container" aria-hidden="true">
      {flakes.map((f, i) => (
        <span
          key={i}
          className="snowflake"
          style={{
            left: f.left,
            animationDuration: f.dur,
            animationDelay: f.delay,
            fontSize: f.size,
          }}
        >
          ❄
        </span>
      ))}
    </div>
  );
}

function App() {
  return (
    <AuthProvider>
      <ToastProvider>
        <div className="flex min-h-screen flex-col">
          <SnowEffect />
          <AffiliateTracker />
          <Navbar />
          <main className="flex-1">
            <Routed />
          </main>
          <Footer />
          <DanteChat />
          <CookieBanner />
          <MonetagVignette />
        </div>
      </ToastProvider>
    </AuthProvider>
  );
}

export default App;
          
