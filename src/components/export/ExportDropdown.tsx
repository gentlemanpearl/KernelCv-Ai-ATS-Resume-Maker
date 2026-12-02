'use client'

import React, { useState, useRef, useEffect } from 'react'
import { useResume } from '@/contexts/ResumeContext'
import { useToast } from '@/contexts/ToastContext'
import { downloadDocxResume } from '@/lib/docx-export'
import {
  Download,
  FileText,
  FileCode,
  FileDown,
  Printer,
  ChevronDown,
  CheckCircle,
  Loader2,
  Sparkles,
} from 'lucide-react'
import jsPDF from 'jspdf'
import html2canvas from 'html2canvas'

interface ExportDropdownProps {
  resumeRef?: React.RefObject<HTMLDivElement | null>
  className?: string
  buttonClassName?: string
  align?: 'left' | 'right'
}

export function ExportDropdown({
  resumeRef,
  className = '',
  buttonClassName = '',
  align = 'right',
}: ExportDropdownProps) {
  const { state } = useResume()
  const { showSuccess, showError } = useToast()
  const [isOpen, setIsOpen] = useState(false)
  const [isExporting, setIsExporting] = useState(false)
  const [exportingFormat, setExportingFormat] = useState<'pdf' | 'docx' | 'json' | null>(null)
  const dropdownRef = useRef<HTMLDivElement>(null)

  const { resume } = state
  const firstName = resume.personalInfo?.firstName || 'Resume'
  const lastName = resume.personalInfo?.lastName || ''
  const baseFilename = `${firstName}${lastName ? '_' + lastName : ''}_Resume`

  // Close dropdown on outside click
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsOpen(false)
      }
    }
    if (isOpen) {
      document.addEventListener('mousedown', handleClickOutside)
    }
    return () => {
      document.removeEventListener('mousedown', handleClickOutside)
    }
  }, [isOpen])

  // 1. PDF EXPORT
  const handleExportPDF = async () => {
    setIsOpen(false)
    setIsExporting(true)
    setExportingFormat('pdf')

    try {
      if (!resumeRef?.current) {
        // Fallback: use window.print() if ref is missing
        window.print()
        setIsExporting(false)
        setExportingFormat(null)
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
    } catch (error) {
      console.error('PDF export failed:', error)
      showError('Failed to generate PDF. You can also use browser Print to PDF.')
    } finally {
      setIsExporting(false)
      setExportingFormat(null)
    }
  }

  // 2. MS WORD (.DOCX) EXPORT
  const handleExportDOCX = async () => {
    setIsOpen(false)
    setIsExporting(true)
    setExportingFormat('docx')

    try {
      await downloadDocxResume(resume, `${baseFilename}.docx`)
      showSuccess('Word (.docx) resume downloaded successfully!')
    } catch (error) {
      console.error('DOCX export failed:', error)
      showError('Failed to generate Word document. Please try again.')
    } finally {
      setIsExporting(false)
      setExportingFormat(null)
    }
  }

  // 3. JSON RESUME EXPORT
  const handleExportJSON = () => {
    setIsOpen(false)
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
    } catch (error) {
      console.error('JSON export failed:', error)
      showError('Failed to export JSON data')
    } finally {
      setIsExporting(false)
      setExportingFormat(null)
    }
  }

  // 4. BROWSER PRINT
  const handlePrint = () => {
    setIsOpen(false)
    window.print()
  }

  return (
    <div ref={dropdownRef} className={`relative inline-block text-left ${className}`}>
      {/* Trigger Button */}
      <button
        type="button"
        onClick={() => setIsOpen((prev) => !prev)}
        disabled={isExporting}
        className={`flex items-center gap-2 px-3.5 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs shadow-sm transition-all hover:scale-[1.02] active:scale-[0.98] disabled:opacity-70 ${buttonClassName}`}
      >
        {isExporting ? (
          <>
            <Loader2 className="w-3.5 h-3.5 animate-spin !text-white" />
            <span className="!text-white">
              Exporting {exportingFormat?.toUpperCase()}...
            </span>
          </>
        ) : (
          <>
            <Download className="w-3.5 h-3.5 !text-white" />
            <span className="!text-white">Download</span>
            <ChevronDown
              className={`w-3 h-3 !text-white transition-transform duration-200 ${
                isOpen ? 'rotate-180' : ''
              }`}
            />
          </>
        )}
      </button>

      {/* Dropdown Menu */}
      {isOpen && (
        <div
          className={`absolute ${
            align === 'right' ? 'right-0' : 'left-0'
          } mt-2 w-72 origin-top-right rounded-2xl bg-white p-2 shadow-2xl ring-1 ring-black/10 border border-slate-200 z-50 animate-in fade-in zoom-in-95 duration-150`}
        >
          <div className="px-3 py-2 border-b border-slate-100">
            <p className="text-[11px] font-extrabold uppercase tracking-wider text-slate-400">
              Download Local Copy
            </p>
            <p className="text-xs font-semibold text-slate-800">
              Save resume directly to your device
            </p>
          </div>

          <div className="py-1 space-y-1">
            {/* Option 1: PDF */}
            <button
              onClick={handleExportPDF}
              className="w-full flex items-start gap-3 p-2.5 rounded-xl hover:bg-blue-50 text-left group transition-colors"
            >
              <div className="p-2 bg-red-100 text-red-600 rounded-lg group-hover:bg-red-200 transition-colors flex-shrink-0 mt-0.5">
                <FileDown className="w-4 h-4 text-red-600" />
              </div>
              <div className="flex-1">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-slate-900 group-hover:text-blue-600">
                    PDF Document (.pdf)
                  </span>
                  <span className="text-[10px] font-extrabold text-emerald-700 bg-emerald-100 px-1.5 py-0.5 rounded">
                    ATS Best
                  </span>
                </div>
                <p className="text-[11px] text-slate-500">
                  Universal format, ideal for applications & emails
                </p>
              </div>
            </button>

            {/* Option 2: Word .docx */}
            <button
              onClick={handleExportDOCX}
              className="w-full flex items-start gap-3 p-2.5 rounded-xl hover:bg-blue-50 text-left group transition-colors"
            >
              <div className="p-2 bg-blue-100 text-blue-600 rounded-lg group-hover:bg-blue-200 transition-colors flex-shrink-0 mt-0.5">
                <FileText className="w-4 h-4 text-blue-600" />
              </div>
              <div className="flex-1">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-slate-900 group-hover:text-blue-600">
                    MS Word (.docx)
                  </span>
                  <span className="text-[10px] font-extrabold text-blue-700 bg-blue-100 px-1.5 py-0.5 rounded">
                    Editable
                  </span>
                </div>
                <p className="text-[11px] text-slate-500">
                  Fully editable document with formatted styles
                </p>
              </div>
            </button>

            {/* Option 3: JSON */}
            <button
              onClick={handleExportJSON}
              className="w-full flex items-start gap-3 p-2.5 rounded-xl hover:bg-blue-50 text-left group transition-colors"
            >
              <div className="p-2 bg-amber-100 text-amber-700 rounded-lg group-hover:bg-amber-200 transition-colors flex-shrink-0 mt-0.5">
                <FileCode className="w-4 h-4 text-amber-700" />
              </div>
              <div className="flex-1">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-slate-900 group-hover:text-blue-600">
                    JSON Resume (.json)
                  </span>
                  <span className="text-[10px] font-extrabold text-slate-700 bg-slate-100 px-1.5 py-0.5 rounded">
                    Backup
                  </span>
                </div>
                <p className="text-[11px] text-slate-500">
                  Raw data backup to reload or re-import later
                </p>
              </div>
            </button>

            {/* Option 4: Direct Print */}
            <button
              onClick={handlePrint}
              className="w-full flex items-start gap-3 p-2.5 rounded-xl hover:bg-slate-100 text-left group transition-colors border-t border-slate-100"
            >
              <div className="p-2 bg-slate-100 text-slate-700 rounded-lg group-hover:bg-slate-200 transition-colors flex-shrink-0 mt-0.5">
                <Printer className="w-4 h-4 text-slate-700" />
              </div>
              <div className="flex-1">
                <span className="text-xs font-bold text-slate-900">
                  Print / Save to PDF
                </span>
                <p className="text-[11px] text-slate-500">
                  Open browser print dialog for A4 physical print
                </p>
              </div>
            </button>
          </div>
        </div>
      )}
    </div>
  )
}

