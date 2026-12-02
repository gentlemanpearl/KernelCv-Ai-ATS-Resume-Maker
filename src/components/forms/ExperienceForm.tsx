'use client'

import React, { useState } from 'react'
import { useResume } from '@/contexts/ResumeContext'
import { useAI } from '@/contexts/AIContext'
import { Button } from '@/components/ui/Button'
import { Input } from '@/components/ui/Input'
import { Textarea } from '@/components/ui/Textarea'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/Card'
import { Experience } from '@/types'
import { Trash2, Sparkles } from 'lucide-react'
import { generateId } from '@/lib/utils'
import { useToast } from '@/contexts/ToastContext'

export function ExperienceForm() {
  const { state, addExperience, updateExperience, deleteExperience, updateTemplateSettings } = useResume()
  const { showError } = useToast()
  const { improveBulletPoint, state: aiState } = useAI()
  const [editingId, setEditingId] = useState<string | null>(null)
  const [bulletStyle, setBulletStyle] = useState<'dash' | 'dot' | 'arrow' | 'number'>('dot')
  const [formData, setFormData] = useState<Experience>({
    company: '',
    position: '',
    location: '',
    startDate: '',
    endDate: '',
    isCurrent: false,
    description: '',
    order: state.resume.experiences.length,
  })


  const handleInputChange = (field: keyof Experience, value: string | boolean) => {
    setFormData(prev => ({ ...prev, [field]: value }))
  }


  const handleSave = () => {
    const validateExperienceForm = () => {
      if (!formData.company.trim()) {
        showError(
          'Company name is required',
          'Please enter the company name before adding.'
        )
        return false
      }
      if (!formData.position.trim()) {
        showError(
          'Position is required',
          'Please enter your job title or position before adding.'
        )
        return false
      }
      if (!formData.startDate.trim()) {
        showError(
          'Start date is required',
          'Please enter the start date of your job before adding.'
        )
        return false
      }
      return true
    }

    if (!validateExperienceForm()) {
      return
    }
    if (editingId) {
      updateExperience({ ...formData, id: editingId })
    } else {
      addExperience({ ...formData, id: generateId() })
    }
    resetForm()
  }

  const handleEdit = (experience: Experience) => {
    setFormData(experience)
    setEditingId(experience.id!)
  }

  const handleDelete = (id: string) => {
    deleteExperience(id)
  }

  const resetForm = () => {
    setFormData({
      company: '',
      position: '',
      location: '',
      startDate: '',
      endDate: '',
      isCurrent: false,
      description: '',
      order: state.resume.experiences.length,
    })
    setEditingId(null)
  }

  const handleBulletStyleChange = (style: 'dash' | 'dot' | 'arrow' | 'number') => {
    setBulletStyle(style)
    // Update template settings to reflect in preview immediately
    const currentSettings = state.resume.templateSettings || {
      template: 'classic',
      colorScheme: 'blue',
      fontSize: 'base',
      fontFamily: 'sans',
      layout: 'single',
      showDividers: true,
      showIcons: true,
      compactMode: false,
      convertToBullets: true,
      bulletStyle: 'dot',
    }
    updateTemplateSettings({
      ...currentSettings,
      bulletStyle: style,
    })
  }

  const handleImproveDescription = async () => {
    if (!formData.description) return

    try {
      const improvedDescription = await improveBulletPoint(
        formData.description,
        `${formData.position} at ${formData.company}`,
        bulletStyle
      )
      setFormData(prev => ({ ...prev, description: improvedDescription }))
    } catch (error) {
      console.error('Failed to improve description:', error)
    }
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-gray-900">Work Experience</CardTitle>
      </CardHeader>
      <CardContent className="space-y-6 text-gray-900">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <Input
            label="Company"
            value={formData.company}
            onChange={(e) => handleInputChange('company', e.target.value)}
            placeholder="Acme Inc."
          />
          <Input
            label="Position"
            value={formData.position}
            onChange={(e) => handleInputChange('position', e.target.value)}
            placeholder="Software Engineer"
          />
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <Input
            label="Location"
            value={formData.location}
            onChange={(e) => handleInputChange('location', e.target.value)}
            placeholder="San Francisco, CA"
          />
          <Input
            label="Start Date"
            type="month"
            value={formData.startDate}
            onChange={(e) => handleInputChange('startDate', e.target.value)}
          />
          <Input
            label="End Date"
            type="month"
            value={formData.endDate}
            onChange={(e) => handleInputChange('endDate', e.target.value)}
            disabled={formData.isCurrent}
          />
        </div>

        <div className="flex items-center space-x-2">
          <input
            type="checkbox"
            id="isCurrent"
            checked={formData.isCurrent}
            onChange={(e) => handleInputChange('isCurrent', e.target.checked)}
            className="rounded border-gray-300"
          />
          <label htmlFor="isCurrent" className="text-sm text-gray-700">
            I currently work here
          </label>
        </div>

        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <label className="text-sm font-medium text-gray-700">
              Description
            </label>
            <div className="flex items-center gap-2">
              {/* Bullet Style Selector */}
              <div className="flex items-center gap-1 bg-gray-100 rounded-lg p-1">
                <button
                  type="button"
                  onClick={() => handleBulletStyleChange('dot')}
                  className={`px-2 py-1 text-xs font-medium rounded transition-all ${
                    bulletStyle === 'dot' 
                      ? 'bg-white text-gray-900 shadow-sm' 
                      : 'text-gray-600 hover:text-gray-900'
                  }`}
                  title="Dot bullets (•)"
                >
                  • Dot
                </button>
                <button
                  type="button"
                  onClick={() => handleBulletStyleChange('arrow')}
                  className={`px-2 py-1 text-xs font-medium rounded transition-all ${
                    bulletStyle === 'arrow' 
                      ? 'bg-white text-gray-900 shadow-sm' 
                      : 'text-gray-600 hover:text-gray-900'
                  }`}
                  title="Arrow bullets (→)"
                >
                  → Arrow
                </button>
                <button
                  type="button"
                  onClick={() => handleBulletStyleChange('number')}
                  className={`px-2 py-1 text-xs font-medium rounded transition-all ${
                    bulletStyle === 'number' 
                      ? 'bg-white text-gray-900 shadow-sm' 
                      : 'text-gray-600 hover:text-gray-900'
                  }`}
                  title="Numbered bullets (1.)"
                >
                  1. Number
                </button>
                <button
                  type="button"
                  onClick={() => handleBulletStyleChange('dash')}
                  className={`px-2 py-1 text-xs font-medium rounded transition-all ${
                    bulletStyle === 'dash' 
                      ? 'bg-white text-gray-900 shadow-sm' 
                      : 'text-gray-600 hover:text-gray-900'
                  }`}
                  title="Dash bullets (—)"
                >
                  — Dash
                </button>
              </div>
              <Button
                variant="magic"
                size="sm"
                onClick={handleImproveDescription}
                loading={aiState.isLoading}
                disabled={!formData.description?.trim()}
              >
                <Sparkles className="w-4 h-4 mr-2 !text-white" />
                <span className="!text-white">AI Improve</span>
              </Button>
            </div>
          </div>
          <Textarea
            value={formData.description}
            onChange={(e) => handleInputChange('description', e.target.value)}
            placeholder="Describe your key responsibilities and achievements..."
            rows={4}
          />
        </div>

        <div className="flex justify-end space-x-2">
          <Button variant="outline" onClick={resetForm}>
            Cancel
          </Button>
          <Button onClick={handleSave} className="!text-white">
            {editingId ? 'Update Experience' : 'Add Experience'}
          </Button>
        </div>

        {state.resume.experiences.length > 0 && (
          <div className="space-y-4">
            <h3 className="text-lg font-medium">Your Experiences</h3>
            {state.resume.experiences.map((experience) => (
              <div key={experience.id} className="border rounded-lg p-4">
                <div className="flex justify-between items-start">
                  <div className="flex-1">
                    <h4 className="font-medium">{experience.position}</h4>
                    <p className="text-gray-600">{experience.company}</p>
                    <p className="text-sm text-gray-500">
                      {experience.startDate} - {experience.isCurrent ? 'Present' : experience.endDate}
                    </p>
                    {experience.description && (
                      <div className="text-sm mt-2 space-y-1">
                        {experience.description.split('\n').map((line, index) => {
                          const trimmedLine = line.trim()
                          if (trimmedLine.length === 0) return null
                          return (
                            <p key={index} className="text-gray-700">
                              {trimmedLine}
                            </p>
                          )
                        })}
                      </div>
                    )}
                  </div>
                  <div className="flex space-x-2 ml-4">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => handleEdit(experience)}
                    >
                      Edit
                    </Button>
                    <Button
                      variant="destructive"
                      size="sm"
                      onClick={() => handleDelete(experience.id!)}
                    >
                      <Trash2 className="w-4 h-4 !text-white" />
                    </Button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  )
}
