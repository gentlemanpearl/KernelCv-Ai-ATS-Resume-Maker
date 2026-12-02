'use client'

import React from 'react'
import { ResumeTemplate } from '@/types/template'

interface TemplateCardPreviewProps {
  template: ResumeTemplate
}

// Custom sample persona for each template to give it a unique, authentic feel
const TEMPLATE_PERSONAS: Record<string, {
  name: string
  title: string
  contact: string
  summary: string
  company: string
  role: string
  date: string
  bullet1: string
  bullet2: string
  edu: string
  degree: string
  skills: string[]
}> = {
  default_v1: {
    name: 'Alexander Vance',
    title: 'Senior Software Engineer',
    contact: 'San Francisco, CA · alex.vance@email.com · (555) 234-5678',
    summary: 'Results-driven engineer with 6+ years specializing in distributed systems and cloud architecture.',
    company: 'Stripe Technologies',
    role: 'Lead Backend Engineer',
    date: '2021 – Present',
    bullet1: 'Architected microservices infrastructure scaling to 15M+ daily requests with 99.99% uptime.',
    bullet2: 'Reduced API response latency by 38% through Redis caching and query optimization.',
    edu: 'University of California, Berkeley',
    degree: 'B.S. in Computer Science',
    skills: ['TypeScript', 'Node.js', 'Go', 'Kubernetes', 'PostgreSQL', 'AWS'],
  },
  classic: {
    name: 'Eleanor Sterling, CFA',
    title: 'Vice President of Asset Management',
    contact: 'New York, NY · e.sterling@financial.com · (212) 555-0192',
    summary: 'Senior investment professional managing $1.2B in equity portfolios with consistent alpha generation.',
    company: 'J.P. Morgan Asset Management',
    role: 'Senior Portfolio Director',
    date: '2019 – Present',
    bullet1: 'Outperformed S&P 500 benchmark by 420 bps annually across large-cap growth fund.',
    bullet2: 'Led multi-disciplinary team of 14 analysts conducting quantitative risk assessments.',
    edu: 'Columbia Business School',
    degree: 'Master of Business Administration (MBA)',
    skills: ['Financial Modeling', 'Risk Assessment', 'M&A', 'Asset Allocation', 'Valuation'],
  },
  modern: {
    name: 'Marcus Chen',
    title: 'Head of Product Marketing',
    contact: 'Seattle, WA · marcus@productcraft.io · linkedin.com/in/mchen',
    summary: 'Growth product leader bridging go-to-market strategy, user onboarding, and enterprise expansion.',
    company: 'Datadog Cloud',
    role: 'Principal Product Marketing Manager',
    date: '2020 – Present',
    bullet1: 'Spearheaded global launch of observability suite generating $34M in net-new ARR in Year 1.',
    bullet2: 'Built automated enterprise onboarding funnel increasing trial-to-paid conversion by 26%.',
    edu: 'University of Washington',
    degree: 'B.A. in Business Administration & Marketing',
    skills: ['GTM Strategy', 'User Acquisition', 'SaaS Metrics', 'Product Analytics', 'Figma'],
  },
  ivy_league: {
    name: 'VICTORIA H. HAMILTON',
    title: 'Associate Partner — Private Equity Practice',
    contact: 'Boston, MA · v.hamilton@hbs.edu · (617) 555-8921',
    summary: 'Advisor to Fortune 100 boards on cross-border acquisitions, capital restructuring, and post-merger integration.',
    company: 'McKinsey & Company',
    role: 'Engagement Manager',
    date: '2018 – Present',
    bullet1: 'Directed due diligence for 8 major transactions with aggregate enterprise value exceeding $9.4 Billion.',
    bullet2: 'Formulated cost-optimization roadmap yielding $180M EBITDA expansion over 24 months.',
    edu: 'Harvard Business School',
    degree: 'MBA with High Distinction (Baker Scholar)',
    skills: ['Corporate Strategy', 'Due Diligence', 'LBO Modeling', 'Board Governance', 'Restructuring'],
  },
  tech_minimalist: {
    name: 'Devin Thorne',
    title: 'Staff Machine Learning Engineer',
    contact: 'Sunnyvale, CA · devin@thorne.ai · github.com/dthorne',
    summary: 'LLM fine-tuning and inference optimization specialist with 4 published NeurIPS papers.',
    company: 'Anthropic / Meta AI',
    role: 'Staff ML Infrastructure Engineer',
    date: '2021 – Present',
    bullet1: 'Implemented FlashAttention-3 kernels on H100 clusters cutting model training wall-clock time by 2.4x.',
    bullet2: 'Trained and deployed 70B parameter MoE model serving 200k tokens/sec in production.',
    edu: 'Stanford University',
    degree: 'M.S. in Artificial Intelligence',
    skills: ['PyTorch', 'CUDA / Triton', 'Transformers', 'Distributed Training', 'vLLM', 'C++'],
  },
  corporate_leader: {
    name: 'Richard W. Kensington',
    title: 'Chief Operating Officer (COO)',
    contact: 'Chicago, IL · r.kensington@executive.net · (312) 555-4321',
    summary: 'Executive transformational leader overseeing 2,400+ employees and $450M operating budgets.',
    company: 'Baxter Global Logistics',
    role: 'Executive Vice President of Global Operations',
    date: '2017 – Present',
    bullet1: 'Engineered lean manufacturing overhaul driving 31% operating margin expansion over 3 years.',
    bullet2: 'Negotiated multi-carrier logistics contracts saving $42M annually across 6 global hubs.',
    edu: 'Northwestern University — Kellogg School',
    degree: 'Master of Science in Executive Management',
    skills: ['P&L Management ($500M+)', 'Global Supply Chain', 'Executive Leadership', 'Board Relations'],
  },
  nordic_clean: {
    name: 'Astrid Lindholm',
    title: 'Principal Design System Architect',
    contact: 'Stockholm & Remote · astrid@nordiccraft.se · astrid.design',
    summary: 'Pioneering accessible, token-driven design systems powering products used by 40M+ people.',
    company: 'Spotify AB',
    role: 'Lead Design Technologist',
    date: '2020 – Present',
    bullet1: 'Unified mobile and desktop design tokens across 12 product squads reducing design debt by 60%.',
    bullet2: 'Created automated WCAG 2.2 AAA accessibility linting engine adopted across 80 engineers.',
    edu: 'KTH Royal Institute of Technology',
    degree: 'B.Sc. in Human-Computer Interaction',
    skills: ['Design Systems', 'WCAG AAA', 'TypeScript', 'Tailwind', 'Design Tokens', 'Figma API'],
  },
  compact_metrics: {
    name: 'ROHAN PATEL',
    title: 'Director of Quantitative Growth',
    contact: 'Bengaluru / Remote · rohan@growthmetrics.io · +91 98765 43210',
    summary: 'High-impact operator driving zero-to-one and hyper-scale growth through mathematical marketing engines.',
    company: 'Razorpay / Fintech',
    role: 'Head of Growth & Performance',
    date: '2020 – Present',
    bullet1: 'Scaled paid user acquisition 4.8x from ₹10M to ₹48M MRR while decreasing Blended CAC by 34%.',
    bullet2: 'Engineered viral referral flywheel accounting for 28% of total organic merchant signups.',
    edu: 'Indian Institute of Technology (IIT Bombay)',
    degree: 'B.Tech in Computer Science & Data Analytics',
    skills: ['Growth Analytics', 'SQL / BigQuery', 'Performance Marketing', 'A/B Testing', 'Retention Modeling'],
  },
  academic_chronological: {
    name: 'Dr. Aris Thorne, Ph.D.',
    title: 'Senior Research Scientist — Molecular Genetics',
    contact: 'Cambridge, MA · thorne@broadinstitute.org · ORCID: 0000-0002-1823-9941',
    summary: 'Postdoctoral researcher in CRISPR-Cas9 functional genomics and single-cell RNA sequencing.',
    company: 'Broad Institute of MIT and Harvard',
    role: 'Postdoctoral Fellow in Computational Genomics',
    date: '2019 – Present',
    bullet1: 'First-authored paper in Nature Genetics identifying 14 novel enhancer loci implicated in autoimmune disease.',
    bullet2: 'Secured $1.4M NIH R01 research grant for saturation mutagenesis profiling of non-coding variants.',
    edu: 'Johns Hopkins University School of Medicine',
    degree: 'Ph.D. in Cellular and Molecular Medicine',
    skills: ['CRISPR / Cas9', 'scRNA-seq', 'Nextflow', 'Bioconductor / R', 'GWAS', 'Epigenomics'],
  },
  executive_split: {
    name: 'SOPHIA M. LAURENT',
    title: 'Chief Brand & Communications Officer',
    contact: 'London, UK · s.laurent@luxurygroup.com · +44 20 7946 0912',
    summary: 'Visionary brand architect shaping global luxury narratives, media relations, and investor storytelling.',
    company: 'LVMH Group / Luxury Brands',
    role: 'Global Communications Director',
    date: '2018 – Present',
    bullet1: 'Architected worldwide brand repositioning campaign generating £85M in earned media value (EMV).',
    bullet2: 'Managed crisis communications across 24 international markets maintaining 98% positive sentiment.',
    edu: 'London School of Economics (LSE)',
    degree: 'M.Sc. in Strategic Communications & Media',
    skills: ['Crisis Communications', 'Luxury Branding', 'Press Relations', 'IR Strategy', 'Digital Media'],
  },
}

