import { HomeHero } from '../components/HomeHero';
import { HomeBelowHero } from './HomeBelowHero';
import './HomePage.css';

export function HomePage() {
  return (
    <div className="home-v46">
      <HomeHero />
      <HomeBelowHero />
    </div>
  );
}
