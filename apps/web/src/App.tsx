import { lazy, Suspense, type ComponentType } from 'react';
import { Navigate, Route, Routes } from 'react-router';
import { ActionError } from './components/ActionError';
import { AdultLayout } from './components/AdultLayout';
import { KidTrailOverlay } from './components/KidTrailOverlay';
import { About, Privacy, Unsubscribe } from './pages/Info';
import { AdventureMap } from './pages/kid/AdventureMap';
import { AgePicker } from './pages/kid/AgePicker';
import { Album } from './pages/kid/Album';
import { ClassLogin } from './pages/kid/ClassLogin';
import { Games } from './pages/kid/Games';
import { Home } from './pages/kid/Home';
import { Mission } from './pages/kid/Mission';
import { Login, Signup } from './pages/Login';
import { Spinner } from './components/ui';

// os jogos (o código mais pesado) só carregam na tela de jogo; o painel dos adultos também
// fica num pedaço à parte, para o início das crianças abrir rápido
function panel(load: () => Promise<{ default: ComponentType }>) {
  const C = lazy(load);
  return function Panel() {
    return (
      <Suspense fallback={<Spinner />}>
        <C />
      </Suspense>
    );
  };
}

const Account = panel(() => import('./pages/painel/Account').then((m) => ({ default: m.Account })));
const Admin = panel(() => import('./pages/painel/Admin').then((m) => ({ default: m.Admin })));
const Guide = panel(() => import('./pages/painel/Guide').then((m) => ({ default: m.Guide })));
const Report = panel(() => import('./pages/painel/Report').then((m) => ({ default: m.Report })));
const ChildPage = panel(() => import('./pages/painel/ChildPage').then((m) => ({ default: m.ChildPage })));
const GroupPage = panel(() => import('./pages/painel/GroupPage').then((m) => ({ default: m.GroupPage })));
const Manage = panel(() => import('./pages/painel/Manage').then((m) => ({ default: m.Manage })));
const MyChildren = panel(() => import('./pages/painel/MyChildren').then((m) => ({ default: m.MyChildren })));
const Overview = panel(() => import('./pages/painel/Overview').then((m) => ({ default: m.Overview })));
const Play = lazy(() => import('./pages/Play').then((m) => ({ default: m.Play })));

export function App() {
  return (
    <>
      <ActionError />
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/idade" element={<AgePicker />} />
        <Route path="/turma" element={<ClassLogin />} />
        <Route path="/jogos" element={<Games />} />
        <Route path="/missao" element={<Mission />} />
        <Route path="/mapa" element={<AdventureMap />} />
        <Route path="/album" element={<Album />} />
        <Route
          path="/jogar/:id"
          element={
            <Suspense fallback={<Spinner label="Abrindo o jogo…" />}>
              <Play />
            </Suspense>
          }
        />
        <Route path="/entrar" element={<Login />} />
        <Route path="/cadastro" element={<Signup />} />
        <Route path="/privacidade" element={<Privacy />} />
        <Route path="/sobre" element={<About />} />
        <Route path="/descadastrar" element={<Unsubscribe />} />
        <Route path="/painel" element={<AdultLayout />}>
          <Route index element={<Overview />} />
          <Route path="turma/:id" element={<GroupPage />} />
          <Route path="crianca/:id" element={<ChildPage />} />
          <Route path="gerenciar" element={<Manage />} />
          <Route path="meus-filhos" element={<MyChildren />} />
          <Route path="conta" element={<Account />} />
          <Route path="admin" element={<Admin />} />
          <Route path="como-ler" element={<Guide />} />
          <Route path="relatorio" element={<Report />} />
        </Route>
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
      {/* nova figurinha e aviso de pausa (só nas páginas das crianças) */}
      <KidTrailOverlay />
    </>
  );
}
