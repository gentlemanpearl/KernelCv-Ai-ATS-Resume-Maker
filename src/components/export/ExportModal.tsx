'use client'

import React, { useState } from 'react'
import { useResume } from '@/contexts/ResumeContext'
import { useToast } from '@/contexts/ToastContext'
import { downloadDocxResume } from '@/lib/docx-export'
import {
  X,
  FileDown,
  FileText,
  FileCode,
  Printer,
  CheckCircle2,
  Loader2,
  Sparkles,
  Download,
} from 'lucide-react'
import jsPDF from 'jspdf'
import html2canvas from 'html2canvas'

interface ExportModalProps {
  isOpen: boolean
  onClose: () => void
  resumeRef?: React.RefObject<HTMLDivElement | null>
}

export function ExportModal({ isOpen, onClose, resumeRef }: ExportModalProps) {
  const { state } = useResume()
  const { showSuccess, showError } = useToast()
  const [isExporting, setIsExporting] = useState(false)
  const [exportingFormat, setExportingFormat] = useState<'pdf' | 'docx' | 'json' | null>(null)

  if (!isOpen) return null

  const { resume } = state
  const firstName = resume.personalInfo?.firstName || 'Resume'
  const lastName = resume.personalInfo?.lastName || ''
  const baseFilename = `${firstName}${lastName ? '_' + lastName : ''}_Resume`

  // 1. PDF EXPORT
  const handleExportPDF = async () => {
    setIsExporting(true)
    setExportingFormat('pdf')

    try {
      if (!resumeRef?.current) {
        window.print()
        setIsExporting(false)
        setExportingFormat(null)
        onClose()
        return
      }

      const element = resumeRef.current
      const originalScrollPos = window.scrollY
      window.scrollTo(0, 0)

      await new Promise((resolve) => setTimeout(resolve, 350))

      const canvas = await html2canvas(element, {
        scale: 2,
        useCORS: true,
        allowTaint: true,
        backgroundColor: '#ffffff',
        logging: false,
        imageTimeout: 0,
        windowWidth: element.scrollWidth,
        windowHeight: element.scrollHeight,
      })

      window.scrollTo(0, originalScrollPos)

      const pdf = new jsPDF({
        orientation: 'portrait',
        unit: 'mm',
        format: 'a4',
        compress: true,
      })

      const pageWidth = 210
      const pageHeight = 297
      const imgWidth = pageWidth
      const imgHeight = (canvas.height * pageWidth) / canvas.width
      const totalPages = Math.ceil(imgHeight / pageHeight)

      for (let page = 0; page < totalPages; page++) {
        if (page > 0) {
          pdf.addPage()
        }

        const sourceY = (page * pageHeight * canvas.width) / pageWidth
        const sourceHeight = (pageHeight * canvas.width) / pageWidth

        const pageCanvas = document.createElement('canvas')
        const pageCtx = pageCanvas.getContext('2d')

        if (pageCtx) {
          pageCanvas.width = canvas.width
          pageCanvas.height = Math.min(sourceHeight, canvas.height - sourceY)

          pageCtx.fillStyle = '#ffffff'
          pageCtx.fillRect(0, 0, pageCanvas.width, pageCanvas.height)
          pageCtx.drawImage(
            canvas,
            0,
            sourceY,
            canvas.width,
            pageCanvas.height,
            0,
            0,
            canvas.width,
            pageCanvas.height
          )

          const pageImgData = pageCanvas.toDataURL('image/png', 1.0)
          const pageImgHeight = (pageCanvas.height * pageWidth) / canvas.width

          pdf.addImage(pageImgData, 'PNG', 0, 0, imgWidth, pageImgHeight, undefined, 'FAST')
        }
      }

      pdf.save(`${baseFilename}.pdf`)
      showSuccess('PDF downloaded successfully!')
      onClose()
    } catch (error) {
      console.error('PDF export failed:', error)
      showError('Failed to generate PDF. You can also print directly to PDF.')
    } finally {
      setIsExporting(false)
      setExportingFormat(null)
    }
  }

  // 2. MS WORD (.DOCX) EXPORT
  const handleExportDOCX = async () => {
    setIsExporting(true)
    setExportingFormat('docx')

    try {
      await downloadDocxResume(resume, `${baseFilename}.docx`)
      showSuccess('MS Word (.docx) document downloaded successfully!')
      onClose()
    } catch (error) {
      console.error('DOCX export error:', error)
      showError('Failed to generate Word document')
    } finally {
      setIsExporting(false)
      setExportingFormat(null)
    }
  }

  // 3. JSON DATA EXPORT
  const handleExportJSON = () => {
    setIsExporting(true)
    setExportingFormat('json')

    try {
      const resumeData = {
        meta: {
          version: '1.0',
          generator: 'KernelCV Studio',
          exportedAt: new Date().toISOString(),
        },
        personalInfo: resume.personalInfo,
        experiences: resume.experiences,
        education: resume.education,
        skills: resume.skills,
        projects: resume.projects,
        template: resume.template,
        templateSettings: resume.templateSettings,
        title: resume.title,
      }

      const jsonStr = JSON.stringify(resumeData, null, 2)
      const blob = new Blob([jsonStr], { type: 'application/json' })
      const url = URL.createObjectURL(blob)

      const link = document.createElement('a')
      link.href = url
      link.download = `${baseFilename}_Data.json`
      document.body.appendChild(link)
      link.click()
      document.body.removeChild(link)
      URL.revokeObjectURL(url)

      showSuccess('JSON resume data downloaded successfully!')
      onClose()
    } catch (error) {
      console.error('JSON export error:', error)
      showError('Failed to export JSON data')
    } finally {
      setIsExporting(false)
      setExportingFormat(null)
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5 bg-slate-950/75 backdrop-blur-sm animate-in fade-in duration-200 overflow-hidden">
      <div className="bg-white rounded-3xl max-w-lg w-full p-5 sm:p-6 shadow-2xl border border-slate-200 relative my-auto max-h-[92vh] overflow-y-auto scrollbar-thin">
        {/* Header */}
        <div className="flex items-center justify-between pb-4 mb-4 border-b border-slate-100">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-blue-100 text-blue-700 flex items-center justify-center">
              <Download className="w-5 h-5 text-blue-700" />
            </div>
            <div>
              <h3 className="text-base font-extrabold text-slate-900">Download Resume</h3>
              <p className="text-xs text-slate-500">Save to your device in any standard format</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-full text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Options Grid */}
        <div className="space-y-3">
          {/* 1. PDF */}
          <button
            onClick={handleExportPDF}
            disabled={isExporting}
            className="w-full flex items-center justify-between p-4 rounded-2xl border-2 border-slate-200 hover:border-red-500 hover:bg-red-50/40 text-left transition-all group"
          >
            <div className="flex items-center gap-3.5">
              <div className="w-11 h-11 rounded-xl bg-red-100 text-red-600 flex items-center justify-center group-hover:scale-105 transition-transform flex-shrink-0">
                <FileDown className="w-5 h-5 text-red-600" />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <span className="text-sm font-bold text-slate-900 group-hover:text-red-700">
                    PDF Document (.pdf)
                  </span>
                  <span className="text-[10px] font-extrabold text-emerald-800 bg-emerald-100 px-2 py-0.5 rounded-full">
                    Recommended
                  </span>
                </div>
                <p className="text-xs text-slate-500 mt-0.5">
                  ATS-optimized vector document, best for online applications
                </p>
              </div>
            </div>
            {exportingFormat === 'pdf' ? (
              <Loader2 className="w-5 h-5 text-red-600 animate-spin" />
            ) : (
              <Download className="w-4 h-4 text-slate-400 group-hover:text-red-600" />
            )}
          </button>

          {/* 2. DOCX */}
          <button
            onClick={handleExportDOCX}
            disabled={isExporting}
            className="w-full flex items-center justify-between p-4 rounded-2xl border-2 border-slate-200 hover:border-blue-500 hover:bg-blue-50/40 text-left transition-all group"
          >
            <div className="flex items-center gap-3.5">
              <div className="w-11 h-11 rounded-xl bg-blue-100 text-blue-600 flex items-center justify-center group-hover:scale-105 transition-transform flex-shrink-0">
                <FileText className="w-5 h-5 text-blue-600" />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <span className="text-sm font-bold text-slate-900 group-hover:text-blue-700">
                    Microsoft Word (.docx)
                  </span>
                  <span className="text-[10px] font-extrabold text-blue-800 bg-blue-100 px-2 py-0.5 rounded-full">
                    Editable
                  </span>
                </div>
                <p className="text-xs text-slate-500 mt-0.5">
                  Fully editable with formatted headings, company dates & bullets
                </p>
              </div>
            </div>
            {exportingFormat === 'docx' ? (
              <Loader2 className="w-5 h-5 text-blue-600 animate-spin" />
            ) : (
              <Download className="w-4 h-4 text-slate-400 group-hover:text-blue-600" />
            )}
          </button>

          {/* 3. JSON */}
          <button
            onClick={handleExportJSON}
            disabled={isExporting}
            className="w-full flex items-center justify-between p-4 rounded-2xl border-2 border-slate-200 hover:border-amber-500 hover:bg-amber-50/40 text-left transition-all group"
          >
            <div className="flex items-center gap-3.5">
              <div className="w-11 h-11 rounded-xl bg-amber-100 text-amber-700 flex items-center justify-center group-hover:scale-105 transition-transform flex-shrink-0">
                <FileCode className="w-5 h-5 text-amber-700" />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <span className="text-sm font-bold text-slate-900 group-hover:text-amber-800">
                    JSON Resume Data (.json)
                  </span>
                  <span className="text-[10px] font-extrabold text-slate-700 bg-slate-100 px-2 py-0.5 rounded-full">
                    Data Backup
                  </span>
                </div>
                <p className="text-xs text-slate-500 mt-0.5">
                  Complete structured data to back up and reload anytime
                </p>
              </div>
            </div>
            {exportingFormat === 'json' ? (
              <Loader2 className="w-5 h-5 text-amber-700 animate-spin" />
            ) : (
              <Download className="w-4 h-4 text-slate-400 group-hover:text-amber-700" />
            )}
          </button>
        </div>

        {/* Footer info */}
        <div className="mt-5 pt-3 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500">
          <span>100% Client-Side & Private</span>
          <button
            onClick={() => {
              onClose()
              window.print()
            }}
            className="font-bold text-blue-600 hover:text-blue-800 hover:underline flex items-center gap-1"
          >
            <Printer className="w-3.5 h-3.5" />
            <span>Print to A4</span>
          </button>
        </div>
      </div>
    </div>
  )
}