export function TemplateCardPreview({ template }: TemplateCardPreviewProps) {
  const p = TEMPLATE_PERSONAS[template.id] || TEMPLATE_PERSONAS.default_v1
  const primaryColor = template.styles?.primaryColor || '#1e293b'
  const accentColor = template.styles?.accentColor || '#2563eb'
  const fontFamily = template.styles?.fontFamily || 'Inter, sans-serif'
  const isSerif = fontFamily.includes('serif') || fontFamily.includes('Georgia') || fontFamily.includes('Times') || fontFamily.includes('Lora') || fontFamily.includes('Merriweather')

  return (
    <div 
      className="w-full h-full p-3 sm:p-3.5 bg-white text-slate-800 flex flex-col justify-between overflow-hidden select-none pointer-events-none text-left"
      style={{ fontFamily }}
    >
      {/* 1. RESUME HEADER */}
      <div className="border-b pb-2 mb-2" style={{ borderColor: `${primaryColor}25` }}>
        {/* Style variation: Monogram for executive_split */}
        {template.id === 'executive_split' ? (
          <div className="flex items-center gap-2 mb-1.5">
            <div 
              className="w-7 h-7 rounded-lg flex items-center justify-center font-bold text-xs text-white shadow-xs"
              style={{ backgroundColor: primaryColor }}
            >
              SL
            </div>
            <div>
              <h4 className="text-[12px] font-black tracking-tight leading-none" style={{ color: primaryColor }}>
                {p.name}
              </h4>
              <p className="text-[8px] font-bold mt-0.5 tracking-wider uppercase" style={{ color: accentColor }}>
                {p.title}
              </p>
            </div>
          </div>
        ) : (
          <div className={template.id === 'ivy_league' ? 'text-center' : 'text-left'}>
            <h4 
              className={`text-[12px] font-black tracking-tight leading-none mb-0.5 ${template.id === 'ivy_league' ? 'uppercase tracking-widest text-[11px]' : ''}`}
              style={{ color: primaryColor }}
            >
              {p.name}
            </h4>
            <p className="text-[8.5px] font-bold tracking-tight" style={{ color: accentColor }}>
              {p.title}
            </p>
            <p className="text-[7.5px] text-slate-400 truncate mt-0.5">
              {p.contact}
            </p>
          </div>
        )}
      </div>

      {/* 2. SUMMARY PREVIEW */}
      <div className="mb-2">
        <div 
          className="text-[7.5px] font-black uppercase tracking-wider mb-1 flex items-center gap-1"
          style={{ color: primaryColor }}
        >
          <span>Summary</span>
          <span className="flex-1 h-px bg-slate-200" style={{ backgroundColor: `${primaryColor}20` }} />
        </div>
        <p className="text-[7.5px] text-slate-600 line-clamp-2 leading-relaxed">
          {p.summary}
        </p>
      </div>

      {/* 3. EXPERIENCE SECTION WITH REAL BULLETS */}
      <div className="mb-2 flex-1">
        <div 
          className="text-[7.5px] font-black uppercase tracking-wider mb-1 flex items-center gap-1"
          style={{ color: primaryColor }}
        >
          <span>Experience</span>
          <span className="flex-1 h-px bg-slate-200" style={{ backgroundColor: `${primaryColor}20` }} />
        </div>

        <div className="space-y-1">
          <div className="flex items-center justify-between text-[8px] font-bold">
            <span style={{ color: primaryColor }}>{p.role}</span>
            <span className="text-[7px] text-slate-400 font-mono">{p.date}</span>
          </div>
          <p className="text-[7.5px] font-semibold" style={{ color: accentColor }}>
            {p.company}
          </p>

          <div className="space-y-0.5 pl-1.5 mt-0.5">
            <div className="flex items-start gap-1">
              <span className="text-[7px] leading-tight" style={{ color: accentColor }}>•</span>
              <p className="text-[7px] text-slate-600 line-clamp-1 leading-tight">
                {p.bullet1}
              </p>
            </div>
            <div className="flex items-start gap-1">
              <span className="text-[7px] leading-tight" style={{ color: accentColor }}>•</span>
              <p className="text-[7px] text-slate-600 line-clamp-1 leading-tight">
                {p.bullet2}
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* 4. EDUCATION & SKILLS FOOTER */}
      <div className="pt-1.5 border-t border-slate-100 flex items-center justify-between">
        <div className="truncate max-w-[65%]">
          <span className="text-[7px] font-bold block truncate" style={{ color: primaryColor }}>{p.edu}</span>
          <span className="text-[6.5px] text-slate-500 block truncate">{p.degree}</span>
        </div>
        <div className="flex items-center gap-1 flex-wrap justify-end">
          {p.skills.slice(0, 2).map((sk) => (
            <span 
              key={sk}
              className="text-[6.5px] font-bold px-1.5 py-0.5 rounded-sm"
              style={{ backgroundColor: `${accentColor}15`, color: primaryColor }}
            >
              {sk}
            </span>
          ))}
        </div>
      </div>
    </div>
  )
}

