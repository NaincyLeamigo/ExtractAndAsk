import { useState, useRef, useCallback } from 'react'
import { FileText, CloudUpload, CheckCircle, AlertCircle, Loader2, FileCheck, Building2, BedDouble, Calendar, DollarSign, User, Clock } from 'lucide-react'
import './Sidebar.css'

export default function Sidebar({ docState, uploadStatus, onUpload }) {
  const [dragOver, setDragOver] = useState(false)
  const [selectedFile, setSelectedFile] = useState(null)
  const fileInputRef = useRef()

  const handleDrop = useCallback((e) => {
    e.preventDefault()
    setDragOver(false)
    const f = e.dataTransfer.files[0]
    if (f?.type === 'application/pdf') setSelectedFile(f)
  }, [])

  const handleFileChange = (e) => {
    const f = e.target.files[0]
    if (f) setSelectedFile(f)
  }

  const handleUploadClick = () => {
    if (selectedFile) {
      onUpload(selectedFile)
      setSelectedFile(null)
    } else {
      fileInputRef.current?.click()
    }
  }

  const m = docState.meta || {}
  const isReady = uploadStatus === 'ready'

  return (
    <aside className="sidebar">
      <div className="sidebar-top">
        <div className="sidebar-brand">
          <div className="brand-icon"><FileText size={16} /></div>
          <div>
            <div className="brand-name">DocQuery</div>
            <div className="brand-sub">PDF Intelligence</div>
          </div>
        </div>
      </div>

      <div className="sidebar-section">
        <div
          className={`drop-zone ${dragOver ? 'drag-over' : ''} ${isReady ? 'uploaded' : ''} ${selectedFile ? 'selected' : ''}`}
          onClick={() => uploadStatus !== 'uploading' && !selectedFile && fileInputRef.current?.click()}
          onDragOver={(e) => { if (uploadStatus !== 'uploading') { e.preventDefault(); setDragOver(true) } }}
          onDragLeave={() => setDragOver(false)}
          onDrop={(e) => { if (uploadStatus !== 'uploading') handleDrop(e) }}
        >
          <input ref={fileInputRef} type="file" accept="application/pdf" onChange={handleFileChange} style={{ display: 'none' }} />
        {uploadStatus === 'uploading' ? (
            <>
              <Loader2 size={24} className="dz-icon spin" />
              <div className="dz-title">Uploading…</div>
              <div className="dz-sub">Please wait</div>
            </>
          ) : isReady ? (
            <>
              <CheckCircle size={24} className="dz-icon green" />
              <div className="dz-title">Uploaded</div>
              <div className="dz-sub">{docState.filename}</div>
            </>
          ) : selectedFile ? (
            <>
              <FileCheck size={24} className="dz-icon accent" />
              <div className="dz-title">Ready to upload</div>
              <div className="dz-sub">{selectedFile.name}</div>
            </>
          ) : (
            <>
              <CloudUpload size={24} className="dz-icon" />
              <div className="dz-title">Drop PDF here</div>
              <div className="dz-sub">or click to browse</div>
            </>
          )}
        </div>

        {!isReady && (
          <button
            className={`upload-btn ${selectedFile ? 'has-file' : ''}`}
            onClick={handleUploadClick}
            disabled={uploadStatus === 'uploading'}
          >
            {uploadStatus === 'uploading' ? (
              <><Loader2 size={14} className="spin" /> Uploading…</>
            ) : selectedFile ? (
              <><CloudUpload size={14} /> Upload document</>
            ) : (
              <><FileText size={14} /> Select PDF</>
            )}
          </button>
        )}

        {uploadStatus === 'error' && (
          <div className="upload-error"><AlertCircle size={13} /> Upload failed. Try again.</div>
        )}
      </div>

      {isReady && m && (
        <div className="sidebar-section">
          <div className="meta-label">Document info</div>
          <div className="meta-card">
            {m.hotel_name && <MetaRow icon={<Building2 size={13}/>} label="Property" value={m.hotel_name} />}
            {m.room_count && <MetaRow icon={<BedDouble size={13}/>} label="Rooms" value={`${m.room_count} rooms`} />}
            {m.event_dates_available?.[0] && (
              <MetaRow icon={<Calendar size={13}/>} label="Check-in" value={m.event_dates_available[0].arrival_date} />
            )}
            {m.currency && <MetaRow icon={<DollarSign size={13}/>} label="Currency" value={m.currency} />}
            {m.option_dates?.[0] && <MetaRow icon={<Clock size={13}/>} label="Offer valid" value={m.option_dates[0]} />}
            {m.sender_name && <MetaRow icon={<User size={13}/>} label="Sender" value={m.sender_name} />}
          </div>
        </div>
      )}

      {isReady && (
        <div className="sidebar-section">
          <div className="meta-label">Quick ask</div>
          <div className="quick-asks">
            {['What are cancellation terms?', 'What is included in the rate?', 'What are payment terms?', 'What is the total cost?'].map(q => (
              <button key={q} className="quick-btn" onClick={() => document.dispatchEvent(new CustomEvent('quick-query', { detail: q }))}>
                {q}
              </button>
            ))}
          </div>
        </div>
      )}

      <div className="sidebar-footer">
        <div className={`status-dot ${isReady ? 'green' : uploadStatus === 'uploading' ? 'amber' : 'gray'}`} />
        <span>{isReady ? 'Ready' : uploadStatus === 'uploading' ? 'Processing…' : 'No document'}</span>
      </div>
    </aside>
  )
}

function MetaRow({ icon, label, value }) {
  return (
    <div className="meta-row">
      <span className="meta-row-icon">{icon}</span>
      <span className="meta-row-label">{label}</span>
      <span className="meta-row-value">{value}</span>
    </div>
  )
}
