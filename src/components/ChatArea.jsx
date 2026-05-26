import { useState, useRef, useEffect } from 'react'
import { Send, Bot, User, FileText, Sparkles } from 'lucide-react'
import { highlightClauses } from '../utils/highlight'
import './ChatArea.css'

const SUGGESTIONS = [
  'What are the cancellation terms?',
  'What is the total cost for the group?',
  "What's included in the room rate?",
  'What are the payment deposit requirements?',
  'What is the check-in and check-out time?',
]

export default function ChatArea({ messages, isLoading, docState, onQuery, uploadStatus }) {
  const [input, setInput] = useState('')
  const messagesEndRef = useRef()
  const textareaRef = useRef()

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages, isLoading])

  useEffect(() => {
    const handler = (e) => {
      setInput(e.detail)
      onQuery(e.detail)
    }
    document.addEventListener('quick-query', handler)
    return () => document.removeEventListener('quick-query', handler)
  }, [onQuery])

  const handleSend = () => {
    const q = input.trim()
    if (!q || isLoading || !docState.fileId) return
    onQuery(q)
    setInput('')
    if (textareaRef.current) { textareaRef.current.style.height = 'auto' }
  }

  const handleKeyDown = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); handleSend() }
  }

  const handleInputChange = (e) => {
    setInput(e.target.value)
    e.target.style.height = 'auto'
    e.target.style.height = Math.min(e.target.scrollHeight, 120) + 'px'
  }

  const isReady = uploadStatus === 'ready'
  const canSend = isReady && !isLoading && input.trim()

  return (
    <div className="chat-area">
      <div className="chat-header">
        <div className="chat-header-left">
          <div className="chat-header-icon"><Bot size={15} /></div>
          <span className="chat-header-title">Document Assistant</span>
        </div>
      {docState.filename && uploadStatus === 'ready' && (
          <div className="doc-badge">
            <FileText size={12} />
            <span>{docState.filename}</span>
          </div>
        )}
      </div>

      <div className="messages-container">
        {messages.length === 0 && (
          <div className="empty-state">
            {!isReady ? (
              <>
                <div className="empty-icon"><FileText size={32} /></div>
                <div className="empty-title">Upload a document to begin</div>
                <div className="empty-sub">Upload a PDF proposal in the sidebar, then ask questions about it</div>
              </>
            ) : (
              <>
                <div className="empty-icon accent"><Sparkles size={28} /></div>
                <div className="empty-title">Document ready — ask anything</div>
                <div className="empty-sub">Key clauses, dates, and amounts will be highlighted in your answers</div>
                <div className="suggestion-grid">
                  {SUGGESTIONS.map(s => (
                    <button key={s} className="suggestion-chip" onClick={() => onQuery(s)}>{s}</button>
                  ))}
                </div>
              </>
            )}
          </div>
        )}

        {messages.map(msg => (
          <Message key={msg.id} message={msg} />
        ))}

        {isLoading && <TypingIndicator />}
        <div ref={messagesEndRef} />
      </div>

      <div className="input-wrapper">
        <div className={`input-row ${!isReady ? 'disabled' : ''}`}>
          <textarea
            ref={textareaRef}
            className="chat-input"
            value={input}
            onChange={handleInputChange}
            onKeyDown={handleKeyDown}
            placeholder={isReady ? 'Ask a question about the document…' : 'Upload a PDF to start chatting…'}
            disabled={!isReady || isLoading}
            rows={1}
          />
          <button className={`send-btn ${canSend ? 'active' : ''}`} onClick={handleSend} disabled={!canSend}>
            <Send size={15} />
          </button>
        </div>
        <div className="input-hint">Press Enter to send · Shift+Enter for new line</div>
      </div>
    </div>
  )
}

function Message({ message }) {
  const isUser = message.role === 'user'
  const files = message.raw?.answer?.files

  return (
    <div className={`message ${isUser ? 'user' : 'assistant'}`}>
      <div className={`message-avatar ${isUser ? 'user' : 'assistant'}`}>
        {isUser ? <User size={13} /> : <Bot size={13} />}
      </div>
      <div className="message-content">
        <div
          className={`message-bubble ${isUser ? 'user' : 'assistant'}`}
          dangerouslySetInnerHTML={{ __html: isUser ? escapeHtml(message.content) : message.content }}
        />
        {files && files.length > 0 && (
          <div className="file-refs">
            {files.map(f => (
              <div key={f.file_id} className="file-ref-card">
                <FileText size={12} />
                <span>{f.file_name || f.display_name}</span>
                <span className="file-ref-date">{new Date(f.created_at).toLocaleDateString()}</span>
              </div>
            ))}
          </div>
        )}
        <div className="message-time">{message.ts.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</div>
      </div>
    </div>
  )
}

function TypingIndicator() {
  return (
    <div className="message assistant">
      <div className="message-avatar assistant"><Bot size={13} /></div>
      <div className="typing-bubble">
        <span /><span /><span />
      </div>
    </div>
  )
}

function escapeHtml(s) {
  return s.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/\n/g,'<br/>')
}
