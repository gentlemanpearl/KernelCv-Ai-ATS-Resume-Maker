import {
  Document,
  Paragraph,
  TextRun,
  HeadingLevel,
  Packer,
  AlignmentType,
  BorderStyle,
  convertInchesToTwip,
} from 'docx'
import { Resume } from '@/types'
import { formatShortMonth } from '@/lib/utils'

/**
 * Generates an ATS-friendly, professionally formatted Microsoft Word (.docx) document
 * from the user's resume data, completely client-side.
 */
export async function generateDocxResume(resume: Resume): Promise<Blob> {
  const personalInfo = resume.personalInfo || { firstName: '', lastName: '', email: '' }
  const fullName = `${personalInfo.firstName || ''} ${personalInfo.lastName || ''}`.trim() || 'Resume'
  const primaryColorHex = (resume.templateSettings?.customColor || '#1e3a8a').replace('#', '')

  const children: Paragraph[] = []

  // 1. CANDIDATE NAME (HEADING / TITLE)
  children.push(
    new Paragraph({
      alignment: AlignmentType.CENTER,
      spacing: { after: 120, before: 0 },
      children: [
        new TextRun({
          text: fullName,
          bold: true,
          size: 36, // 18pt
          font: 'Arial',
          color: primaryColorHex,
        }),
      ],
    })
  )

  // 2. CONTACT DETAILS LINE
  const contactParts: string[] = []
  if (personalInfo.phone) contactParts.push(personalInfo.phone)
  if (personalInfo.email) contactParts.push(personalInfo.email)
  if (personalInfo.location) contactParts.push(personalInfo.location)
  if (personalInfo.linkedin) contactParts.push(`LinkedIn: ${personalInfo.linkedin}`)
  if (personalInfo.github) contactParts.push(`GitHub: ${personalInfo.github}`)
  if (personalInfo.website) contactParts.push(`Portfolio: ${personalInfo.website}`)

  if (contactParts.length > 0) {
    children.push(
      new Paragraph({
        alignment: AlignmentType.CENTER,
        spacing: { after: 240 },
        children: [
          new TextRun({
            text: contactParts.join('  |  '),
            size: 19, // 9.5pt
            font: 'Arial',
            color: '475569',
          }),
        ],
      })
    )
  }

  // Section Heading Helper
  const createSectionHeader = (title: string): Paragraph => {
    return new Paragraph({
      heading: HeadingLevel.HEADING_2,
      spacing: { before: 240, after: 120 },
      border: {
        bottom: {
          color: primaryColorHex,
          space: 4,
          style: BorderStyle.SINGLE,
          size: 12,
        },
      },
      children: [
        new TextRun({
          text: title.toUpperCase(),
          bold: true,
          size: 24, // 12pt
          font: 'Arial',
          color: primaryColorHex,
        }),
      ],
    })
  }

  // SECTION ORDER
  const sectionOrder = resume.templateSettings?.sectionOrder && resume.templateSettings.sectionOrder.length > 0
    ? resume.templateSettings.sectionOrder
    : ['summary', 'experience', 'education', 'skills', 'projects']

  for (const sectionId of sectionOrder) {
    switch (sectionId) {
      // 3. PROFESSIONAL SUMMARY
      case 'summary': {
        if (personalInfo.summary) {
          children.push(createSectionHeader('Professional Summary'))
          children.push(
            new Paragraph({
              spacing: { after: 180 },
              children: [
                new TextRun({
                  text: personalInfo.summary,
                  size: 21, // 10.5pt
                  font: 'Arial',
                  color: '334155',
                }),
              ],
            })
          )
        }
        break
      }

      // 4. WORK EXPERIENCE
      case 'experience': {
        if (resume.experiences && resume.experiences.length > 0) {
          children.push(createSectionHeader('Work Experience'))

          resume.experiences.forEach((exp) => {
            const dateStr = `${formatShortMonth(exp.startDate)} – ${
              exp.isCurrent ? 'Present' : formatShortMonth(exp.endDate || '')
            }`

            // Job Title + Dates
            children.push(
              new Paragraph({
                spacing: { before: 120, after: 40 },
                children: [
                  new TextRun({
                    text: exp.position,
                    bold: true,
                    size: 22, // 11pt
                    font: 'Arial',
                    color: '0f172a',
                  }),
                  new TextRun({
                    text: `   ·   ${exp.company}`,
                    bold: false,
                    size: 21,
                    font: 'Arial',
                    color: '334155',
                  }),
                  ...(exp.location
                    ? [
                        new TextRun({
                          text: ` (${exp.location})`,
                          size: 19,
                          font: 'Arial',
                          color: '64748b',
                        }),
                      ]
                    : []),
                  new TextRun({
                    text: `\t${dateStr}`,
                    bold: true,
                    size: 20,
                    font: 'Arial',
                    color: '475569',
                  }),
                ],
              })
            )

            // Bullets
            if (exp.description) {
              const bullets = exp.description
                .split('\n')
                .map((b) => b.replace(/^[-•·→\d+\.\s]+/, '').trim())
                .filter(Boolean)

              bullets.forEach((bullet) => {
                children.push(
                  new Paragraph({
                    bullet: { level: 0 },
                    spacing: { after: 40 },
                    children: [
                      new TextRun({
                        text: bullet,
                        size: 20, // 10pt
                        font: 'Arial',
                        color: '334155',
                      }),
                    ],
                  })
                )
              })
            }
          })
        }
        break
      }

      // 5. EDUCATION
      case 'education': {
        if (resume.education && resume.education.length > 0) {
          children.push(createSectionHeader('Education'))

          resume.education.forEach((edu) => {
            const dateStr = `${formatShortMonth(edu.startDate)} – ${
              edu.endDate ? formatShortMonth(edu.endDate) : 'Present'
            }`

            children.push(
              new Paragraph({
                spacing: { before: 100, after: 40 },
                children: [
                  new TextRun({
                    text: edu.degree,
                    bold: true,
                    size: 22,
                    font: 'Arial',
                    color: '0f172a',
                  }),
                  new TextRun({
                    text: `, ${edu.institution}`,
                    size: 21,
                    font: 'Arial',
                    color: '334155',
                  }),
                  ...(edu.field
                    ? [
                        new TextRun({
                          text: ` (${edu.field})`,
                          size: 19,
                          font: 'Arial',
                          color: '64748b',
                        }),
                      ]
                    : []),
                  ...(edu.scoreValue
                    ? [
                        new TextRun({
                          text: ` [GPA/Score: ${edu.scoreValue}]`,
                          size: 19,
                          font: 'Arial',
                          color: '475569',
                          bold: true,
                        }),
                      ]
                    : []),
                  new TextRun({
                    text: `\t${dateStr}`,
                    bold: true,
                    size: 20,
                    font: 'Arial',
                    color: '475569',
                  }),
                ],
              })
            )
          })
        }
        break
      }

      // 6. SKILLS
      case 'skills': {
        const hasSkills =
          (resume.skills && resume.skills.length > 0) ||
          (resume.technicalSkills && Object.keys(resume.technicalSkills).length > 0)

        if (hasSkills) {
          children.push(createSectionHeader('Technical & Core Competencies'))

          let skillsString = ''
          if (resume.skills && resume.skills.length > 0) {
            skillsString = resume.skills.map((s) => s.name).join('   ·   ')
          } else if (resume.technicalSkills) {
            skillsString = [
              ...(resume.technicalSkills.stack || []),
              ...(resume.technicalSkills.tools || []),
              ...(resume.technicalSkills.fundamentals || []),
            ].join('   ·   ')
          }

          children.push(
            new Paragraph({
              spacing: { after: 160 },
              children: [
                new TextRun({
                  text: skillsString,
                  size: 20,
                  font: 'Arial',
                  color: '334155',
                }),
              ],
            })
          )
        }
        break
      }

      // 7. PROJECTS
      case 'projects': {
        if (resume.projects && resume.projects.length > 0) {
          children.push(createSectionHeader('Key Projects & Portfolio'))

          resume.projects.forEach((proj) => {
            children.push(
              new Paragraph({
                spacing: { before: 100, after: 40 },
                children: [
                  new TextRun({
                    text: proj.name,
                    bold: true,
                    size: 21,
                    font: 'Arial',
                    color: '0f172a',
                  }),
                  ...(proj.technologies
                    ? [
                        new TextRun({
                          text: `  [${proj.technologies}]`,
                          italics: true,
                          size: 19,
                          font: 'Arial',
                          color: '64748b',
                        }),
                      ]
                    : []),
                ],
              })
            )

            if (proj.description) {
              children.push(
                new Paragraph({
                  spacing: { after: 80 },
                  children: [
                    new TextRun({
                      text: proj.description,
                      size: 20,
                      font: 'Arial',
                      color: '334155',
                    }),
                  ],
                })
              )
            }
          })
        }
        break
      }

      default:
        break
    }
  }

  // Create Document with Standard 1-inch margins
  const doc = new Document({
    sections: [
      {
        properties: {
          page: {
            margin: {
              top: convertInchesToTwip(0.75),
              bottom: convertInchesToTwip(0.75),
              left: convertInchesToTwip(0.75),
              right: convertInchesToTwip(0.75),
            },
          },
        },
        children,
      },
    ],
  })

  return await Packer.toBlob(doc)
}

/**
 * Triggers a local browser download of the generated DOCX file
 */
export async function downloadDocxResume(resume: Resume, filename?: string): Promise<void> {
  const blob = await generateDocxResume(resume)
  const defaultName = `${resume.personalInfo?.firstName || 'Resume'}_${resume.personalInfo?.lastName || ''}_Resume.docx`
  const finalFilename = filename || defaultName.replace(/__+/g, '_')

  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = finalFilename
  document.body.appendChild(link)
  link.click()
  document.body.removeChild(link)
  URL.revokeObjectURL(url)
}

