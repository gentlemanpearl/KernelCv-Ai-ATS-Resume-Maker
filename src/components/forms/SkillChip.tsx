'use client'

import React from 'react'
import { X } from 'lucide-react'

interface SkillChipProps {
  skill: string
  isSelected: boolean
  isCustom?: boolean
  onClick: () => void
  onRemove?: () => void
}

export function SkillChip({ skill, isSelected, isCustom = false, onClick, onRemove }: SkillChipProps) {
  return (
    <button
      onClick={onClick}
      className={`
        relative inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-sm font-medium
        transition-all duration-200 ease-in-out
        hover:scale-105 hover:shadow-md active:scale-95
        ${isSelected
          ? 'bg-blue-600 !text-white border-2 border-blue-600'
          : 'bg-white text-gray-700 border-2 border-gray-300 hover:border-blue-400 hover:bg-blue-50'
        }
      `}
    >
      <span>{skill}</span>
      {isCustom && (
        <span className="text-xs opacity-75">✏️</span>
      )}
      {isSelected && onRemove && (
        <X
          className="w-3 h-3 ml-1 hover:bg-blue-700 rounded-full !text-white"
          onClick={(e) => {
            e.stopPropagation()
            onRemove()
          }}
        />
      )}
    </button>
  )
}

