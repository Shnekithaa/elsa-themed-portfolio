import { HeroSection  } from './components/Hero/HeroSection'
import { AboutSection } from './components/About/AboutSection'
import { SkillsSection } from './components/Skills/SkillsSection'
import { ProjectsSection } from './components/Projects/ProjectsSection'
import Contact from './components/Contact/Contact'


export default function App() {
  return (
    <>
      <HeroSection />
      <AboutSection />
      <SkillsSection />
      <ProjectsSection />
      <Contact />
    </>
  )
}