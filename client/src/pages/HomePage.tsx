import { HomeHero } from '../components/HomeHero';
import { HomeManifesto } from '../components/HomeManifesto';
import { useAuth } from '../contexts/AuthContext';

export function HomePage() {
  const { user } = useAuth();
  return (
    <div className="home-v46">
      <HomeHero loggedIn={user?.role === 'PATIENT'} />
      <HomeManifesto />
    </div>
  );
}
