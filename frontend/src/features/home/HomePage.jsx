import Breadth from './components/Breadth';
import Callout from './components/Callout';
import Experience from './components/Experience';
import FleetScale from './components/FleetScale';
import Hero from './components/Hero';
import ProcessStrip from './components/ProcessStrip';
import SolutionsPreview from './components/SolutionsPreview';

// V7 hierarchy: masthead (in the layout) → hero → fleet showcase → Discover / Compare / Source &
// Deliver → fleet size range → sourcing breadth → Solutions categories → experience → start Discovery.
export default function HomePage() {
  return (
    <>
      <Hero />
      <ProcessStrip />
      <FleetScale />
      <Breadth />
      <SolutionsPreview />
      <Experience />
      <Callout />
    </>
  );
}
