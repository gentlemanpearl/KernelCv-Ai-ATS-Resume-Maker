'use client'

import React, { useState, useEffect } from 'react'
import { useResume } from '@/contexts/ResumeContext'
import { useToast } from '@/contexts/ToastContext'
import { Button } from '@/components/ui/Button'
import { Input } from '@/components/ui/Input'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/Card'
import { parseCommaSeparated } from '@/lib/utils'
import { Info } from 'lucide-react'

export function TechnicalSkillsForm() {
  const { state, updateTechnicalSkills, updateTemplateSettings } = useResume()
  const { showSuccess } = useToast()
  const [isEnabled, setIsEnabled] = useState(
    state.resume.templateSettings?.showTechnicalSkills || false
  )
  const [formData, setFormData] = useState({
    stack: state.resume.technicalSkills?.stack?.join(', ') || '',
    tools: state.resume.technicalSkills?.tools?.join(', ') || '',
    fundamentals: state.resume.technicalSkills?.fundamentals?.join(', ') || '',
    exploring: state.resume.technicalSkills?.exploring?.join(', ') || '',
  })

  // Update local state when context changes
  useEffect(() => {
    if (state.resume.technicalSkills) {
      setFormData({
        stack: state.resume.technicalSkills.stack?.join(', ') || '',
        tools: state.resume.technicalSkills.tools?.join(', ') || '',
        fundamentals: state.resume.technicalSkills.fundamentals?.join(', ') || '',
        exploring: state.resume.technicalSkills.exploring?.join(', ') || '',
      })
    }
    setIsEnabled(state.resume.templateSettings?.showTechnicalSkills || false)
  }, [state.resume.technicalSkills, state.resume.templateSettings?.showTechnicalSkills])

  const handleInputChange = (field: keyof typeof formData, value: string) => {
    setFormData(prev => ({ ...prev, [field]: value }))
  }

  const handleToggle = (checked: boolean) => {
    setIsEnabled(checked)
    if (state.resume.templateSettings) {
      updateTemplateSettings({
        ...state.resume.templateSettings,
        showTechnicalSkills: checked,
      })
    }
  }

  const handleSave = () => {
    const technicalSkills = {
      stack: parseCommaSeparated(formData.stack),
      tools: parseCommaSeparated(formData.tools),
      fundamentals: parseCommaSeparated(formData.fundamentals),
      exploring: parseCommaSeparated(formData.exploring),
    }

    updateTechnicalSkills(technicalSkills)
    showSuccess('Technical Skills Saved', 'Your technical skills have been saved successfully!')
  }

  const renderPreview = (input: string, label: string) => {
    if (!input.trim()) return null
    const items = parseCommaSeparated(input)
    if (items.length === 0) return null
    
    return (
      <div className="mt-2 p-2 bg-gray-50 rounded text-sm text-gray-700">
        <span className="font-semibold">{label}</span> - {items.join(', ')}
      </div>
    )
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-gray-900">Technical Skills</CardTitle>
      </CardHeader>
      <CardContent className="space-y-6 text-gray-900">
        {/* Toggle */}
        <div className="flex items-center justify-between p-4 bg-blue-50 rounded-lg border border-blue-200">
          <div className="flex-1">
            <label className="text-sm font-medium text-gray-900">
              Show Technical Skills Section
            </label>
            <p className="text-xs text-gray-600 mt-1">
              Display a dedicated Technical Skills section in your resume (recommended for tech roles)
            </p>
          </div>
          <input
            type="checkbox"
            className="w-5 h-5 text-blue-600 rounded border-gray-300 focus:ring-blue-500"
            checked={isEnabled}
            onChange={(e) => handleToggle(e.target.checked)}
          />
        </div>

        {isEnabled && (
          <>
            <div className="space-y-4">
              {/* Tech Stack */}
              <div>
                <Input
                  label="Tech Stack (Required)"
                  value={formData.stack}
                  onChange={(e) => handleInputChange('stack', e.target.value)}
                  placeholder="Typescript, NestJS, React, MongoDB, PostgreSQL, Redis, HTML/CSS"
                />
                <p className="text-xs text-gray-500 mt-1">Enter comma-separated values</p>
                {renderPreview(formData.stack, 'Stack')}
              </div>

              {/* Tools */}
              <div>
                <Input
                  label="Tools (Required)"
                  value={formData.tools}
                  onChange={(e) => handleInputChange('tools', e.target.value)}
                  placeholder="AWS, Docker, RabbitMQ, Cursor AI, GIT, Linux, Postman, Agenda"
                />
                <p className="text-xs text-gray-500 mt-1">Enter comma-separated values</p>
                {renderPreview(formData.tools, 'Tools')}
              </div>

              {/* Fundamentals */}
              <div>
                <Input
                  label="Fundamentals (Optional)"
                  value={formData.fundamentals}
                  onChange={(e) => handleInputChange('fundamentals', e.target.value)}
                  placeholder="REST API, JWT, HLD, LLD, Agile, Unit Testing, debugging"
                />
                <p className="text-xs text-gray-500 mt-1">Enter comma-separated values</p>
                {renderPreview(formData.fundamentals, 'Fundamentals')}
              </div>

              {/* Exploring */}
              <div>
                <Input
                  label="Exploring (Optional)"
                  value={formData.exploring}
                  onChange={(e) => handleInputChange('exploring', e.target.value)}
                  placeholder="GCP, Kafka"
                />
                <p className="text-xs text-gray-500 mt-1">Enter comma-separated values</p>
                {renderPreview(formData.exploring, 'Exploring')}
              </div>
            </div>

            {/* Info Message */}
            <div className="flex items-start gap-2 p-3 bg-yellow-50 border border-yellow-200 rounded-lg">
              <Info className="w-4 h-4 text-yellow-600 mt-0.5 flex-shrink-0" />
              <p className="text-xs text-yellow-800">
                <strong>Tip:</strong> Keep each category under 60 characters for optimal A4 print layout. 
                Very long entries may wrap to multiple lines.
              </p>
            </div>

            <div className="flex justify-end">
              <Button onClick={handleSave} className="!text-white">
                Save Technical Skills
              </Button>
            </div>
          </>
        )}

        {!isEnabled && (
          <div className="text-center py-8 text-gray-500">
            <p className="text-sm">
              Enable the Technical Skills section above to add your tech stack, tools, and more.
            </p>
          </div>
        )}
      </CardContent>
    </Card>
  )
}

