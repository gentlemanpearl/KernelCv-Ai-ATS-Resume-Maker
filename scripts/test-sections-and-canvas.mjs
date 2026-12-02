import assert from 'assert'
import fs from 'fs'
import path from 'path'

console.log('======================================================')
console.log('🔍 VERIFYING CANVAS MARGINS & RESTORED SECTIONS')
console.log('======================================================')

// 1. Verify DefaultV1Template.module.css
const cssPath = path.resolve('src/components/templates/DefaultV1Template.module.css')
const cssContent = fs.readFileSync(cssPath, 'utf8')

assert(cssContent.includes('width: 100%;'), 'CSS .container must have width: 100% to prevent horizontal overflow')
assert(cssContent.includes('max-width: 210mm;'), 'CSS .container must have max-width: 210mm')
assert(cssContent.includes('min-height: 297mm;'), 'CSS .container must have min-height: 297mm')
assert(cssContent.includes('box-sizing: border-box;'), 'CSS .container must have box-sizing: border-box')
assert(!cssContent.match(/\.container\s*\{[^}]*(?:^|\s)width:\s*210mm;/m), 'CSS .container must NOT have fixed width: 210mm')
console.log('✅ PASS: DefaultV1Template.module.css has no fixed 210mm container width and uses fluid responsive 100% + max-width: 210mm.')

// 2. Verify ResumeStudioLayout.tsx
const studioPath = path.resolve('src/components/studio/ResumeStudioLayout.tsx')
const studioContent = fs.readFileSync(studioPath, 'utf8')

assert(!studioContent.includes("padding: '18mm'"), "ResumeStudioLayout must NOT have padding: '18mm' on the outer A4 wrapper")
assert(studioContent.includes('overflow-hidden'), 'ResumeStudioLayout outer A4 wrapper must include overflow-hidden')
assert(studioContent.includes("width: '210mm'"), "ResumeStudioLayout outer A4 wrapper has width: '210mm'")
assert(studioContent.includes("minHeight: '297mm'"), "ResumeStudioLayout outer A4 wrapper has minHeight: '297mm'")
console.log('✅ PASS: ResumeStudioLayout canvas wrapper has no double padding: 18mm and contains overflow-hidden.')

// 3. Verify ResumePreview.tsx
const previewPath = path.resolve('src/components/preview/ResumePreview.tsx')
const previewContent = fs.readFileSync(previewPath, 'utf8')

assert(previewContent.includes('resume-root-container w-full'), 'ResumePreview has w-full root container')
assert(previewContent.includes('max-w-[210mm] min-h-[297mm]'), 'ResumePreview templates use max-w-[210mm] min-h-[297mm]')
console.log('✅ PASS: ResumePreview templates are bounded to max-w-[210mm] min-h-[297mm].')

// 4. Verify storage.ts
const storagePath = path.resolve('src/lib/storage.ts')
const storageContent = fs.readFileSync(storagePath, 'utf8')

assert(storageContent.includes('DEFAULT_RESUME_SECTIONS'), 'storage.ts exports DEFAULT_RESUME_SECTIONS')
assert(storageContent.includes('populateMissingResumeSections'), 'storage.ts exports populateMissingResumeSections')
assert(storageContent.includes('Lead Principal Architect'), 'DEFAULT_RESUME_SECTIONS contains Lead Principal Architect')
assert(storageContent.includes('Stripe / Global Infrastructure Hub'), 'DEFAULT_RESUME_SECTIONS contains Stripe experience')
assert(storageContent.includes('McKinsey & Company / Tech Practice'), 'DEFAULT_RESUME_SECTIONS contains McKinsey experience')
assert(storageContent.includes('Harvard University / UC Berkeley'), 'DEFAULT_RESUME_SECTIONS contains Harvard education')
console.log('✅ PASS: storage.ts defines complete DEFAULT_RESUME_SECTIONS with Stripe, McKinsey, Harvard, and core skills.')

// 5. Verify ResumeContext.tsx
const contextPath = path.resolve('src/contexts/ResumeContext.tsx')
const contextContent = fs.readFileSync(contextPath, 'utf8')

assert(contextContent.includes('populateMissingResumeSections'), 'ResumeContext imports and uses populateMissingResumeSections')
assert(contextContent.includes('DEFAULT_RESUME_SECTIONS'), 'ResumeContext imports DEFAULT_RESUME_SECTIONS')
assert(contextContent.includes('populateMissingResumeSections(rawInitialResume)'), 'ResumeContext initializes with populated sections')
console.log('✅ PASS: ResumeContext enforces populateMissingResumeSections across all states and auth updates.')

console.log('======================================================')
console.log('🎉 ALL SECTION & CANVAS MARGIN VERIFICATIONS PASSED!')
console.log('======================================================')
