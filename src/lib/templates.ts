export type TemplateTier = 'free' | 'premium';

export interface TemplateInfo {
  id: string;
  name: string;
  tier: TemplateTier;
  description: string;
}

export const TEMPLATES: TemplateInfo[] = [
  { id: 'minimal', name: 'Minimal', tier: 'free', description: 'Clean single-column layout, generous whitespace.' },
  { id: 'executive', name: 'Executive', tier: 'premium', description: 'Traditional, ATS-classic formatting.' },
  { id: 'modern', name: 'Modern', tier: 'premium', description: 'Two-column layout with a sidebar for contact and skills.' },
];

export function getTemplateInfo(id: string): TemplateInfo {
  return TEMPLATES.find((t) => t.id === id) || TEMPLATES[0];
}