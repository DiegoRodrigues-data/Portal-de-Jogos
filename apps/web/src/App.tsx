import { lazy, Suspense } from 'react';
import { Navigate, Route, Routes } from 'react-router';
import { AdultLayout } from './components/AdultLayout';
import { About, Privacy } from './pages/Info';
import { AgePicker } from './pages/kid/AgePicker';
import { ClassLogin } from './pages/kid/ClassLogin';
import { Games } from './pages/kid/Games';
import { Home } from './pages/kid/Home';
import { Login, Signup } from './pages/Login';
import { Account } from './pages/painel/Account';
import { Admin } from './pages/painel/Admin';
import { ChildPage } from './pages/painel/ChildPage';
import { GroupPage } from './pages/painel/GroupPage';
import { Manage } from './pages/painel/Manage';
import { MyChildren } from './pages/painel/MyChildren';
import { Overview } from './pages/painel/Overview';
import { Spinner } from './components/ui';

// os jogos (o código mais pesado) só carregam na tela de jogo
const Play = lazy(() => import('./pages/Play').then((m) => ({ default: m.Play })));

export function App() {
  return (
    <Routes>
      <Route path="/" element={<Home />} />
      <Route path="/idade" element={<AgePicker />} />
      <Route path="/turma" element={<ClassLogin />} />
      <Route path="/jogos" element={<Games />} />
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
      <Route path="/painel" element={<AdultLayout />}>
        <Route index element={<Overview />} />
        <Route path="turma/:id" element={<GroupPage />} />
        <Route path="crianca/:id" element={<ChildPage />} />
        <Route path="gerenciar" element={<Manage />} />
        <Route path="meus-filhos" element={<MyChildren />} />
        <Route path="conta" element={<Account />} />
        <Route path="admin" element={<Admin />} />
      </Route>
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
