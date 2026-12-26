import LandingPage from './pages/LandingPage/LandingPage';
import ModulePage from './pages/ModulePage/ModulePage';
import { pageFor } from './data/pages';

function App({ path = '/' }: { path?: string }) {
  const page = pageFor(path);
  return page ? <ModulePage page={page} /> : <LandingPage />;
}

export default App;
