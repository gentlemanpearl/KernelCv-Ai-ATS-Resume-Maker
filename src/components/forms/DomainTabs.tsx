'use client'

import React from 'react'
import Image from 'next/image'
import { Domain } from '@/data/skillsDatabase'

interface DomainTabsProps {
  domains: Domain[]
  activeDomain: string
  onDomainChange: (domainId: string) => void
}

export function DomainTabs({ domains, activeDomain, onDomainChange }: DomainTabsProps) {
  return (
    <div className="border-b border-gray-200 mb-6">
      <div className="flex overflow-x-auto scrollbar-thin pb-2">
        {domains.map((domain) => (
          <button
            key={domain.id}
            onClick={() => onDomainChange(domain.id)}
            className={`
              flex items-center gap-2 px-4 py-3 text-sm font-medium whitespace-nowrap
              border-b-2 transition-all duration-200
              ${activeDomain === domain.id
                ? 'border-blue-600 text-blue-600'
                : 'border-transparent text-gray-600 hover:text-gray-900 hover:border-gray-300'
              }
            `}
          >
            <Image 
              src={domain.icon} 
              alt={domain.name} 
              width={20} 
              height={20}
              className="object-contain"
            />
            <span>{domain.name}</span>
          </button>
        ))}
      </div>
    </div>
  )
}

