'use client'

import React, { useState } from 'react'
import { useResume } from '@/contexts/ResumeContext'
import { useAI } from '@/contexts/AIContext'
import { Button } from '@/components/ui/Button'
import { Input } from '@/components/ui/Input'
import { Textarea } from '@/components/ui/Textarea'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/Card'
import { Education } from '@/types'
import { Trash2, Sparkles } from 'lucide-react'
import { generateId } from '@/lib/utils'
import { useToast } from '@/contexts/ToastContext'

export function EducationForm() {
  const { state, addEducation, updateEducation, deleteEducation } = useResume()
  const { improveEducationDescription, state: aiState } = useAI()
  const [editingId, setEditingId] = useState<string | null>(null)
  const [formData, setFormData] = useState<Education>({
    institution: '',
    degree: '',
    field: '',
    location: '',
    startDate: '',
    endDate: '',
    gpa: '',
    scoreType: 'PERCENTAGE',
    scoreValue: '',
    description: '',
    order: state.resume.education.length,
  })

  const handleInputChange = (field: keyof Education, value: string) => {
    setFormData(prev => ({ ...prev, [field]: value }))
  }
  const { showError } = useToast()

  const handleSave = () => {
    const validateEducation = () => {
      if (!formData.institution?.trim()) {
        showError('Institution is required', 'Please enter the institution name.')
        return false
      }
      if (!formData.degree?.trim()) {
        showError('Degree is required', 'Please enter the degree.')
        return false
      }
      if (!formData.location?.trim()) {
        showError('Location is required', 'Please enter the location.')
        return false
      }
      if (!formData.startDate?.trim()) {
        showError('Start Date is required', 'Please enter the start date.')
        return false
      }
      if (!formData.endDate?.trim()) {
        showError('End Date is required', 'Please enter the end date.')
        return false
      }
      return true
    }

    if (!validateEducation()) {
      return
    }
    if (editingId) {
      updateEducation({ ...formData, id: editingId })
    } else {
      addEducation({ ...formData, id: generateId() })
    }
    resetForm()
  }

  const handleEdit = (education: Education) => {
    setFormData(education)
    setEditingId(education.id!)
  }

  const handleDelete = (id: string) => {
    deleteEducation(id)
  }

  const resetForm = () => {
    setFormData({
      institution: '',
      degree: '',
      field: '',
      location: '',
      startDate: '',
      endDate: '',
      gpa: '',
      scoreType: 'PERCENTAGE',
      scoreValue: '',
      description: '',
      order: state.resume.education.length,
    })
    setEditingId(null)
  }

  const handleImproveDescription = async () => {
    if (!formData.description) return

    try {
      const improvedDescription = await improveEducationDescription(
        formData.description,
        `${formData.degree} in ${formData.field} at ${formData.institution}`
      )
      setFormData(prev => ({ ...prev, description: improvedDescription }))
    } catch (error) {
      console.error('Failed to improve description:', error)
    }
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-gray-900">Education</CardTitle>
      </CardHeader>
      <CardContent className="space-y-6 text-gray-900">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <Input
            label="Institution"
            value={formData.institution}
            onChange={(e) => handleInputChange('institution', e.target.value)}
            placeholder="University of California"
          />
          <Input
            label="Degree"
            value={formData.degree}
            onChange={(e) => handleInputChange('degree', e.target.value)}
            placeholder="Bachelor of Science"
          />
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <Input
            label="Field of Study"
            value={formData.field}
            onChange={(e) => handleInputChange('field', e.target.value)}
            placeholder="Computer Science"
          />
          <Input
            label="Location"
            value={formData.location}
            onChange={(e) => handleInputChange('location', e.target.value)}
            placeholder="Berkeley, CA"
          />
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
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
          />
        </div>

        {/* Score Type and Value Section */}
        <div className="space-y-3 p-4 bg-gray-50 rounded-lg">
          <label className="block text-sm font-medium text-gray-700">
            Academic Score (Optional - Choose One)
          </label>
          
          <div className="flex flex-wrap gap-4">
            <label className="flex items-center cursor-pointer">
              <input
                type="radio"
                name={`scoreType-${editingId || 'new'}`}
                value="PERCENTAGE"
                checked={formData.scoreType === 'PERCENTAGE'}
                onChange={(e) => handleInputChange('scoreType', e.target.value)}
                className="w-4 h-4 text-blue-600 border-gray-300 focus:ring-blue-500"
              />
              <span className="ml-2 text-sm text-gray-700">Percentage (%)</span>
            </label>
            <label className="flex items-center cursor-pointer">
              <input
                type="radio"
                name={`scoreType-${editingId || 'new'}`}
                value="CGPA"
                checked={formData.scoreType === 'CGPA'}
                onChange={(e) => handleInputChange('scoreType', e.target.value)}
                className="w-4 h-4 text-blue-600 border-gray-300 focus:ring-blue-500"
              />
              <span className="ml-2 text-sm text-gray-700">CGPA</span>
            </label>
          </div>

          <Input
            label={formData.scoreType === 'PERCENTAGE' ? 'Percentage Score' : 'CGPA Score'}
            value={formData.scoreValue || ''}
            onChange={(e) => handleInputChange('scoreValue', e.target.value)}
            placeholder={formData.scoreType === 'PERCENTAGE' ? '77' : '7.7'}
          />
          <p className="text-xs text-gray-500 mt-1">
            {formData.scoreType === 'PERCENTAGE' 
              ? 'Enter 0-100 (e.g., 77 for 77%)' 
              : 'Enter value out of 10 or 4 (e.g., 7.7/10)'
            }
          </p>
        </div>

        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <label className="text-sm font-medium text-gray-700">
              Description (Optional)
            </label>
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
          <Textarea
            value={formData.description}
            onChange={(e) => handleInputChange('description', e.target.value)}
            placeholder="Relevant coursework, honors, or achievements..."
            rows={3}
          />
        </div>

        <div className="flex justify-end space-x-2">
          <Button variant="outline" onClick={resetForm}>
            Cancel
          </Button>
          <Button onClick={handleSave} className="!text-white">
            {editingId ? 'Update Education' : 'Add Education'}
          </Button>
        </div>

        {state.resume.education.length > 0 && (
          <div className="space-y-4">
            <h3 className="text-lg font-medium">Your Education</h3>
            {state.resume.education.map((education) => (
              <div key={education.id} className="border rounded-lg p-4">
                <div className="flex justify-between items-start">
                  <div>
                    <h4 className="font-medium">{education.degree}</h4>
                    <p className="text-gray-600">{education.institution}</p>
                    {education.field && (
                      <p className="text-sm text-gray-500">{education.field}</p>
                    )}
                    <p className="text-sm text-gray-500">
                      {education.startDate} - {education.endDate || 'Present'}
                    </p>
                    {education.gpa && (
                      <p className="text-sm text-gray-500">GPA: {education.gpa}</p>
                    )}
                    {education.description && (
                      <p className="text-sm mt-2">{education.description}</p>
                    )}
                  </div>
                  <div className="flex space-x-2">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => handleEdit(education)}
                    >
                      Edit
                    </Button>
                    <Button
                      variant="destructive"
                      size="sm"
                      onClick={() => handleDelete(education.id!)}
                    >
                      <Trash2 className="w-4 h-4" />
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
