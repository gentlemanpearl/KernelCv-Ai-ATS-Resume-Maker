'use client'

import React, { useState } from 'react'
import { Plus } from 'lucide-react'
import { Input } from '@/components/ui/Input'
import { Button } from '@/components/ui/Button'

interface CustomSkillInputProps {
  onAdd: (skill: string) => void
  placeholder?: string
}

export function CustomSkillInput({ onAdd, placeholder = 'e.g., Blockchain Development' }: CustomSkillInputProps) {
  const [showInput, setShowInput] = useState(false)
  const [customSkill, setCustomSkill] = useState('')

  const handleAdd = () => {
    if (customSkill.trim()) {
      onAdd(customSkill.trim())
      setCustomSkill('')
      setShowInput(false)
    }
  }

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') {
      e.preventDefault()
      handleAdd()
    }
  }

  return (
    <div className="mt-4 pt-4 border-t border-gray-200">
      <div className="flex items-center gap-2 mb-2">
        <span className="text-sm text-gray-600">Can't find what you're looking for?</span>
        <button
          onClick={() => setShowInput(!showInput)}
          className="text-sm text-blue-600 hover:underline font-medium"
        >
          {showInput ? 'Hide' : 'Add custom skill'}
        </button>
      </div>

      {showInput && (
        <div className="flex gap-2 mt-2">
          <Input
            placeholder={placeholder}
            value={customSkill}
            onChange={(e) => setCustomSkill(e.target.value)}
            onKeyPress={handleKeyPress}
            className="flex-1"
          />
          <Button onClick={handleAdd} size="sm" disabled={!customSkill.trim()} className="!text-white">
            <Plus className="w-4 h-4 mr-1 !text-white" />
            Add
          </Button>
        </div>
      )}
    </div>
  )
}

