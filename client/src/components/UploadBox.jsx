import { useState, useRef } from 'react'

function UploadBox({ onUploadComplete }) {
  const [isDragging, setIsDragging] = useState(false)
  const [selectedFile, setSelectedFile] = useState(null)
  const [error, setError] = useState('')
  const fileInputRef = useRef(null)

  const MAX_FILE_SIZE = 5 * 1024 * 1024 // 5MB

  const validateFile = (file) => {
    if (!file) return 'No file selected.'

    const fileName = (file.name || '').toLowerCase()
    const isPdf = file.type === 'application/pdf' || fileName.endsWith('.pdf')
    const isDocx =
      file.type === 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' ||
      fileName.endsWith('.docx')

    if (!isPdf && !isDocx) {
      return 'Only PDF and DOCX files are accepted. Please upload a .pdf or .docx file.'
    }

    if (file.size > MAX_FILE_SIZE) {
      return `File too large. Maximum size is 5MB. Your file is ${(file.size / (1024 * 1024)).toFixed(1)}MB.`
    }

    return null
  }

  const handleFile = (file) => {
    setError('')
    const validationError = validateFile(file)
    if (validationError) {
      setError(validationError)
      setSelectedFile(null)
      return
    }
    setSelectedFile(file)
  }

  const handleDragEnter = (e) => {
    e.preventDefault()
    e.stopPropagation()
    setIsDragging(true)
  }

  const handleDragOver = (e) => {
    e.preventDefault()
    e.stopPropagation()
    setIsDragging(true)
  }

  const handleDragLeave = (e) => {
    e.preventDefault()
    e.stopPropagation()
    setIsDragging(false)
  }

  const handleDrop = (e) => {
    e.preventDefault()
    e.stopPropagation()
    setIsDragging(false)

    const files = e.dataTransfer.files
    if (files && files.length > 0) {
      handleFile(files[0])
    }
  }

  const handleFileSelect = (e) => {
    const files = e.target.files
    if (files && files.length > 0) {
      handleFile(files[0])
    }
  }

  const handleClick = () => {
    fileInputRef.current?.click()
  }

  const handleUpload = () => {
    if (selectedFile && onUploadComplete) {
      onUploadComplete(selectedFile)
    }
  }

  const removeFile = () => {
    setSelectedFile(null)
    setError('')
    if (fileInputRef.current) {
      fileInputRef.current.value = ''
    }
  }

  const formatFileSize = (bytes) => {
    if (bytes < 1024) return bytes + ' B'
    if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + ' KB'
    return (bytes / (1024 * 1024)).toFixed(1) + ' MB'
  }

  return (
    <div className="w-full max-w-2xl mx-auto">
      <div
        onClick={!selectedFile ? handleClick : undefined}
        onDragEnter={handleDragEnter}
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
        className={`relative rounded-2xl transition-all duration-500 ease-out ${
          !selectedFile ? 'cursor-pointer' : ''
        } ${
          isDragging
            ? 'scale-[1.02] border-primary-400 bg-primary-500/10 shadow-2xl shadow-primary-500/20'
            : selectedFile
            ? 'border-primary-500/40 bg-surface-50/80'
            : 'border-white/10 bg-surface-50/60 hover:border-primary-500/30 hover:bg-surface-50/80 hover:shadow-xl hover:shadow-primary-500/5'
        } border-2 border-dashed backdrop-blur-xl`}
      >
        {/* Gradient overlay on drag */}
        {isDragging && (
          <div className="absolute inset-0 rounded-2xl bg-gradient-to-br from-primary-500/10 to-blue-500/10 pointer-events-none animate-pulse" />
        )}

        <div className="relative p-8 sm:p-12">
          {!selectedFile ? (
            /* Upload prompt */
            <div className="flex flex-col items-center text-center">
              {/* Icon */}
              <div className={`mb-6 p-4 rounded-2xl transition-all duration-500 ${
                isDragging
                  ? 'bg-primary-500/20 scale-110'
                  : 'bg-white/5'
              }`}>
                <svg
                  className={`w-12 h-12 transition-all duration-500 ${
                    isDragging ? 'text-primary-400 animate-bounce' : 'text-gray-400'
                  }`}
                  fill="none"
                  viewBox="0 0 24 24"
                  strokeWidth={1.5}
                  stroke="currentColor"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    d="M3 16.5v2.25A2.25 2.25 0 005.25 21h13.5A2.25 2.25 0 0021 18.75V16.5m-13.5-9L12 3m0 0l4.5 4.5M12 3v13.5"
                  />
                </svg>
              </div>

              <h3 className="text-xl font-semibold text-white mb-2">
                {isDragging ? 'Drop your resume here' : 'Upload your resume'}
              </h3>
              <p className="text-gray-400 mb-4 text-sm max-w-sm">
                Drag and drop your PDF or DOCX resume here, or click to browse from your computer
              </p>
              <div className="flex items-center gap-3 text-xs text-gray-500">
                <span className="flex items-center gap-1">
                  <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" d="M19.5 14.25v-2.625a3.375 3.375 0 00-3.375-3.375h-1.5A1.125 1.125 0 0113.5 7.125v-1.5a3.375 3.375 0 00-3.375-3.375H8.25m2.25 0H5.625c-.621 0-1.125.504-1.125 1.125v17.25c0 .621.504 1.125 1.125 1.125h12.75c.621 0 1.125-.504 1.125-1.125V11.25a9 9 0 00-9-9z" />
                  </svg>
                  PDF or DOCX
                </span>
                <span className="w-1 h-1 rounded-full bg-gray-600" />
                <span>Max 5MB</span>
              </div>
            </div>
          ) : (
            /* File selected */
            <div className="flex flex-col items-center text-center">
              {/* File icon */}
              <div className="mb-5 p-4 rounded-2xl bg-primary-500/15 animate-scale-in">
                <svg
                  className="w-10 h-10 text-primary-400"
                  fill="none"
                  viewBox="0 0 24 24"
                  strokeWidth={1.5}
                  stroke="currentColor"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    d="M10.125 2.25h-4.5c-.621 0-1.125.504-1.125 1.125v17.25c0 .621.504 1.125 1.125 1.125h12.75c.621 0 1.125-.504 1.125-1.125V11.25a9 9 0 00-9-9z"
                  />
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    d="M10.125 2.25H10.5a9 9 0 019 9v.375"
                  />
                </svg>
              </div>

              {/* File name */}
              <p className="text-white font-medium text-lg mb-1 truncate max-w-full">
                {selectedFile.name}
              </p>
              <p className="text-gray-400 text-sm mb-6">
                {formatFileSize(selectedFile.size)}
              </p>

              {/* Action buttons */}
              <div className="flex items-center gap-3">
                <button
                  onClick={handleUpload}
                  className="btn-primary flex items-center gap-2 animate-glow"
                >
                  <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" d="M9.813 15.904L9 18.75l-.813-2.846a4.5 4.5 0 00-3.09-3.09L2.25 12l2.846-.813a4.5 4.5 0 003.09-3.09L9 5.25l.813 2.846a4.5 4.5 0 003.09 3.09L15.75 12l-2.846.813a4.5 4.5 0 00-3.09 3.09zM18.259 8.715L18 9.75l-.259-1.035a3.375 3.375 0 00-2.455-2.456L14.25 6l1.036-.259a3.375 3.375 0 002.455-2.456L18 2.25l.259 1.035a3.375 3.375 0 002.455 2.456L21.75 6l-1.036.259a3.375 3.375 0 00-2.455 2.456z" />
                  </svg>
                  Analyze Resume
                </button>
                <button
                  onClick={removeFile}
                  className="px-4 py-3 rounded-xl text-sm font-medium text-gray-400 hover:text-red-400 bg-white/5 hover:bg-red-500/10 border border-white/10 hover:border-red-500/30 transition-all duration-300"
                >
                  Remove
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Hidden file input */}
        <input
          ref={fileInputRef}
          type="file"
          accept=".pdf,.docx,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
          onChange={handleFileSelect}
          className="hidden"
        />
      </div>

      {/* Error message */}
      {error && (
        <div className="mt-4 p-4 rounded-xl bg-red-500/10 border border-red-500/20 animate-fade-in-up">
          <div className="flex items-center gap-2">
            <svg className="w-5 h-5 text-red-400 flex-shrink-0" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v3.75m-9.303 3.376c-.866 1.5.217 3.374 1.948 3.374h14.71c1.73 0 2.813-1.874 1.948-3.374L13.949 3.378c-.866-1.5-3.032-1.5-3.898 0L2.697 16.126zM12 15.75h.007v.008H12v-.008z" />
            </svg>
            <p className="text-red-400 text-sm font-medium">{error}</p>
          </div>
        </div>
      )}
    </div>
  )
}

export default UploadBox
