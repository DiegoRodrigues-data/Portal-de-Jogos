import { Route, Routes } from 'react-router';

import { Play } from './pages/Play';

export function App() {
  return (
    <Routes>
      <Route path="/jogar/:id" element={<Play />} />
      <Route path="*" element={<div className="p-6">Lumi</div>} />
    </Routes>
  );
}
