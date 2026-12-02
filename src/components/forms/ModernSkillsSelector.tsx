'use client'

import React, { useState, useMemo } from 'react'
import { useResume } from '@/contexts/ResumeContext'
import {
  skillsDatabase,
  requiredSkillsByDomain,
  mergeSkillsIntoSelected,
} from '@/data/skillsDatabase'
import { DomainTabs } from './DomainTabs'
import { SkillChip } from './SkillChip'
import { CustomSkillInput } from './CustomSkillInput'
import { Card, CardHeader, CardContent, CardTitle } from '@/components/ui/Card'
import { Input } from '@/components/ui/Input'
import { Search, Info, CheckCheck, Eraser } from 'lucide-react'
import { Button } from '@/components/ui/Button'
import { useToast } from '@/contexts/ToastContext'
import { CategorySkills } from '@/types'

export function ModernSkillsSelector() {
  const { state, updateSelectedSkills, updateTemplateSettings } = useResume()
  const { showSuccess } = useToast()
  const { selectedSkills = {}, templateSettings } = state.resume

  const [activeDomain, setActiveDomain] = useState('technology')
  const [searchQuery, setSearchQuery] = useState('')

  // Ensure the section is always enabled
  React.useEffect(() => {
    if (!templateSettings?.showTechnicalSkills) {
      updateTemplateSettings({ ...templateSettings!, showTechnicalSkills: true })
    }
  }, [templateSettings, updateTemplateSettings])

  const currentDomain = skillsDatabase.find(d => d.id === activeDomain)

  // Filter skills based on search query
  const filteredCategories = useMemo(() => {
    if (!currentDomain) return []
    if (!searchQuery.trim()) return currentDomain.categories

    return currentDomain.categories
      .map(category => ({
        ...category,
        skills: category.skills.filter(skill =>
          skill.toLowerCase().includes(searchQuery.toLowerCase())
        )
      }))
      .filter(category => category.skills.length > 0)
  }, [currentDomain, searchQuery])

  const isSkillSelected = (domainId: string, categoryId: string, skill: string, isCustom: boolean = false): boolean => {
    const domainSkills = selectedSkills[domainId]
    if (!domainSkills) return false
    const categorySkills = domainSkills[categoryId]
    if (!categorySkills) return false
    return isCustom 
      ? categorySkills.custom?.includes(skill) ?? false
      : categorySkills.predefined?.includes(skill) ?? false
  }

  const toggleSkill = (domainId: string, categoryId: string, skill: string, isCustom: boolean = false) => {
    const newSelectedSkills = JSON.parse(JSON.stringify(selectedSkills))
    
    if (!newSelectedSkills[domainId]) {
      newSelectedSkills[domainId] = {}
    }
    if (!newSelectedSkills[domainId][categoryId]) {
      newSelectedSkills[domainId][categoryId] = { predefined: [], custom: [] }
    }

    const skillArray = isCustom ? 'custom' : 'predefined'
    const skills = newSelectedSkills[domainId][categoryId][skillArray]
    const index = skills.indexOf(skill)

    if (index > -1) {
      skills.splice(index, 1)
    } else {
      skills.push(skill)
    }

    updateSelectedSkills(newSelectedSkills)
  }

  const addCustomSkill = (domainId: string, categoryId: string, skill: string) => {
    const newSelectedSkills = JSON.parse(JSON.stringify(selectedSkills))
    
    if (!newSelectedSkills[domainId]) {
      newSelectedSkills[domainId] = {}
    }
    if (!newSelectedSkills[domainId][categoryId]) {
      newSelectedSkills[domainId][categoryId] = { predefined: [], custom: [] }
    }

    // Check for duplicates in both predefined and custom
    const categorySkills = newSelectedSkills[domainId][categoryId]
    if (!categorySkills.custom.includes(skill) && !categorySkills.predefined.includes(skill)) {
      categorySkills.custom.push(skill)
      updateSelectedSkills(newSelectedSkills)
    }
  }

  const handleToggle = (checked: boolean) => {
    // Not used anymore, but keeping for backward compatibility
    updateTemplateSettings({ ...templateSettings!, showTechnicalSkills: checked })
  }

  const getSelectedCount = () => {
    let count = 0
    Object.values(selectedSkills).forEach(domain => {
      Object.values(domain).forEach((category: CategorySkills) => {
        count += category.predefined.length + category.custom.length
      })
    })
    return count
  }

  const addRequiredSkillsForDomain = () => {
    const required = requiredSkillsByDomain[activeDomain]
    if (!required) return
    const skillNames = Object.values(required).flat()
    const next = mergeSkillsIntoSelected(selectedSkills, skillNames)
    updateSelectedSkills(next)
    showSuccess(
      'Required skills added',
      `Added ${skillNames.length} hiring-screen skills for ${currentDomain?.name || 'this domain'}.`
    )
  }

  const selectAllInCategory = (categoryId: string, skills: string[]) => {
    const next = JSON.parse(JSON.stringify(selectedSkills))
    if (!next[activeDomain]) next[activeDomain] = {}
    const existing = next[activeDomain][categoryId] || { predefined: [], custom: [] }
    next[activeDomain][categoryId] = {
      predefined: [...skills],
      custom: existing.custom || [],
    }
    updateSelectedSkills(next)
  }

  const clearCategory = (categoryId: string) => {
    const next = JSON.parse(JSON.stringify(selectedSkills))
    if (next[activeDomain]?.[categoryId]) {
      next[activeDomain][categoryId] = { predefined: [], custom: [] }
      updateSelectedSkills(next)
    }
  }

  const selectAllInDomain = () => {
    if (!currentDomain) return
    const next = JSON.parse(JSON.stringify(selectedSkills))
    if (!next[activeDomain]) next[activeDomain] = {}
    currentDomain.categories.forEach((category) => {
      const existing = next[activeDomain][category.id] || { predefined: [], custom: [] }
      next[activeDomain][category.id] = {
        predefined: [...category.skills],
        custom: existing.custom || [],
      }
    })
    updateSelectedSkills(next)
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-gray-900">
          <div className="flex items-center gap-3">
            <span>Professional Skills</span>
            <span className="px-2 py-1 text-xs font-medium bg-blue-100 text-blue-700 rounded-full">
              {getSelectedCount()} selected
            </span>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button
              type="button"
              size="sm"
              onClick={addRequiredSkillsForDomain}
              className="text-xs"
            >
              <CheckCheck className="w-3.5 h-3.5 mr-1" />
              Add all required
            </Button>
            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={selectAllInDomain}
              className="text-xs"
            >
              Select all in domain
            </Button>
          </div>
        </CardTitle>
      </CardHeader>

      <CardContent className="space-y-6 text-gray-900">
        {/* Domain Tabs */}
        <DomainTabs
          domains={skillsDatabase}
          activeDomain={activeDomain}
          onDomainChange={setActiveDomain}
        />

        {/* Search Bar */}
        <div className="relative">
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-gray-400" />
          <Input
            placeholder="Search skills..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="pl-10"
          />
        </div>

        {/* Category Cards */}
        <div className="space-y-6">
          {filteredCategories.map((category) => {
            const categorySkills = selectedSkills[activeDomain]?.[category.id] || { predefined: [], custom: [] }
            const hasSelectedSkills = categorySkills.predefined.length > 0 || categorySkills.custom.length > 0

            return (
              <div key={category.id} className="border border-gray-200 rounded-lg p-4 hover:shadow-md transition-shadow">
                <div className="mb-3 flex items-start justify-between gap-3">
                  <div>
                    <h3 className="text-base font-semibold text-gray-900 flex items-center gap-2">
                      {category.name}
                      {hasSelectedSkills && (
                        <span className="text-xs font-medium px-2 py-0.5 bg-blue-100 text-blue-700 rounded-full">
                          {categorySkills.predefined.length + categorySkills.custom.length}
                        </span>
                      )}
                    </h3>
                    <p className="text-xs text-gray-500 mt-1">{category.description}</p>
                  </div>
                  <div className="flex gap-1 shrink-0">
                    <button
                      type="button"
                      onClick={() => selectAllInCategory(category.id, category.skills)}
                      className="text-[11px] font-medium text-blue-700 hover:text-blue-900 px-2 py-1 rounded hover:bg-blue-50"
                    >
                      Select all
                    </button>
                    <button
                      type="button"
                      onClick={() => clearCategory(category.id)}
                      className="text-[11px] font-medium text-slate-500 hover:text-slate-800 px-2 py-1 rounded hover:bg-slate-50 inline-flex items-center gap-1"
                    >
                      <Eraser className="w-3 h-3" />
                      Clear
                    </button>
                  </div>
                </div>

                {/* Predefined Skills */}
                <div className="flex flex-wrap gap-2 mb-2">
                  {category.skills.map((skill) => (
                    <SkillChip
                      key={skill}
                      skill={skill}
                      isSelected={isSkillSelected(activeDomain, category.id, skill, false)}
                      onClick={() => toggleSkill(activeDomain, category.id, skill, false)}
                    />
                  ))}
                </div>

                {/* Custom Skills */}
                {categorySkills.custom.length > 0 && (
                  <div className="flex flex-wrap gap-2 mt-3 pt-3 border-t border-gray-100">
                    {categorySkills.custom.map((skill) => (
                      <SkillChip
                        key={skill}
                        skill={skill}
                        isSelected={true}
                        isCustom={true}
                        onClick={() => {}}
                        onRemove={() => toggleSkill(activeDomain, category.id, skill, true)}
                      />
                    ))}
                  </div>
                )}

                {/* Custom Skill Input */}
                <CustomSkillInput
                  onAdd={(skill) => addCustomSkill(activeDomain, category.id, skill)}
                  placeholder={`Add custom ${category.name.toLowerCase()} skill...`}
                />
              </div>
            )
          })}
        </div>

        {/* Info Banner */}
        <div className="flex items-start gap-2 p-3 bg-blue-50 border border-blue-200 rounded-lg mt-6">
          <Info className="w-4 h-4 text-blue-600 mt-0.5 flex-shrink-0" />
          <div className="text-sm text-blue-700">
            <p className="font-medium mb-1">Tips for selecting skills:</p>
            <ul className="list-disc list-inside space-y-1 text-xs">
              <li>Use <strong>Add all required</strong> to apply hiring-screen skills for this domain</li>
              <li>Select 10-15 skills per domain for optimal resume layout</li>
              <li>Click on predefined skills to toggle selection</li>
              <li>Add custom skills if you don&apos;t find what you need</li>
              <li>Custom skills are marked with a ✏️ emoji</li>
            </ul>
          </div>
        </div>
      </CardContent>
    </Card>
  )
}

