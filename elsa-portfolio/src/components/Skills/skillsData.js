// ============================================================
// skillsData.js — Six-arm snowflake skill hierarchy
//
// Each arm = one major skill category.
// Each branch = a specific skill within that category.
// level: 1 = primary arm node, 2 = secondary branch node
// proficiency: 0–1, drives the progress bar fill
// ============================================================

export const SKILL_ARMS = [
  {
    id: 'frontend',
    label: 'Frontend',
    armIndex: 0,            // angle = armIndex * 60°
    color: '#A5F3FC',       // ice cyan
    accentColor: '#7C3AED', // violet glow on progress bar
    skills: [
      { id: 'react',      label: 'React',           proficiency: 0.95, branchIndex: 0 },
      { id: 'threejs',    label: 'Three.js / R3F',  proficiency: 0.90, branchIndex: 1 },
      { id: 'gsap',       label: 'GSAP',            proficiency: 0.85, branchIndex: 2 },
      { id: 'typescript', label: 'TypeScript',      proficiency: 0.88, branchIndex: 3 },
    ],
  },
  {
    id: 'backend',
    label: 'Backend',
    armIndex: 1,
    color: '#BAE6FD',
    accentColor: '#6D28D9',
    skills: [
      { id: 'node',    label: 'Node.js',   proficiency: 0.88, branchIndex: 0 },
      { id: 'graphql', label: 'GraphQL',   proficiency: 0.80, branchIndex: 1 },
      { id: 'rest',    label: 'REST APIs', proficiency: 0.92, branchIndex: 2 },
      { id: 'prisma',  label: 'Prisma',    proficiency: 0.75, branchIndex: 3 },
    ],
  },
  {
    id: 'shaders',
    label: 'Shaders',
    armIndex: 2,
    color: '#E0F2FE',
    accentColor: '#4C1D95',
    skills: [
      { id: 'glsl',    label: 'GLSL',         proficiency: 0.82, branchIndex: 0 },
      { id: 'wgpu',    label: 'WebGPU',        proficiency: 0.60, branchIndex: 1 },
      { id: 'postfx',  label: 'Post-FX',       proficiency: 0.78, branchIndex: 2 },
      { id: 'compute', label: 'Compute Shaders', proficiency: 0.55, branchIndex: 3 },
    ],
  },
  {
    id: 'tools',
    label: 'Tools',
    armIndex: 3,
    color: '#CFFAFE',
    accentColor: '#5B21B6',
    skills: [
      { id: 'docker', label: 'Docker',   proficiency: 0.80, branchIndex: 0 },
      { id: 'git',    label: 'Git',      proficiency: 0.95, branchIndex: 1 },
      { id: 'vite',   label: 'Vite',     proficiency: 0.90, branchIndex: 2 },
      { id: 'figma',  label: 'Figma',    proficiency: 0.85, branchIndex: 3 },
    ],
  },
  {
    id: 'creative',
    label: 'Creative',
    armIndex: 4,
    color: '#F0F9FF',
    accentColor: '#7C3AED',
    skills: [
      { id: 'blender',  label: 'Blender',      proficiency: 0.72, branchIndex: 0 },
      { id: 'motion',   label: 'Motion Design', proficiency: 0.80, branchIndex: 1 },
      { id: 'spline',   label: 'Spline 3D',     proficiency: 0.75, branchIndex: 2 },
      { id: 'procreate',label: 'Procreate',     proficiency: 0.65, branchIndex: 3 },
    ],
  },
  {
    id: 'data',
    label: 'Data',
    armIndex: 5,
    color: '#DBEAFE',
    accentColor: '#3730A3',
    skills: [
      { id: 'postgres', label: 'PostgreSQL', proficiency: 0.82, branchIndex: 0 },
      { id: 'redis',    label: 'Redis',       proficiency: 0.70, branchIndex: 1 },
      { id: 'supabase', label: 'Supabase',    proficiency: 0.85, branchIndex: 2 },
      { id: 'mongo',    label: 'MongoDB',     proficiency: 0.75, branchIndex: 3 },
    ],
  },
]